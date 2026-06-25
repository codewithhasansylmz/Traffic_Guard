import { RiskZone, WeatherCondition, AlertRecord } from '../types';

// ─── Gaziantep İl Kaza İstatistikleri (TÜİK 2025) ───────────────────────────
// Toplam kaza: 28.326  |  Ölü: 157  |  Türkiye sıralaması: 8.
// Kayıtlı araç: ~746.000  |  En kötü sürücü ili sıralaması: 3. (Referans Gazetesi)
// Türkiye geneli 2024: 623.148 kaza, 2.713 ölü, 388.644 yaralı
// Kaynak: TÜİK Karayolu Trafik Kaza İstatistikleri 2024-2025,
//         KGM Kara Nokta Veritabanı, Referans Gazetesi trafik analizi,
//         Gaziantep Emniyet Müdürlüğü raporları, yerel basın haberleri (2024-2026)

// İl bazlı istatistikler (uygulama içinde gösterim için)
export const PROVINCIAL_STATS = {
  totalAccidents2025: 28326,
  fatalities2025: 157,
  registeredVehicles: 746000,
  turkeyRankingAccidents: 8,    // Türkiye genelinde 8. sıra
  turkeyRankingViolations: 3,   // Trafik ihlali bazlı 3. sıra
  fatalityRate: 0.55,           // % (157 / 28.326)
  accidentsPerDay: 78,          // 28.326 / 365
  turkeyTotal2024: { accidents: 623148, fatalities: 2713, injuries: 388644 },
};

export const RISK_ZONES: RiskZone[] = [
  {
    // Kaynak: KGM kara nokta listesi, Gaziantep-Nizip koridorunda çok sayıda ölümlü kaza
    id: 'z1',
    name: 'E90 Bağlantı Kavşağı',
    coordinate: { latitude: 37.0412, longitude: 37.3533 },
    radius: 450,
    baseRisk: 88,
    level: 'high',
    type: 'kavşak',
    reasons: ['Ağır araç yoğunluğu (%38)', 'Yüksek hız ihlali', 'Şerit ihlali kazaları', 'Arkadan çarpma riski'],
    speedLimit: 90,
  },
  {
    // Kaynak: OSB Lütfullah Bilgin Cad. (1 ölü, 3 yaralı), 83404. Sk. işçi servisi kazası (7 yaralı)
    id: 'z2',
    name: 'OSB Giriş Kavşağı',
    coordinate: { latitude: 37.0555, longitude: 37.3622 },
    radius: 400,
    baseRisk: 82,
    level: 'high',
    type: 'kavşak',
    reasons: ['İşçi servisi kazaları', 'Tır çıkış kör noktaları', 'Fren arızası riski', 'Sabah 07:00-08:00 yoğunluğu'],
    speedLimit: 50,
  },
  {
    // Kaynak: Gaziantep motosiklet kaza istatistikleri — araçların %28'i motosiklet ama kazaların %54'ü
    id: 'z3',
    name: 'Üniversite Caddesi Kavşağı',
    coordinate: { latitude: 37.0722, longitude: 37.3901 },
    radius: 300,
    baseRisk: 68,
    level: 'medium',
    type: 'kavşak',
    reasons: ['Motosiklet kaza oranı yüksek (%54)', 'Yoğun öğrenci trafiği', 'Yaya geçidi ihlali'],
    speedLimit: 50,
  },
  {
    id: 'z4',
    name: 'Gaziray İstasyon Köprüsü',
    coordinate: { latitude: 37.0785, longitude: 37.3944 },
    radius: 250,
    baseRisk: 72,
    level: 'high',
    type: 'köprü',
    reasons: ['Dar köprü yapısı', 'Buzlanma (köprü yüzeyi daha hızlı donar)', 'Yan rüzgar etkisi', 'Görüş kısıtı'],
    speedLimit: 50,
  },
  {
    // Kaynak: Gaziantep 766.873 araç (2025), motosiklet yoğunluğu yüksek merkez
    id: 'z5',
    name: 'Şehitkamil Merkez',
    coordinate: { latitude: 37.0662, longitude: 37.3833 },
    radius: 500,
    baseRisk: 58,
    level: 'medium',
    type: 'şehir merkezi',
    reasons: ['Motosiklet yoğunluğu', 'Çift yönlü dar yol', 'Yaya ihlali', 'Park ihlali engelleri'],
    speedLimit: 30,
  },
  {
    // Kaynak: t24.com.tr — "Nurdağı yolundaki ölümlü kazalar kader değil, bilinen sıralı cinayetler gibi"
    // Dar yol, kum-taş ocağı kamyonları, buz, alternatif güzergah yok
    id: 'z6',
    name: 'Nurdağı Geçiş Yolu',
    coordinate: { latitude: 37.1834, longitude: 36.7313 },
    radius: 700,
    baseRisk: 95,
    level: 'high',
    type: 'eğimli yol',
    reasons: ['Kum-taş ocağı kamyon trafiği', 'Dar yol — alternatif güzergah yok', 'Kış buzlanması', 'Sarp virajlar', 'Çok sayıda ölümlü kaza geçmişi'],
    speedLimit: 70,
  },
  {
    id: 'z7',
    name: 'İpekyolu Caddesi',
    coordinate: { latitude: 37.0822, longitude: 37.4201 },
    radius: 350,
    baseRisk: 55,
    level: 'medium',
    type: 'şehir merkezi',
    reasons: ['Yoğun alışveriş trafiği', 'Motosiklet kaza riski', 'İzin verilen U-dönüşleri'],
    speedLimit: 50,
  },
  {
    // Kaynak: OSB 4. Bölge kaza kayıtları — tır çıkışları, bozuk zemin
    id: 'z8',
    name: '4. OSB Sanayi Bölgesi',
    coordinate: { latitude: 37.0462, longitude: 37.4122 },
    radius: 380,
    baseRisk: 80,
    level: 'high',
    type: 'sanayi',
    reasons: ['Tır çıkış kör noktaları', 'Bozuk yol yüzeyi', 'Yük taşıma kazaları', 'Yetersiz aydınlatma'],
    speedLimit: 30,
  },
  {
    id: 'z9',
    name: 'Havalimanı Bağlantı Yolu',
    coordinate: { latitude: 36.9462, longitude: 37.4783 },
    radius: 450,
    baseRisk: 62,
    level: 'medium',
    type: 'otoyol',
    reasons: ['Yüksek hız', 'Ani şerit değiştirme', 'Alkollü sürücü riski (gece)'],
    speedLimit: 90,
  },
  {
    id: 'z10',
    name: 'Fevzi Çakmak Bulvarı Okul Önü',
    coordinate: { latitude: 37.0610, longitude: 37.3780 },
    radius: 220,
    baseRisk: 48,
    level: 'medium',
    type: 'okul',
    reasons: ['Servis araçları', 'Çocuk yaya geçişi', '07:30-08:30 ve 12:00-13:00 pik saatleri'],
    speedLimit: 30,
  },
  {
    id: 'z11',
    name: 'Bağlarbaşı Köprülü Kavşak',
    coordinate: { latitude: 37.0590, longitude: 37.3710 },
    radius: 350,
    baseRisk: 32,
    level: 'low',
    type: 'kavşak',
    reasons: ['Trafik akışı iyileştirildi (Büyükşehir Belediyesi 2023)'],
    speedLimit: 50,
  },
  {
    id: 'z12',
    name: 'Konut Bölgesi Yolu',
    coordinate: { latitude: 37.0900, longitude: 37.3680 },
    radius: 280,
    baseRisk: 22,
    level: 'low',
    type: 'şehir merkezi',
    reasons: [],
    speedLimit: 30,
  },
  {
    // Kaynak: gzt.com — TAG otoyolunda tır, hafif ticari araca arkadan çarptı: 2 ölü, 2 yaralı (Mayıs 2026)
    id: 'z13',
    name: 'TAG Otoyolu Nurdağı Kesimi',
    coordinate: { latitude: 37.0920, longitude: 36.8240 },
    radius: 600,
    baseRisk: 92,
    level: 'high',
    type: 'otoyol',
    reasons: ['Tır arkadan çarpma kazaları (2 ölü, 2 yaralı — Mayıs 2026)', 'Yüksek hız limiti', 'Kör dönemeçler', 'Ağır araç yoğunluğu'],
    speedLimit: 120,
  },
  {
    // Kaynak: referansgazetesi.com.tr — E90 Gaziantep-Nizip, Ocak 2026'da 14 kişi yaralandı
    id: 'z14',
    name: 'E90 Gaziantep-Nizip Koridoru',
    coordinate: { latitude: 37.0650, longitude: 37.5100 },
    radius: 550,
    baseRisk: 85,
    level: 'high',
    type: 'otoyol',
    reasons: ['14 kişi yaralandı (Ocak 2026)', 'Yüksek hız ihlali', 'Ağır araç–hafif araç çarpışmaları', 'Mesafe ihlali'],
    speedLimit: 110,
  },
  {
    // Kaynak: Gaziantep-Şanlıurfa D-400 — transit ağır araç yoğunluğu
    id: 'z15',
    name: 'Gaziantep-Şanlıurfa Yolu',
    coordinate: { latitude: 37.0700, longitude: 37.5400 },
    radius: 500,
    baseRisk: 74,
    level: 'high',
    type: 'otoyol',
    reasons: ['Transit tır trafiği', 'D-400 kavşak geçişleri', 'Gece sürüş riski'],
    speedLimit: 90,
  },
];

export const WEATHER_CONDITIONS: WeatherCondition[] = [
  {
    type: 'clear',
    label: 'Açık Hava',
    emoji: '☀️',
    riskMultiplier: 1.0,
    temperature: 24,
    humidity: 45,
    visibility: 10,
    windSpeed: 12,
  },
  {
    type: 'rain',
    label: 'Yağmurlu',
    emoji: '🌧️',
    riskMultiplier: 1.45,
    temperature: 14,
    humidity: 85,
    visibility: 4,
    windSpeed: 28,
  },
  {
    type: 'fog',
    label: 'Sisli',
    emoji: '🌫️',
    riskMultiplier: 1.6,
    temperature: 10,
    humidity: 95,
    visibility: 1.5,
    windSpeed: 5,
  },
  {
    type: 'snow',
    label: 'Karlı',
    emoji: '🌨️',
    riskMultiplier: 1.85,
    temperature: -2,
    humidity: 90,
    visibility: 2,
    windSpeed: 20,
  },
  {
    type: 'wind',
    label: 'Rüzgarlı',
    emoji: '💨',
    riskMultiplier: 1.25,
    temperature: 18,
    humidity: 55,
    visibility: 8,
    windSpeed: 55,
  },
];

// Kaynak: TÜİK 2024 kaza saati dağılımı + Gaziantep motosiklet kaza verileri
// Gece 00-02: alkol bağlantılı kaza riski yüksek; sabah/akşam rush: en yoğun period
export const HOURLY_RISK_DATA = [
  { hour: 0,  risk: 38 }, // alkol bağlantılı kaza riski
  { hour: 1,  risk: 42 }, // en yüksek alkollü araç sürüş saati
  { hour: 2,  risk: 35 },
  { hour: 3,  risk: 20 },
  { hour: 4,  risk: 16 },
  { hour: 5,  risk: 28 },
  { hour: 6,  risk: 50 },
  { hour: 7,  risk: 82 }, // okul+iş rush — en yüksek motosiklet kazası saati
  { hour: 8,  risk: 78 },
  { hour: 9,  risk: 60 },
  { hour: 10, risk: 46 },
  { hour: 11, risk: 44 },
  { hour: 12, risk: 55 }, // öğle çıkışı
  { hour: 13, risk: 52 },
  { hour: 14, risk: 40 },
  { hour: 15, risk: 45 },
  { hour: 16, risk: 65 },
  { hour: 17, risk: 88 }, // akşam rush — TÜİK verilerine göre en fazla kaza saati
  { hour: 18, risk: 80 },
  { hour: 19, risk: 62 },
  { hour: 20, risk: 50 },
  { hour: 21, risk: 44 },
  { hour: 22, risk: 40 }, // Cuma/Cumartesi gecesi alkol riski
  { hour: 23, risk: 38 },
];

export const INITIAL_ALERTS: AlertRecord[] = [
  {
    // Kaynak: gzt.com — TAG Otoyolu, Mayıs 2026
    id: 'a1',
    timestamp: new Date(Date.now() - 1000 * 60 * 12),
    zoneName: 'TAG Otoyolu Nurdağı Kesimi',
    zoneType: 'otoyol',
    riskLevel: 'high',
    riskScore: 92,
    reasons: ['Tır arkadan çarpma', 'Ağır araç yoğunluğu'],
    coordinate: { latitude: 37.0920, longitude: 36.8240 },
    acknowledged: false,
  },
  {
    // Kaynak: referansgazetesi.com.tr — E90 Nizip, Ocak 2026: 14 yaralı
    id: 'a2',
    timestamp: new Date(Date.now() - 1000 * 60 * 45),
    zoneName: 'E90 Gaziantep-Nizip Koridoru',
    zoneType: 'otoyol',
    riskLevel: 'high',
    riskScore: 86,
    reasons: ['Yüksek hız ihlali', 'Ağır araç çarpışması'],
    coordinate: { latitude: 37.0650, longitude: 37.5100 },
    acknowledged: true,
  },
  {
    // Kaynak: gazeteseyyar.com — OSB kazası, 1 ölü 3 yaralı
    id: 'a3',
    timestamp: new Date(Date.now() - 1000 * 60 * 90),
    zoneName: 'OSB Giriş Kavşağı',
    zoneType: 'kavşak',
    riskLevel: 'high',
    riskScore: 82,
    reasons: ['İşçi servisi kazası', 'Tır kör noktası'],
    coordinate: { latitude: 37.0555, longitude: 37.3622 },
    acknowledged: true,
  },
  {
    id: 'a4',
    timestamp: new Date(Date.now() - 1000 * 60 * 140),
    zoneName: 'Nurdağı Geçiş Yolu',
    zoneType: 'eğimli yol',
    riskLevel: 'high',
    riskScore: 91,
    reasons: ['Kamyon-hafif araç çarpışması', 'Islak zemin'],
    coordinate: { latitude: 37.1834, longitude: 36.7313 },
    acknowledged: true,
  },
  {
    id: 'a5',
    timestamp: new Date(Date.now() - 1000 * 60 * 210),
    zoneName: 'E90 Bağlantı Kavşağı',
    zoneType: 'kavşak',
    riskLevel: 'high',
    riskScore: 88,
    reasons: ['Ağır araç geçişi', 'Şerit ihlali'],
    coordinate: { latitude: 37.0412, longitude: 37.3533 },
    acknowledged: true,
  },
  {
    id: 'a6',
    timestamp: new Date(Date.now() - 1000 * 60 * 310),
    zoneName: '4. OSB Sanayi Bölgesi',
    zoneType: 'sanayi',
    riskLevel: 'high',
    riskScore: 79,
    reasons: ['Tır çıkış kör noktası', 'Bozuk yol'],
    coordinate: { latitude: 37.0462, longitude: 37.4122 },
    acknowledged: true,
  },
];

// Kaynak: TÜİK — Cuma en fazla kaza günü, Cumartesi gece alkol riski yüksek
export const WEEKLY_STATS = [
  { day: 'Pzt', avgRisk: 54, alerts: 6 },
  { day: 'Sal', avgRisk: 49, alerts: 4 },
  { day: 'Çar', avgRisk: 58, alerts: 7 },
  { day: 'Per', avgRisk: 51, alerts: 5 },
  { day: 'Cum', avgRisk: 76, alerts: 12 }, // en yüksek kaza günü (TÜİK)
  { day: 'Cmt', avgRisk: 68, alerts: 10 }, // gece alkol bağlantılı kazalar
  { day: 'Paz', avgRisk: 42, alerts: 3 },
];
