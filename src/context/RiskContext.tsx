import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { RiskState, RiskZone, AlertRecord, AppSettings, Coordinate } from '../types';
import { calculateRisk, calculateModelConfidence, getTrafficCondition } from '../services/riskEngine';
import { fetchCurrentWeather } from '../services/weatherService';
import { fetchTrafficCondition } from '../services/trafficService';
import { getCurrentLocation, watchLocation } from '../services/locationService';
import { scoreToLevel } from '../theme/colors';
import { INITIAL_ALERTS, WEATHER_CONDITIONS } from '../data/mockData';
import { RISK_ZONES } from '../data/riskDataset';
import {
  generateRoutePath,
  getRouteDistanceKm,
  findApproachingZone,
  findRiskZonesAlongRoute,
  generateSafeRoutePath,
} from '../services/navigationService';
import * as Haptics from 'expo-haptics';
import type { LocationSubscription } from 'expo-location';

const DEFAULT_LOCATION: Coordinate = { latitude: 37.0662, longitude: 37.3833 };

const DEFAULT_SETTINGS: AppSettings = {
  alertThreshold: 65,
  soundEnabled: true,
  vibrationEnabled: true,
  visualAlerts: true,
  mapType: 'standard',
  showAllZones: true,
  driverExperience: 'intermediate',
  updateInterval: 10,
};

interface RiskContextValue {
  state: RiskState;
  settings: AppSettings;
  updateSettings: (s: Partial<AppSettings>) => void;
  acknowledgeAlert: (id: string) => void;
  clearAlerts: () => void;
  toggleTracking: () => void;
  setDestination: (zone: RiskZone | null) => void;
  startNavigation: () => void;
  acceptRiskRoute: () => void;
  rejectRiskRoute: () => void;
  stopNavigation: () => void;
}

const RiskContext = createContext<RiskContextValue | null>(null);

export const useRisk = () => {
  const ctx = useContext(RiskContext);
  if (!ctx) throw new Error('useRisk must be used within RiskProvider');
  return ctx;
};

export const RiskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const alertIdCounter = useRef(100);
  const locationRef = useRef<Coordinate>(DEFAULT_LOCATION);
  const locationSubRef = useRef<LocationSubscription | null>(null);

  const initialNow = new Date();
  const initialWeather = WEATHER_CONDITIONS[0];
  const initialTraffic = getTrafficCondition(initialNow.getHours());
  const initialCalc = calculateRisk(DEFAULT_LOCATION, initialWeather, initialTraffic, initialNow);

  const [state, setState] = useState<RiskState>({
    currentScore: initialCalc.score,
    currentLevel: scoreToLevel(initialCalc.score),
    factors: initialCalc.factors,
    weather: initialWeather,
    traffic: initialTraffic,
    currentZone: initialCalc.currentZone,
    nearbyZones: initialCalc.nearbyZones,
    alerts: INITIAL_ALERTS,
    isTracking: true,
    lastUpdated: initialNow,
    modelConfidence: calculateModelConfidence(initialCalc.factors),
    location: DEFAULT_LOCATION,
    isDay: initialCalc.isDay,
    destination: null,
    isNavigating: false,
    routePath: [],
    routeDistanceKm: 0,
    routeWarning: null,
    pendingRiskZones: [],
    pendingRoutePath: null,
    pendingRouteType: null,
  });

  const prevScore = useRef(initialCalc.score);
  const routeWarningZoneIdRef = useRef<string | null>(null);

  // Gerçek GPS takibi
  useEffect(() => {
    let active = true;

    getCurrentLocation().then(loc => {
      if (active) locationRef.current = loc;
    });

    watchLocation((loc) => {
      if (active) locationRef.current = loc;
    }).then(sub => {
      locationSubRef.current = sub;
    }).catch(() => {});

    return () => {
      active = false;
      locationSubRef.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (!state.isTracking) return;

    const update = async () => {
      const now = new Date();
      const loc = locationRef.current;

      const [weather, traffic] = await Promise.all([
        fetchCurrentWeather(loc.latitude, loc.longitude),
        fetchTrafficCondition(loc.latitude, loc.longitude),
      ]);

      const calc = calculateRisk(loc, weather, traffic, now);
      const confidence = calculateModelConfidence(calc.factors);
      const level = scoreToLevel(calc.score);
      const crossedThreshold =
        calc.score >= settings.alertThreshold && prevScore.current < settings.alertThreshold;

      setState(prev => {
        let alerts = prev.alerts;
        let routeWarning: string | null = null;

        if (prev.isNavigating && prev.destination) {
          const approachTarget = findApproachingZone(loc, [prev.destination, ...calc.nearbyZones], 300);
          if (calc.currentZone && calc.currentZone.level !== 'low') {
            routeWarning = `Riskli bölgedesiniz: ${calc.currentZone.name}`;
          } else if (approachTarget) {
            routeWarning = `Yaklaşıyorsunuz: ${approachTarget.name} (${approachTarget.level === 'high' ? 'Yüksek' : approachTarget.level === 'medium' ? 'Orta' : 'Düşük'})`;
          } else {
            routeWarning = `Navigasyon açık: ${prev.destination.name} hedefiniz.`;
          }

          const warningZone = findApproachingZone(loc, calc.nearbyZones, 300);
          if (warningZone && warningZone.id !== routeWarningZoneIdRef.current) {
            if (settings.vibrationEnabled) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            }
            const warningAlert: AlertRecord = {
              id: `a${++alertIdCounter.current}`,
              timestamp: new Date(),
              zoneName: warningZone.name,
              zoneType: warningZone.type,
              riskLevel: warningZone.level,
              riskScore: warningZone.baseRisk,
              reasons: warningZone.reasons,
              coordinate: warningZone.coordinate,
              acknowledged: false,
            };
            alerts = [warningAlert, ...alerts].slice(0, 50);
            routeWarningZoneIdRef.current = warningZone.id;
          } else if (!warningZone && (!calc.currentZone || calc.currentZone.level === 'low')) {
            routeWarningZoneIdRef.current = null;
          }
        }

        if (crossedThreshold && calc.currentZone) {
          if (settings.vibrationEnabled) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }
          const newAlert: AlertRecord = {
            id: `a${++alertIdCounter.current}`,
            timestamp: new Date(),
            zoneName: calc.currentZone.name,
            zoneType: calc.currentZone.type,
            riskLevel: level,
            riskScore: calc.score,
            reasons: calc.currentZone.reasons,
            coordinate: calc.currentZone.coordinate,
            acknowledged: false,
          };
          alerts = [newAlert, ...alerts].slice(0, 50);
        }

        return {
          ...prev,
          currentScore: calc.score,
          currentLevel: level,
          factors: calc.factors,
          weather,
          traffic,
          currentZone: calc.currentZone,
          nearbyZones: calc.nearbyZones,
          alerts,
          lastUpdated: now,
          modelConfidence: confidence,
          location: loc,
          isDay: calc.isDay,
          routeWarning,
        };
      });

      prevScore.current = calc.score;
    };

    update();
    const interval = setInterval(update, settings.updateInterval * 1000);
    return () => clearInterval(interval);
  }, [state.isTracking, settings.alertThreshold, settings.updateInterval, settings.vibrationEnabled]);

  const updateSettings = (s: Partial<AppSettings>) => setSettings(prev => ({ ...prev, ...s }));
  const acknowledgeAlert = (id: string) =>
    setState(prev => ({ ...prev, alerts: prev.alerts.map(a => a.id === id ? { ...a, acknowledged: true } : a) }));
  const clearAlerts = () => setState(prev => ({ ...prev, alerts: [] }));
  const toggleTracking = () => setState(prev => ({ ...prev, isTracking: !prev.isTracking }));

  const setDestination = (zone: RiskZone | null) => {
    setState(prev => {
      const currentLocation = prev.location ?? DEFAULT_LOCATION;
      const directRoute = zone ? generateRoutePath(currentLocation, zone.coordinate) : [];
      const routeDistanceKm = directRoute.length > 0 ? getRouteDistanceKm(directRoute) : 0;
      const riskZones = zone ? findRiskZonesAlongRoute(directRoute, RISK_ZONES) : [];
      return {
        ...prev,
        destination: zone,
        routePath: riskZones.length > 0 ? [] : directRoute,
        routeDistanceKm,
        pendingRiskZones: riskZones,
        pendingRoutePath: riskZones.length > 0 ? directRoute : null,
        pendingRouteType: riskZones.length > 0 ? 'direct' : null,
        routeWarning: zone
          ? riskZones.length > 0
            ? `Bu rota üzerinde ${riskZones.length} riskli yol var. Kabul ederseniz bu güzergâh ile devam edin veya alternatif rota seçin.`
            : `Hedef seçildi: ${zone.name}`
          : null,
      };
    });
  };

  const startNavigation = () => {
    setState(prev => {
      if (!prev.destination || !prev.location) return prev;
      const directRoute = generateRoutePath(prev.location, prev.destination.coordinate);
      const riskZones = findRiskZonesAlongRoute(directRoute, RISK_ZONES);
      if (riskZones.length > 0) {
        return {
          ...prev,
          isNavigating: false,
          routePath: [],
          routeDistanceKm: getRouteDistanceKm(directRoute),
          pendingRiskZones: riskZones,
          pendingRoutePath: directRoute,
          pendingRouteType: 'direct',
          routeWarning: `Rotada riskli yol var. Riskli rotayı kabul etmek için onay verin, alternatif için reddedin.`,
        };
      }
      return {
        ...prev,
        isNavigating: true,
        routePath: directRoute,
        routeDistanceKm: getRouteDistanceKm(directRoute),
        pendingRiskZones: [],
        pendingRoutePath: null,
        pendingRouteType: null,
        routeWarning: `Navigasyon başladı: ${prev.destination.name}`,
      };
    });
  };

  const acceptRiskRoute = () => {
    setState(prev => {
      if (!prev.destination || !prev.location) return prev;
      const directRoute = generateRoutePath(prev.location, prev.destination.coordinate);
      return {
        ...prev,
        isNavigating: true,
        routePath: directRoute,
        routeDistanceKm: getRouteDistanceKm(directRoute),
        pendingRiskZones: [],
        pendingRoutePath: null,
        pendingRouteType: null,
        routeWarning: `Riskli rotayı kabul ettiniz. Navigasyon başladı.`,
      };
    });
  };

  const rejectRiskRoute = () => {
    setState(prev => {
      if (!prev.destination || !prev.location) return prev;
      const alternativePath = generateSafeRoutePath(prev.location, prev.destination.coordinate, RISK_ZONES);
      const isAlternativeSafe = findRiskZonesAlongRoute(alternativePath, RISK_ZONES).length === 0;
      return {
        ...prev,
        isNavigating: true,
        routePath: alternativePath,
        routeDistanceKm: getRouteDistanceKm(alternativePath),
        pendingRiskZones: [],
        pendingRoutePath: null,
        pendingRouteType: null,
        routeWarning: isAlternativeSafe
          ? 'Alternatif güvenli rota seçildi. Navigasyon başladı.'
          : 'Alternatif rota bulunamadı, mevcut rota ile devam ediliyor.',
      };
    });
  };

  const stopNavigation = () => {
    setState(prev => ({
      ...prev,
      isNavigating: false,
      routePath: [],
      routeDistanceKm: 0,
      routeWarning: null,
      destination: null,
      pendingRiskZones: [],
      pendingRoutePath: null,
      pendingRouteType: null,
    }));
  };

  return (
    <RiskContext.Provider
      value={{
        state,
        settings,
        updateSettings,
        acknowledgeAlert,
        clearAlerts,
        toggleTracking,
        setDestination,
        startNavigation,
        acceptRiskRoute,
        rejectRiskRoute,
        stopNavigation,
      }}
    >
      {children}
    </RiskContext.Provider>
  );
};
