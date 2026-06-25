import { WeatherCondition } from '../types';
import { WEATHER_CONDITIONS } from '../data/mockData';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const CACHE_MS = 15 * 60 * 1000;

let cachedWeather: WeatherCondition | null = null;
let lastFetch = 0;

function wmoToType(code: number, windSpeed: number, precipitation: number): WeatherCondition['type'] {
  if (windSpeed > 45) return 'wind';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 56 && code <= 57) || (code >= 66 && code <= 67) || (code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'snow';
  if ((code >= 51 && code <= 55) || (code >= 61 && code <= 65) || (code >= 80 && code <= 82) || code >= 95) return 'rain';
  return 'clear';
}

function calcRiskMultiplier(type: WeatherCondition['type'], precipitation: number, windSpeed: number, visibility: number): number {
  let m = 1.0;
  if (type === 'rain') m = 1.2 + Math.min(0.35, precipitation * 0.08);
  else if (type === 'fog') m = 1.4 + Math.max(0, (3 - visibility) * 0.08);
  else if (type === 'snow') m = 1.7 + Math.min(0.3, precipitation * 0.05);
  else if (type === 'wind') m = 1.15 + Math.min(0.25, (windSpeed - 45) * 0.008);
  if (windSpeed > 55 && m < 1.3) m = 1.3;
  return Math.min(2.2, Math.round(m * 100) / 100);
}

export async function fetchCurrentWeather(latitude: number, longitude: number): Promise<WeatherCondition> {
  const now = Date.now();
  if (cachedWeather && now - lastFetch < CACHE_MS) return cachedWeather;

  try {
    const url = `${OPEN_METEO_URL}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,visibility`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('open-meteo error');
    const data = await res.json();
    const c = data.current;

    const weatherType = wmoToType(c.weather_code, c.wind_speed_10m, c.precipitation);
    const base = WEATHER_CONDITIONS.find(w => w.type === weatherType) ?? WEATHER_CONDITIONS[0];
    const visibilityKm = c.visibility != null ? Math.round(c.visibility / 100) / 10 : base.visibility;

    const weather: WeatherCondition = {
      ...base,
      temperature: Math.round(c.temperature_2m),
      humidity: Math.round(c.relative_humidity_2m),
      visibility: visibilityKm,
      windSpeed: Math.round(c.wind_speed_10m),
      riskMultiplier: calcRiskMultiplier(weatherType, c.precipitation, c.wind_speed_10m, visibilityKm),
    };

    cachedWeather = weather;
    lastFetch = now;
    return weather;
  } catch {
    return cachedWeather ?? WEATHER_CONDITIONS[0];
  }
}
