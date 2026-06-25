import { RiskLevel } from '../theme/colors';

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface RiskZone {
  id: string;
  name: string;
  coordinate: Coordinate;
  radius: number;
  baseRisk: number;
  level: RiskLevel;
  type: 'kavşak' | 'köprü' | 'otoyol' | 'şehir merkezi' | 'sanayi' | 'okul' | 'eğimli yol' | 'alışveriş merkezi' | 'tarihi alan' | 'müze' | 'ana yol' | 'havalimanı' | 'merkez meydan' | 'ana cadde' | 'park' | 'ticari bölge' | 'müze yolu';
  reasons: string[];
  speedLimit: number;
}

export interface WeatherCondition {
  type: 'clear' | 'rain' | 'fog' | 'snow' | 'wind';
  label: string;
  emoji: string;
  riskMultiplier: number;
  temperature: number;
  humidity: number;
  visibility: number;
  windSpeed: number;
}

export interface TrafficCondition {
  density: 'low' | 'medium' | 'high' | 'jam';
  label: string;
  riskMultiplier: number;
  vehiclesPerHour: number;
}

export interface RiskFactors {
  weather: number;
  traffic: number;
  time: number;
  location: number;
  speedLimit: number;
  total: number;
}

export interface AlertRecord {
  id: string;
  timestamp: Date;
  zoneName: string;
  zoneType: string;
  riskLevel: RiskLevel;
  riskScore: number;
  reasons: string[];
  coordinate: Coordinate;
  acknowledged: boolean;
}

export interface AppSettings {
  alertThreshold: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  visualAlerts: boolean;
  mapType: 'standard' | 'satellite' | 'hybrid';
  showAllZones: boolean;
  driverExperience: 'beginner' | 'intermediate' | 'expert';
  updateInterval: number;
}

export interface RiskState {
  currentScore: number;
  currentLevel: RiskLevel;
  factors: RiskFactors;
  weather: WeatherCondition;
  traffic: TrafficCondition;
  currentZone: RiskZone | null;
  nearbyZones: RiskZone[];
  alerts: AlertRecord[];
  isTracking: boolean;
  lastUpdated: Date;
  modelConfidence: number;
  location: Coordinate | null;
  isDay: boolean;
  destination: RiskZone | null;
  isNavigating: boolean;
  routePath: Coordinate[];
  routeDistanceKm: number;
  routeWarning: string | null;
  pendingRiskZones: RiskZone[];
  pendingRoutePath: Coordinate[] | null;
  pendingRouteType: 'direct' | 'alternative' | null;
}
