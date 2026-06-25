import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, getRiskColor, getRiskBgColor, getRiskLabel } from '../theme/colors';
import { useRisk } from '../context/RiskContext';
import { useAuth } from '../context/AuthContext';
import RiskGauge from '../components/RiskGauge';
import FactorRow from '../components/FactorRow';
import AlertItem from '../components/AlertItem';

function useClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return time;
}

export default function DashboardScreen() {
  const { state, toggleTracking, acknowledgeAlert } = useRisk();
  const { user } = useAuth();
  const time = useClock();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const alertAnim = useRef(new Animated.Value(0)).current;

  const riskColor = getRiskColor(state.currentLevel);
  const riskBg = getRiskBgColor(state.currentLevel);
  const riskLabel = getRiskLabel(state.currentLevel);

  // Yüksek risk varsa uyarı animasyonu
  useEffect(() => {
    if (state.currentLevel === 'high') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.06, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(alertAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(alertAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      alertAnim.stopAnimation();
      pulseAnim.setValue(1);
      alertAnim.setValue(0);
    }
  }, [state.currentLevel]);

  const timeStr = time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = time.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  const unreadAlerts = state.alerts.filter(a => !a.acknowledged);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.bg} />

      {/* Header */}
      <LinearGradient
        colors={[colors.bg, 'transparent']}
        style={styles.headerGrad}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.header}>
            <View>
              <View style={styles.logoRow}>
                <Ionicons name="shield" size={20} color={colors.primary} />
                <Text style={styles.appName}>TrafficGuard</Text>
                <View style={[styles.aiBadge, { backgroundColor: colors.primaryGlow }]}>
                  <View style={styles.aiDot} />
                  <Text style={styles.aiText}>YZ AKTİF</Text>
                </View>
              </View>
                <Text style={styles.dateText}>{dateStr}</Text>
                {user && <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>Hoş geldin, {user.username}</Text>}
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.clockText}>{timeStr}</Text>
              <TouchableOpacity
                style={[styles.trackingBtn, { backgroundColor: state.isTracking ? colors.riskLowBg : colors.bgCardLight }]}
                onPress={toggleTracking}
              >
                <Ionicons
                  name={state.isTracking ? 'navigate' : 'navigate-outline'}
                  size={16}
                  color={state.isTracking ? colors.riskLow : colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Yüksek risk uyarı banner */}
        {state.currentLevel === 'high' && (
          <Animated.View style={[styles.alertBanner, { opacity: alertAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }]}>
            <LinearGradient
              colors={[colors.riskHigh + 'AA', colors.riskHigh + '66']}
              style={styles.alertBannerGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="warning" size={20} color="#fff" />
              <Text style={styles.alertBannerText}>YÜKSEK RİSK BÖLGESİ YAKININDA</Text>
              <Ionicons name="warning" size={20} color="#fff" />
            </LinearGradient>
          </Animated.View>
        )}

        {/* Risk Gauge Kartı */}
        <Animated.View style={[styles.gaugeCard, { transform: [{ scale: pulseAnim }] }]}>
          <LinearGradient
            colors={[colors.bgCard, colors.bgCardLight]}
            style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
          />
          <View style={[styles.riskIndicator, { backgroundColor: riskBg, borderColor: riskColor + '40' }]}>
            <Ionicons name="location" size={12} color={riskColor} />
            <Text style={[styles.riskIndicatorText, { color: riskColor }]}>
              {state.currentZone ? state.currentZone.name : 'Güvenli Bölge'}
            </Text>
          </View>

          <RiskGauge score={state.currentScore} size={220} />

          <View style={styles.levelRow}>
            <View style={[styles.levelBadge, { backgroundColor: riskBg, borderColor: riskColor + '60' }]}>
              <Ionicons name={state.currentLevel === 'high' ? 'alert-circle' : state.currentLevel === 'medium' ? 'warning' : 'shield-checkmark'} size={14} color={riskColor} />
              <Text style={[styles.levelText, { color: riskColor }]}>{riskLabel}</Text>
            </View>
          </View>

          <Text style={styles.updateText}>
            Son güncelleme: {state.lastUpdated.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </Text>
        </Animated.View>

        {/* Hava & Trafik Satırı */}
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <Text style={styles.infoEmoji}>{state.weather.emoji}</Text>
            <Text style={styles.infoLabel}>{state.weather.label}</Text>
            <Text style={styles.infoValue}>{state.weather.temperature}°C</Text>
            <Text style={styles.infoSub}>{state.weather.visibility} km görüş</Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="car" size={22} color={state.traffic.density === 'jam' ? colors.riskHigh : state.traffic.density === 'high' ? colors.riskMedium : colors.riskLow} />
            <Text style={styles.infoLabel}>Trafik</Text>
            <Text style={styles.infoValue}>{state.traffic.label}</Text>
            <Text style={styles.infoSub}>{state.traffic.vehiclesPerHour} araç/sa</Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="speedometer" size={22} color={colors.primary} />
            <Text style={styles.infoLabel}>Model</Text>
            <Text style={styles.infoValue}>%{state.modelConfidence}</Text>
            <Text style={styles.infoSub}>güven skoru</Text>
          </View>
        </View>

        {/* YZ Model Faktörler Kartı */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="analytics" size={18} color={colors.primary} />
              <Text style={styles.cardTitle}>YZ Model Faktörleri</Text>
            </View>
            <View style={styles.modelBadge}>
              <Text style={styles.modelBadgeText}>XGBoost + LSTM</Text>
            </View>
          </View>

          <FactorRow label="Hava Koşulları" emoji="🌦️" value={state.factors.weather} />
          <FactorRow label="Trafik Yoğunluğu" emoji="🚗" value={state.factors.traffic} />
          <FactorRow label="Zaman Faktörü" emoji="⏰" value={state.factors.time} />
          <FactorRow label="Konum Riski" emoji="📍" value={state.factors.location} />
          <FactorRow label="Hız Limiti Riski" emoji="🛣️" value={state.factors.speedLimit} />
          <FactorRow label={state.isDay ? 'Gündüz' : 'Gece'} emoji={state.isDay ? '☀️' : '🌙'} value={state.isDay ? 30 : 70} />
        </View>

        {/* Yakın Risk Bölgeleri */}
        {state.nearbyZones.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="map" size={18} color={colors.primary} />
                <Text style={styles.cardTitle}>Yakın Risk Bölgeleri</Text>
              </View>
              <Text style={styles.cardSubtitle}>{state.nearbyZones.length} bölge</Text>
            </View>
            {state.nearbyZones.slice(0, 3).map(zone => (
              <View key={zone.id} style={styles.zoneRow}>
                <View style={[styles.zoneDot, { backgroundColor: getRiskColor(zone.level) }]} />
                <View style={styles.zoneInfo}>
                  <Text style={styles.zoneName}>{zone.name}</Text>
                  <Text style={styles.zoneType}>{zone.type}</Text>
                </View>
                <View style={[styles.zoneScore, { backgroundColor: getRiskBgColor(zone.level) }]}>
                  <Text style={[styles.zoneScoreText, { color: getRiskColor(zone.level) }]}>
                    {zone.baseRisk}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Son Uyarılar */}
        {state.alerts.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="notifications" size={18} color={colors.primary} />
                <Text style={styles.cardTitle}>Son Uyarılar</Text>
              </View>
              {unreadAlerts.length > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>{unreadAlerts.length} yeni</Text>
                </View>
              )}
            </View>
            {state.alerts.slice(0, 3).map(alert => (
              <AlertItem key={alert.id} alert={alert} onAcknowledge={acknowledgeAlert} />
            ))}
          </View>
        )}

        {/* Proje Bilgisi */}
        <View style={styles.infoFooter}>
          <Ionicons name="information-circle" size={14} color={colors.textMuted} />
          <Text style={styles.footerText}>
            TÜBİTAK 2209-A | Gaziantep İslam Bilim ve Teknoloji Üniversitesi
          </Text>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  headerGrad: {
    paddingBottom: 8,
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  appName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  aiDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.riskLow,
  },
  aiText: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dateText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  clockText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  trackingBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  alertBanner: {
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
  },
  alertBannerGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  alertBannerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  gaugeCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 24,
    alignItems: 'center',
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  riskIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  riskIndicatorText: {
    fontSize: 12,
    fontWeight: '700',
  },
  levelRow: {
    marginTop: 8,
    marginBottom: 4,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  levelText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  updateText: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 8,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  infoLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  infoValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  infoSub: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 2,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
  },
  modelBadge: {
    backgroundColor: colors.primaryGlow,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  modelBadgeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  zoneDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  zoneInfo: {
    flex: 1,
  },
  zoneName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  zoneType: {
    color: colors.textMuted,
    fontSize: 11,
    textTransform: 'capitalize',
  },
  zoneScore: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneScoreText: {
    fontSize: 13,
    fontWeight: '800',
  },
  unreadBadge: {
    backgroundColor: colors.riskHighBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  unreadText: {
    color: colors.riskHigh,
    fontSize: 11,
    fontWeight: '700',
  },
  infoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
});
