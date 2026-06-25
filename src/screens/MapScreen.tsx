import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Animated, Linking, TextInput,
} from 'react-native';
import MapView, { Circle, Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, getRiskColor, getRiskBgColor, getRiskLabel } from '../theme/colors';
import { useRisk } from '../context/RiskContext';
import { RISK_ZONES } from '../data/riskDataset';
import { generateSafeRoutePath, generateRoutePath, findRiskZonesAlongRoute, buildGoogleMapsUrl, generateSafeRouteWaypoint } from '../services/navigationService';
import { Coordinate, RiskZone } from '../types';



// Risk rengini hex'e çevir ve saydamlık ekle
function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export default function MapScreen() {
  const { state, settings, setDestination, startNavigation, acceptRiskRoute, rejectRiskRoute, stopNavigation } = useRisk();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const [selectedZone, setSelectedZone] = useState<RiskZone | null>(null);
  const [filter, setFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
  const [routeTarget, setRouteTarget] = useState<Coordinate | null>(null);
  const [destinationInput, setDestinationInput] = useState<string>('');
  const [pendingRiskZones, setPendingRiskZones] = useState<RiskZone[]>([]);
  const [pendingRoutePath, setPendingRoutePath] = useState<Coordinate[] | null>(null);
  const [safeRoutePath, setSafeRoutePath] = useState<Coordinate[] | null>(null);
  const [routeSafe, setRouteSafe] = useState<boolean | null>(null);
  const slideAnim = useRef(new Animated.Value(300)).current;

  const location = state.location ?? { latitude: 37.0662, longitude: 37.3833 };
  const showZone = settings.showAllZones;

  const filteredZones = RISK_ZONES.filter(z =>
    (showZone || z.level !== 'low') &&
    (filter === 'all' || z.level === filter)
  );

  const openZoneDetail = (zone: RiskZone) => {
    setSelectedZone(zone);
    Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 70 }).start();
  };

  const closeZoneDetail = () => {
    Animated.timing(slideAnim, { toValue: 300, duration: 250, useNativeDriver: true }).start(() => {
      setSelectedZone(null);
    });
  };

  const centerOnUser = () => {
    mapRef.current?.animateToRegion({
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    }, 1000);
  };

  const clearRouteSelection = () => {
    setRouteTarget(null);
    setDestinationInput('');
    setPendingRiskZones([]);
    setPendingRoutePath(null);
    setSafeRoutePath(null);
    setRouteSafe(null);
  };

  const calculateRoutes = (target: Coordinate) => {
    const directRoute = generateRoutePath(location, target);
    const riskZones = findRiskZonesAlongRoute(directRoute, RISK_ZONES);
    const safeRoute = generateSafeRoutePath(location, target, RISK_ZONES);
    const isSafe = riskZones.length === 0;

    setRouteTarget(target);
    setPendingRoutePath(directRoute);
    setSafeRoutePath(safeRoute);
    setPendingRiskZones(riskZones);
    setRouteSafe(isSafe);
  };

  const handleSearchDestination = () => {
    if (!destinationInput.trim()) return;
    const matchingZone = RISK_ZONES.find(z =>
      z.name.toLowerCase().includes(destinationInput.toLowerCase())
    );
    if (matchingZone) {
      calculateRoutes(matchingZone.coordinate);
    }
  };

  const openGoogleMapsDirect = async (target: Coordinate) => {
    const url = buildGoogleMapsUrl(location, target);
    await Linking.openURL(url);
  };

  const openGoogleMapsAlternative = async (target: Coordinate) => {
    const waypoint = generateSafeRouteWaypoint(location, target, RISK_ZONES);
    const url = buildGoogleMapsUrl(location, target, waypoint ?? undefined);
    await Linking.openURL(url);
  };

  return (
    <View style={styles.root}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        mapType={settings.mapType}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
        showsUserLocation={false}
        showsCompass={false}
        showsScale={false}
      >
        {/* Risk bölge daireleri */}
        {filteredZones.map(zone => {
          const c = getRiskColor(zone.level);
          return (
            <React.Fragment key={zone.id}>
              {/* Dış parlama halkası */}
              <Circle
                center={zone.coordinate}
                radius={zone.radius * 1.3}
                strokeColor="transparent"
                fillColor={hexToRgba(c, 0.06)}
              />
              {/* Ana risk dairesi */}
              <Circle
                center={zone.coordinate}
                radius={zone.radius}
                strokeColor={c + '80'}
                strokeWidth={2}
                fillColor={hexToRgba(c, 0.18)}
              />
            </React.Fragment>
          );
        })}

        {/* Risk bölge işaretçileri */}
        {filteredZones.map(zone => (
          <Marker
            key={`m-${zone.id}`}
            coordinate={zone.coordinate}
            onPress={() => openZoneDetail(zone)}
          >
            <View style={[styles.markerContainer, { borderColor: getRiskColor(zone.level) }]}>
              <View style={[styles.markerInner, { backgroundColor: getRiskColor(zone.level) }]}>
                <Text style={styles.markerScore}>{zone.baseRisk}</Text>
              </View>
            </View>
            <View style={[styles.markerTip, { borderTopColor: getRiskColor(zone.level) }]} />
          </Marker>
        ))}

        {state.routePath.length > 1 && (
          <Polyline
            coordinates={state.routePath}
            strokeColor={colors.primary}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
            geodesic={true}
          />
        )}
        {pendingRoutePath && pendingRoutePath.length > 1 && (
          <Polyline
            coordinates={pendingRoutePath}
            strokeColor={colors.riskHigh}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
            geodesic={true}
            zIndex={2}
          />
        )}
        {safeRoutePath && safeRoutePath.length > 1 && pendingRoutePath && (
          <Polyline
            coordinates={safeRoutePath}
            strokeColor={colors.riskLow}
            strokeWidth={4}
            lineCap="round"
            lineJoin="round"
            lineDashPattern={[10, 8]}
            geodesic={true}
            zIndex={1}
          />
        )}

        {state.destination && (
          <Marker coordinate={state.destination.coordinate} title={state.destination.name}>
            <View style={styles.destinationMarker}>
              <Ionicons name="flag" size={20} color="#fff" />
            </View>
          </Marker>
        )}
        {routeTarget && (
          <Marker coordinate={routeTarget} title="Hedef Nokta">
            <View style={[styles.destinationMarker, { backgroundColor: colors.riskMedium }]}> 
              <Ionicons name="navigate" size={20} color="#fff" />
            </View>
          </Marker>
        )}

        {/* Kullanıcı konumu */}
        <Marker coordinate={location} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={styles.userMarkerOuter}>
            <View style={styles.userMarkerInner}>
              <Ionicons name="navigate" size={14} color="#fff" />
            </View>
          </View>
        </Marker>
      </MapView>

      {/* Üst overlay */}
      <SafeAreaView edges={['top']} style={styles.topOverlay} pointerEvents="box-none">
        <LinearGradient colors={[colors.bg + 'EE', 'transparent']} style={styles.topGrad}>
          <View style={styles.topHeader}>
            <View>
              <Text style={styles.screenTitle}>Risk Haritası</Text>
              <Text style={styles.screenSub}>Gaziantep • {filteredZones.length} bölge</Text>
            </View>
            <View style={[styles.currentRiskPill, { backgroundColor: getRiskBgColor(state.currentLevel), borderColor: getRiskColor(state.currentLevel) + '60' }]}>
              <View style={[styles.riskDot, { backgroundColor: getRiskColor(state.currentLevel) }]} />
              <Text style={[styles.currentRiskText, { color: getRiskColor(state.currentLevel) }]}>
                {state.currentScore} — {getRiskLabel(state.currentLevel)}
              </Text>
            </View>
          </View>

          {/* Hedef arama alanı */}
          <View style={styles.searchContainer}>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Gaziantep'te bölge yazın..."
                placeholderTextColor={colors.textMuted}
                value={destinationInput}
                onChangeText={setDestinationInput}
              />
              {destinationInput.length > 0 && (
                <TouchableOpacity onPress={() => setDestinationInput('')}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
            {destinationInput.length > 0 && (
              <ScrollView style={styles.searchResults} nestedScrollEnabled={true}>
                {RISK_ZONES.filter(z =>
                  z.name.toLowerCase().includes(destinationInput.toLowerCase())
                ).map(zone => (
                  <TouchableOpacity
                    key={zone.id}
                    style={styles.searchResult}
                    onPress={() => {
                      calculateRoutes(zone.coordinate);
                      setDestinationInput('');
                    }}
                  >
                    <Ionicons name="location" size={16} color={colors.textSecondary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.searchResultName}>{zone.name}</Text>
                      <Text style={styles.searchResultType}>{zone.type} • {zone.baseRisk}</Text>
                    </View>
                    <View style={[styles.searchResultBadge, { backgroundColor: getRiskBgColor(zone.level) }]}>
                      <Text style={[styles.searchResultBadgeText, { color: getRiskColor(zone.level) }]}>
                        {zone.baseRisk}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Filtre butonları */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {([
              { key: 'all', label: 'Tümü' },
              { key: 'high', label: 'Yüksek' },
              { key: 'medium', label: 'Orta' },
              { key: 'low', label: 'Düşük' },
            ] as const).map(f => (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterBtn, filter === f.key && styles.filterBtnActive]}
                onPress={() => setFilter(f.key)}
              >
                {f.key !== 'all' && (
                  <View style={[styles.filterDot, { backgroundColor: f.key === 'high' ? colors.riskHigh : f.key === 'medium' ? colors.riskMedium : colors.riskLow }]} />
                )}
                <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {state.destination && (
            <View style={styles.routeCard}>
              <View style={styles.routeHeader}>
                <Text style={styles.routeTitle}>Navigasyon Hedefi</Text>
                <Text style={styles.routeDistance}>{(state.routeDistanceKm * 1000).toFixed(0)} m</Text>
              </View>
              <Text style={styles.routeSubtitle}>{state.destination.name} • {state.destination.type}</Text>
              <View style={styles.routeButtons}>
                <TouchableOpacity
                  style={[styles.routeBtn, state.isNavigating ? styles.routeBtnActive : null]}
                  onPress={state.isNavigating ? stopNavigation : startNavigation}
                >
                  <Text style={styles.routeBtnText}>{state.isNavigating ? 'Navigasyonu Durdur' : 'Navigasyona Başla'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.routeBtnSecondary} onPress={() => setDestination(null)}>
                  <Text style={styles.routeBtnSecondaryText}>Hedefi Temizle</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </LinearGradient>
      </SafeAreaView>

      {/* Konum butonu */}
      <TouchableOpacity style={[styles.locateBtn, { bottom: 120 + insets.bottom }]} onPress={centerOnUser}>
        <Ionicons name="locate" size={22} color={colors.primary} />
      </TouchableOpacity>

      {state.routeWarning && (
        <View style={[styles.routeWarningBanner, { bottom: 170 + insets.bottom }]}> 
          <Ionicons name="warning" size={18} color="#fff" />
          <Text style={styles.routeWarningText}>{state.routeWarning}</Text>
        </View>
      )}

      {routeTarget && (
        <View style={[styles.pendingRiskCard, { bottom: 260 + insets.bottom }]}> 
          <Text style={styles.pendingRiskTitle}>Hedef seçildi</Text>
          <Text style={styles.pendingRiskText}>
            {routeSafe
              ? 'Bu rota üzerinde riskli nokta bulunmuyor. Google Haritalar’da açabilirsiniz.'
              : `Bu hedefe giderken rotada ${pendingRiskZones.length} riskli nokta var.`}
          </Text>
          {!routeSafe && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pendingRiskZoneList} contentContainerStyle={{ gap: 10 }}>
              {pendingRiskZones.map(zone => (
                <View key={zone.id} style={styles.pendingRiskZoneItem}>
                  <Text style={styles.pendingRiskZoneName}>{zone.name}</Text>
                  <Text style={styles.pendingRiskZoneInfo}>{zone.type} · {zone.baseRisk} / 100</Text>
                </View>
              ))}
            </ScrollView>
          )}
          <View style={styles.pendingRiskButtons}>
            {routeSafe ? (
              <TouchableOpacity
                style={[styles.pendingRiskBtn, styles.pendingRiskBtnAccept]}
                onPress={() => {
                  openGoogleMapsDirect(routeTarget);
                  clearRouteSelection();
                }}
              >
                <Text style={styles.pendingRiskBtnText}>Google Haritalarda Aç</Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.pendingRiskBtn, styles.pendingRiskBtnReject]}
                  onPress={() => {
                    openGoogleMapsAlternative(routeTarget);
                    clearRouteSelection();
                  }}
                >
                  <Text style={styles.pendingRiskBtnText}>Alternatif Rotayı Aç</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.pendingRiskBtn, styles.pendingRiskBtnAccept]}
                  onPress={() => {
                    openGoogleMapsDirect(routeTarget);
                    clearRouteSelection();
                  }}
                >
                  <Text style={styles.pendingRiskBtnText}>Riskli Rotayı Aç</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      )}

      {/* Lejant */}
      <View style={[styles.legend, { bottom: 110 + insets.bottom }]}>
        {[
          { label: 'Yüksek', color: colors.riskHigh },
          { label: 'Orta', color: colors.riskMedium },
          { label: 'Düşük', color: colors.riskLow },
        ].map(l => (
          <View key={l.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: l.color }]} />
            <Text style={styles.legendText}>{l.label}</Text>
          </View>
        ))}
      </View>

      {/* Bölge detay kartı */}
      {selectedZone && (
        <Animated.View style={[styles.detailSheet, { bottom: 16 + insets.bottom, transform: [{ translateY: slideAnim }] }]}>
          <LinearGradient colors={[colors.bgCardLight, colors.bgCard]} style={styles.detailGrad}>
            <View style={styles.detailHandle} />
            <View style={styles.detailHeader}>
              <View>
                <Text style={styles.detailName}>{selectedZone.name}</Text>
                <Text style={styles.detailType}>{selectedZone.type}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <View style={[styles.detailBadge, { backgroundColor: getRiskBgColor(selectedZone.level), borderColor: getRiskColor(selectedZone.level) + '50' }]}>
                  <Text style={[styles.detailBadgeText, { color: getRiskColor(selectedZone.level) }]}>
                    {selectedZone.baseRisk} / 100
                  </Text>
                </View>
                <TouchableOpacity onPress={closeZoneDetail} style={styles.closeBtn}>
                  <Ionicons name="close" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {selectedZone.reasons.length > 0 && (
              <>
                <Text style={styles.detailSectionTitle}>Risk Nedenleri</Text>
                {selectedZone.reasons.map((r, i) => (
                  <View key={i} style={styles.reasonRow}>
                    <Ionicons name="alert-circle" size={14} color={getRiskColor(selectedZone.level)} />
                    <Text style={styles.reasonRowText}>{r}</Text>
                  </View>
                ))}
              </>
            )}

            <TouchableOpacity
              style={[styles.navigateActionBtn, { backgroundColor: state.isNavigating && state.destination?.id === selectedZone.id ? colors.riskHigh : colors.primary }]}
              onPress={() => {
                setDestination(selectedZone);
                if (state.isNavigating && state.destination?.id === selectedZone.id) {
                  stopNavigation();
                } else {
                  startNavigation();
                }
              }}
            >
              <Text style={styles.navigateActionText}>
                {state.isNavigating && state.destination?.id === selectedZone.id ? 'Navigasyonu Durdur' : 'Navigasyona Başla'}
              </Text>
            </TouchableOpacity>

            <View style={styles.coordRow}>
              <Ionicons name="location" size={12} color={colors.textMuted} />
              <Text style={styles.coordText}>
                {selectedZone.coordinate.latitude.toFixed(4)}°N, {selectedZone.coordinate.longitude.toFixed(4)}°E
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  map: { flex: 1 },
  topOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
  },
  topGrad: {
    paddingBottom: 12,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 8,
    marginBottom: 10,
  },
  screenTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  screenSub: {
    color: colors.textMuted,
    fontSize: 12,
  },
  currentRiskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  riskDot: { width: 8, height: 8, borderRadius: 4 },
  currentRiskText: { fontSize: 12, fontWeight: '700' },
  filterRow: { marginTop: 4 },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterBtnActive: {
    backgroundColor: colors.primaryGlow,
    borderColor: colors.primary + '60',
  },
  filterDot: { width: 7, height: 7, borderRadius: 3.5 },
  filterText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  filterTextActive: { color: colors.primary },
  routeCard: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    padding: 14,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  routeTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  routeDistance: { color: colors.textSecondary, fontSize: 12 },
  routeSubtitle: { color: colors.textMuted, fontSize: 12, marginBottom: 10 },
  routeButtons: { flexDirection: 'row', gap: 10 },
  routeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  routeBtnActive: { backgroundColor: colors.riskHigh },
  routeBtnText: { color: '#fff', fontWeight: '800' },
  routeBtnSecondary: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.bgCardLight,
    alignItems: 'center',
  },
  routeBtnSecondaryText: { color: colors.textSecondary, fontWeight: '700' },
  pendingRiskCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  pendingRiskTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  pendingRiskText: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 18,
  },
  pendingRiskZoneList: {
    maxHeight: 68,
    marginBottom: 12,
  },
  pendingRiskZoneItem: {
    minWidth: 155,
    borderRadius: 14,
    padding: 12,
    backgroundColor: colors.bgCardLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pendingRiskZoneName: {
    color: colors.text,
    fontWeight: '700',
    marginBottom: 4,
  },
  pendingRiskZoneInfo: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  pendingRiskButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  pendingRiskBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingRiskBtnAccept: {
    backgroundColor: colors.riskHigh,
  },
  pendingRiskBtnReject: {
    backgroundColor: colors.primary,
  },
  pendingRiskBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  routeWarningBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.riskHigh,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.riskHigh + '80',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  routeWarningText: { color: '#fff', fontSize: 13, fontWeight: '700', flex: 1 },
  destinationMarker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  navigateActionBtn: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  navigateActionText: { color: '#fff', fontWeight: '800' },
  locateBtn: {
    position: 'absolute',
    right: 16,
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  legend: {
    position: 'absolute',
    left: 16,
    backgroundColor: colors.bgCard + 'EE',
    borderRadius: 12,
    padding: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  markerContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerScore: { color: '#fff', fontSize: 11, fontWeight: '800' },
  markerTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    alignSelf: 'center',
  },
  userMarkerOuter: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userMarkerInner: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  detailSheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  detailGrad: { padding: 16 },
  detailHandle: {
    width: 36,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  detailName: { color: colors.text, fontSize: 16, fontWeight: '800', maxWidth: '65%' },
  detailType: { color: colors.textMuted, fontSize: 12, textTransform: 'capitalize', marginTop: 2 },
  detailBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  detailBadgeText: { fontSize: 13, fontWeight: '800' },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.bgCardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailSectionTitle: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  reasonRowText: { color: colors.textSecondary, fontSize: 13 },
  coordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  coordText: { color: colors.textMuted, fontSize: 11 },
  searchContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  searchResults: {
    maxHeight: 220,
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchResultName: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  searchResultType: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  searchResultBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchResultBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pendingRiskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  routeComparison: {
    gap: 12,
    marginVertical: 12,
  },
  routeComparisonTitle: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 8,
  },
  routeOption: {
    backgroundColor: colors.bgCardLight,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  routeOptionTitle: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  routeOptionInfo: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 10,
  },
  riskZoneBadge: {
    backgroundColor: colors.riskHigh + '20',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.riskHigh,
  },
  riskZoneBadgeText: {
    color: colors.riskHigh,
    fontSize: 11,
    fontWeight: '600',
  },
  routeSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  routeSelectBtnDanger: {
    backgroundColor: colors.riskHigh,
  },
  routeSelectBtnSafe: {
    backgroundColor: colors.riskLow,
  },
  routeSelectBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
});
