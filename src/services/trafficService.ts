import { TrafficCondition } from '../types';
import { getTrafficCondition } from './riskEngine';
import { API_CONFIG } from '../config/apiConfig';

const TOMTOM_BASE = 'https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/12/json';

export async function fetchTrafficCondition(latitude: number, longitude: number): Promise<TrafficCondition> {
  const hour = new Date().getHours();

  if (!API_CONFIG.TOMTOM_API_KEY) {
    return getTrafficCondition(hour);
  }

  try {
    const url = `${TOMTOM_BASE}?key=${API_CONFIG.TOMTOM_API_KEY}&point=${latitude},${longitude}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('tomtom error');
    const data = await res.json();
    const flow = data.flowSegmentData;

    if (!flow) return getTrafficCondition(hour);

    const ratio = flow.freeFlowSpeed > 0 ? flow.currentSpeed / flow.freeFlowSpeed : 1;
    const vehiclesPerHour = Math.max(50, Math.round((1 - ratio) * 3200 + 200));

    if (flow.roadClosure || ratio < 0.3) {
      return { density: 'jam', label: 'Çok Yoğun', riskMultiplier: 1.5, vehiclesPerHour };
    }
    if (ratio < 0.6) {
      return { density: 'high', label: 'Yoğun', riskMultiplier: 1.3, vehiclesPerHour };
    }
    if (ratio < 0.85) {
      return { density: 'medium', label: 'Orta Yoğun', riskMultiplier: 1.1, vehiclesPerHour };
    }
    return { density: 'low', label: 'Hafif', riskMultiplier: 1.0, vehiclesPerHour };
  } catch {
    return getTrafficCondition(hour);
  }
}
