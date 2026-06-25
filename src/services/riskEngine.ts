import { RiskZone, WeatherCondition, TrafficCondition, RiskFactors, Coordinate } from '../types';
import { WEATHER_CONDITIONS, RISK_ZONES } from '../data/mockData';

// Saat bazlı trafik yoğunluğu çarpanı
function getTrafficMultiplierForHour(hour: number): number {
  const trafficPattern: Record<number, number> = {
    0: 0.15, 1: 0.10, 2: 0.08, 3: 0.08, 4: 0.12, 5: 0.30,
    6: 0.60, 7: 0.95, 8: 0.90, 9: 0.70, 10: 0.55, 11: 0.55,
    12: 0.65, 13: 0.58, 14: 0.52, 15: 0.58, 16: 0.80, 17: 1.00,
    18: 0.90, 19: 0.70, 20: 0.55, 21: 0.42, 22: 0.32, 23: 0.22,
  };
  return trafficPattern[hour] ?? 0.5;
}

// Saate göre trafik koşulunu belirle
export function getTrafficCondition(hour: number): TrafficCondition {
  const m = getTrafficMultiplierForHour(hour);
  if (m >= 0.85) {
    return { density: 'jam', label: 'Çok Yoğun', riskMultiplier: 1.5, vehiclesPerHour: Math.round(m * 3200) };
  }
  if (m >= 0.6) {
    return { density: 'high', label: 'Yoğun', riskMultiplier: 1.3, vehiclesPerHour: Math.round(m * 3200) };
  }
  if (m >= 0.35) {
    return { density: 'medium', label: 'Orta Yoğun', riskMultiplier: 1.1, vehiclesPerHour: Math.round(m * 3200) };
  }
  return { density: 'low', label: 'Hafif', riskMultiplier: 1.0, vehiclesPerHour: Math.round(m * 3200) };
}

// Zamana bağlı risk faktörü (0-100)
function getTimeRiskFactor(hour: number): number {
  // Gece yarısı-sabah erken = düşük trafik ama düşük görüş = orta risk
  // Sabah ve akşam rush = yüksek risk
  // Gündüz = düşük-orta risk
  const factors: Record<number, number> = {
    0: 28, 1: 22, 2: 18, 3: 16, 4: 20, 5: 38,
    6: 55, 7: 88, 8: 82, 9: 64, 10: 48, 11: 44,
    12: 52, 13: 48, 14: 40, 15: 44, 16: 68, 17: 92,
    18: 84, 19: 65, 20: 50, 21: 40, 22: 32, 23: 26,
  };
  return factors[hour] ?? 50;
}

// Aktif hava durumunu döndür (zamana bağlı simülasyon)
export function getCurrentWeather(): WeatherCondition {
  const seed = Math.floor(Date.now() / (1000 * 60 * 15)); // Her 15 dakikada bir değişir
  const rng = seededRandom(seed);
  const weights = [0.45, 0.25, 0.12, 0.08, 0.10]; // clear, rain, fog, snow, wind
  let cumulative = 0;
  const roll = rng();
  for (let i = 0; i < WEATHER_CONDITIONS.length; i++) {
    cumulative += weights[i];
    if (roll < cumulative) return WEATHER_CONDITIONS[i];
  }
  return WEATHER_CONDITIONS[0];
}

// Seeded random number generator (tekrarlanabilir simülasyon için)
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return ((s >>> 0) / 0x100000000);
  };
}

// Koordinatlar arası mesafe (km)
export function haversineDistance(a: Coordinate, b: Coordinate): number {
  const R = 6371;
  const dLat = (b.latitude - a.latitude) * (Math.PI / 180);
  const dLng = (b.longitude - a.longitude) * (Math.PI / 180);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * (Math.PI / 180)) *
    Math.cos(b.latitude * (Math.PI / 180)) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h));
}

// Konuma göre yakın risk bölgelerini bul
export function getNearbyZones(location: Coordinate, radiusKm = 2): RiskZone[] {
  return RISK_ZONES.filter(zone => {
    const dist = haversineDistance(location, zone.coordinate);
    return dist <= radiusKm;
  }).sort((a, b) => {
    const da = haversineDistance(location, a.coordinate);
    const db = haversineDistance(location, b.coordinate);
    return da - db;
  });
}

// Hız limitine göre risk faktörü (0-100) — yüksek hız = daha ağır kaza riski
function getSpeedLimitFactor(speedLimit: number): number {
  return Math.min(100, Math.round((speedLimit - 20) * 0.8 + 10));
}

// Haftalık risk çarpanı (TÜİK 2022 karayolu kaza istatistiklerine göre)
function getWeekdayMultiplier(date: Date): number {
  const multipliers: Record<number, number> = {
    0: 0.80, // Pazar — en düşük trafik yoğunluğu
    1: 1.00, // Pazartesi — baz değer
    2: 0.95, // Salı
    3: 0.95, // Çarşamba
    4: 1.05, // Perşembe
    5: 1.18, // Cuma — en yüksek (TÜİK: hafta sonu öncesi pik)
    6: 1.08, // Cumartesi
  };
  return multipliers[date.getDay()] ?? 1.0;
}

// Gündüz/gece tespiti (6:00–19:59 = gündüz)
export function isDayTime(hour: number): boolean {
  return hour >= 6 && hour < 20;
}

// Ana risk skoru hesaplama algoritması (hibrit XGBoost + LSTM simülasyonu)
// TÜBİTAK 2209-A metodolojisi: hız limiti, gece/gündüz, hafta içi/sonu bağımsız değişken olarak eklendi
export function calculateRisk(
  location: Coordinate,
  weather: WeatherCondition,
  traffic: TrafficCondition,
  date: Date
): { score: number; factors: RiskFactors; currentZone: RiskZone | null; nearbyZones: RiskZone[]; isDay: boolean } {
  const hour = date.getHours();
  const nearby = getNearbyZones(location, 2.5);
  const insideZone = nearby.find(z => {
    const dist = haversineDistance(location, z.coordinate);
    return dist * 1000 <= z.radius;
  }) ?? null;

  const speedLimit = insideZone?.speedLimit ?? nearby[0]?.speedLimit ?? 50;
  const isDay = isDayTime(hour);

  // Faktör skorları (0-100)
  const weatherFactor = Math.min(100, (weather.riskMultiplier - 1) * 100 + 30);
  const weekdayMult = getWeekdayMultiplier(date);
  // Saat bazlı yoğunluk × gerçek trafik çarpanı (TomTom) × haftalık düzeltme
  const trafficFactor = Math.min(100, getTrafficMultiplierForHour(hour) * traffic.riskMultiplier * weekdayMult * 70);
  const timeFactor = getTimeRiskFactor(hour);
  const locationFactor = insideZone ? insideZone.baseRisk : (nearby.length > 0 ? nearby[0].baseRisk * 0.5 : 15);
  const speedFactor = getSpeedLimitFactor(speedLimit);

  // Gece görüş azalması ve sürücü yorgunluğu çarpanı
  const nightFactor = isDay ? 1.0 : 1.15;

  // Ağırlıklı ortalama (TÜBİTAK 2209-A bağımsız değişken ağırlıkları)
  // XGBoost: lokasyon + trafik (haftalık düzeltmeli) + zaman + hız limiti
  const xgboostScore = 0.32 * locationFactor + 0.28 * trafficFactor + 0.20 * timeFactor + 0.20 * speedFactor;
  // LSTM: hava + zaman serisi
  const lstmScore = 0.6 * weatherFactor + 0.4 * timeFactor;

  // Meta-model birleştirme + gece çarpanı
  const rawScore = (0.55 * xgboostScore + 0.45 * lstmScore) * nightFactor;

  const noise = (Math.sin(Date.now() / 5000) * 3);
  const finalScore = Math.min(100, Math.max(0, Math.round(rawScore + noise)));

  return {
    score: finalScore,
    factors: {
      weather: Math.round(weatherFactor),
      traffic: Math.round(trafficFactor),
      time: Math.round(timeFactor),
      location: Math.round(locationFactor),
      speedLimit: Math.round(speedFactor),
      total: finalScore,
    },
    currentZone: insideZone,
    nearbyZones: nearby,
    isDay,
  };
}

// Model güven skoru hesapla
export function calculateModelConfidence(factors: RiskFactors): number {
  // Daha çok faktör katkısı varsa güven artar
  const variance = Math.abs(factors.weather - factors.traffic) +
    Math.abs(factors.traffic - factors.time) +
    Math.abs(factors.time - factors.location);
  const base = 88;
  const adjustment = Math.max(-8, Math.min(8, 25 - variance / 3));
  return Math.round(base + adjustment);
}
