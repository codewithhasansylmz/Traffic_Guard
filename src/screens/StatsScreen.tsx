import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Rect, Text as SvgText, Line, Path, Circle, G } from 'react-native-svg';
import { colors } from '../theme/colors';
import { useRisk } from '../context/RiskContext';
import StatCard from '../components/StatCard';
import { HOURLY_RISK_DATA, WEEKLY_STATS, PROVINCIAL_STATS } from '../data/mockData';

const { width } = Dimensions.get('window');

// Saatlik çizgi grafik bileşeni
function LineChart({ data }: { data: { hour: number; risk: number }[] }) {
  const W = width - 48;
  const H = 150;
  const pad = { top: 16, bottom: 28, left: 28, right: 8 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;

  const xs = data.map((_, i) => pad.left + (i / (data.length - 1)) * chartW);
  const ys = data.map(d => pad.top + ((100 - d.risk) / 100) * chartH);

  const pathD = xs.map((x, i) => `${i === 0 ? 'M' : 'L'} ${x} ${ys[i]}`).join(' ');
  const areaD = `${pathD} L ${xs[xs.length - 1]} ${H - pad.bottom} L ${xs[0]} ${H - pad.bottom} Z`;

  const currentHour = new Date().getHours();

  return (
    <Svg width={W} height={H}>
      {/* Yatay grid çizgileri */}
      {[0, 25, 50, 75, 100].map(v => {
        const y = pad.top + ((100 - v) / 100) * chartH;
        return (
          <G key={v}>
            <Line x1={pad.left} y1={y} x2={W - pad.right} y2={y} stroke={colors.border} strokeWidth={1} strokeDasharray="4 4" />
            <SvgText x={pad.left - 4} y={y + 4} textAnchor="end" fill={colors.textMuted} fontSize={9}>{v}</SvgText>
          </G>
        );
      })}

      {/* Alan dolgusu */}
      <Path d={areaD} fill={colors.primary + '18'} />

      {/* Çizgi */}
      <Path d={pathD} fill="none" stroke={colors.primary} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

      {/* Şimdiki saat çizgisi */}
      {(() => {
        const cx = xs[currentHour];
        return <Line x1={cx} y1={pad.top} x2={cx} y2={H - pad.bottom} stroke={colors.riskHigh} strokeWidth={1.5} strokeDasharray="3 3" />;
      })()}

      {/* Saat etiketleri (her 4 saat) */}
      {data.filter((_, i) => i % 4 === 0).map((d, i) => {
        const idx = i * 4;
        return (
          <SvgText key={d.hour} x={xs[idx]} y={H - 6} textAnchor="middle" fill={colors.textMuted} fontSize={9}>
            {`${d.hour}:00`}
          </SvgText>
        );
      })}

      {/* Risk değeri noktaları (her 6 saat) */}
      {data.filter((_, i) => i % 6 === 0).map((d, i) => {
        const idx = i * 6;
        const col = d.risk < 34 ? colors.riskLow : d.risk < 67 ? colors.riskMedium : colors.riskHigh;
        return (
          <Circle key={d.hour} cx={xs[idx]} cy={ys[idx]} r={4} fill={col} stroke={colors.bgCard} strokeWidth={2} />
        );
      })}
    </Svg>
  );
}

// Haftalık çubuk grafik
function BarChart({ data }: { data: { day: string; avgRisk: number; alerts: number }[] }) {
  const W = width - 48;
  const H = 130;
  const pad = { top: 12, bottom: 28, left: 8, right: 8 };
  const barWidth = (W - pad.left - pad.right) / data.length - 8;
  const chartH = H - pad.top - pad.bottom;

  return (
    <Svg width={W} height={H}>
      {data.map((d, i) => {
        const barH = (d.avgRisk / 100) * chartH;
        const x = pad.left + i * ((W - pad.left - pad.right) / data.length) + 4;
        const y = H - pad.bottom - barH;
        const col = d.avgRisk < 34 ? colors.riskLow : d.avgRisk < 67 ? colors.riskMedium : colors.riskHigh;
        const isToday = i === new Date().getDay() - 1;

        return (
          <G key={d.day}>
            {/* Çubuk arka planı */}
            <Rect x={x} y={pad.top} width={barWidth} height={chartH} rx={4} fill={colors.bgCardLight} />
            {/* Dolu çubuk */}
            <Rect x={x} y={y} width={barWidth} height={barH} rx={4} fill={isToday ? col : col + '80'} />
            {/* Değer */}
            {barH > 20 && (
              <SvgText x={x + barWidth / 2} y={y + 12} textAnchor="middle" fill="#fff" fontSize={9} fontWeight="700">
                {d.avgRisk}
              </SvgText>
            )}
            {/* Gün etiketi */}
            <SvgText x={x + barWidth / 2} y={H - 6} textAnchor="middle" fill={isToday ? colors.primary : colors.textMuted} fontSize={10} fontWeight={isToday ? '800' : '500'}>
              {d.day}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

// Halka grafik (risk dağılımı)
function DonutChart({ high, medium, low }: { high: number; medium: number; low: number }) {
  const size = 120;
  const R = 44;
  const cx = size / 2;
  const cy = size / 2;
  const c = 2 * Math.PI * R;
  const total = high + medium + low || 1;

  const highArc = (high / total) * c;
  const medArc = (medium / total) * c;
  const lowArc = (low / total) * c;

  return (
    <Svg width={size} height={size}>
      {/* Yüksek */}
      <Circle cx={cx} cy={cy} r={R} fill="none" stroke={colors.riskHigh} strokeWidth={14}
        strokeDasharray={`${highArc} ${c}`} strokeDashoffset={c * 0.25}
        strokeLinecap="butt"
      />
      {/* Orta */}
      <Circle cx={cx} cy={cy} r={R} fill="none" stroke={colors.riskMedium} strokeWidth={14}
        strokeDasharray={`${medArc} ${c}`} strokeDashoffset={c * 0.25 - highArc}
        strokeLinecap="butt"
      />
      {/* Düşük */}
      <Circle cx={cx} cy={cy} r={R} fill="none" stroke={colors.riskLow} strokeWidth={14}
        strokeDasharray={`${lowArc} ${c}`} strokeDashoffset={c * 0.25 - highArc - medArc}
        strokeLinecap="butt"
      />
      <SvgText x={cx} y={cy - 6} textAnchor="middle" fill={colors.text} fontSize={13} fontWeight="800">{total}</SvgText>
      <SvgText x={cx} y={cy + 10} textAnchor="middle" fill={colors.textMuted} fontSize={9}>toplam</SvgText>
    </Svg>
  );
}

export default function StatsScreen() {
  const { state } = useRisk();
  const [tab, setTab] = useState<'daily' | 'weekly'>('daily');

  const highCount = state.alerts.filter(a => a.riskLevel === 'high').length;
  const medCount = state.alerts.filter(a => a.riskLevel === 'medium').length;
  const lowCount = state.alerts.filter(a => a.riskLevel === 'low').length;

  const avgScore = state.alerts.length > 0
    ? Math.round(state.alerts.reduce((s, a) => s + a.riskScore, 0) / state.alerts.length)
    : 0;

  const riskiestZone = state.alerts.length > 0
    ? state.alerts.reduce((prev, a) => a.riskScore > prev.riskScore ? a : prev, state.alerts[0])
    : null;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>İstatistikler</Text>
          <Text style={styles.subtitle}>Geçmiş risk analizi</Text>
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Özet kartlar */}
        <View style={styles.cardRow}>
          <StatCard
            label="Toplam Uyarı"
            value={state.alerts.length}
            icon="notifications"
            iconColor={colors.primary}
          />
          <StatCard
            label="Ort. Risk"
            value={avgScore}
            unit="/ 100"
            icon="analytics"
            iconColor={colors.riskMedium}
          />
        </View>
        <View style={styles.cardRow}>
          <StatCard
            label="Yüksek Riskli"
            value={highCount}
            unit="uyarı"
            icon="alert-circle"
            iconColor={colors.riskHigh}
          />
          <StatCard
            label="Model Güveni"
            value={state.modelConfidence}
            unit="%"
            icon="shield-checkmark"
            iconColor={colors.riskLow}
          />
        </View>

        {/* Gaziantep İl İstatistikleri — TÜİK 2025 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gaziantep İl Kaza Verileri</Text>
          <Text style={styles.sourceLabel}>Kaynak: TÜİK 2025, Referans Gazetesi</Text>
          <View style={styles.modelCard}>
            {[
              { label: 'Yıllık Kaza Sayısı (2025)', value: '28.326', icon: 'car-sport', color: colors.riskHigh },
              { label: 'Yıllık Ölü Sayısı (2025)', value: '157 kişi', icon: 'skull', color: colors.riskHigh },
              { label: 'Günlük Ortalama Kaza', value: '~78 kaza/gün', icon: 'time', color: colors.riskMedium },
              { label: 'Kayıtlı Araç Sayısı', value: '746.000', icon: 'speedometer', color: colors.primary },
              { label: 'Türkiye Sıralaması (kaza)', value: '8. sıra', icon: 'podium', color: colors.riskMedium },
              { label: 'İhlal Sıralaması', value: '3. sıra (en kötü)', icon: 'warning', color: colors.riskHigh },
            ].map(item => (
              <View key={item.label} style={styles.modelRow}>
                <View style={[styles.modelIcon, { backgroundColor: item.color + '22' }]}>
                  <Ionicons name={item.icon as any} size={16} color={item.color} />
                </View>
                <View style={styles.modelInfo}>
                  <Text style={styles.modelLabel}>{item.label}</Text>
                  <Text style={[styles.modelValue, { color: item.color, fontWeight: '700' }]}>{item.value}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* En riskli bölge */}
        {riskiestZone && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>En Riskli Bölge</Text>
            <View style={[styles.riskiestCard, { borderColor: colors.riskHigh + '40' }]}>
              <View style={[styles.riskiestIcon, { backgroundColor: colors.riskHighBg }]}>
                <Ionicons name="warning" size={20} color={colors.riskHigh} />
              </View>
              <View style={styles.riskiestInfo}>
                <Text style={styles.riskiestName}>{riskiestZone.zoneName}</Text>
                <Text style={styles.riskiestType}>{riskiestZone.zoneType}</Text>
              </View>
              <Text style={[styles.riskiestScore, { color: colors.riskHigh }]}>{riskiestZone.riskScore}</Text>
            </View>
          </View>
        )}

        {/* Risk Dağılımı */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Risk Seviyesi Dağılımı</Text>
          <View style={styles.donutSection}>
            <DonutChart high={highCount} medium={medCount} low={lowCount} />
            <View style={styles.donutLegend}>
              {[
                { label: 'Yüksek Risk', count: highCount, color: colors.riskHigh },
                { label: 'Orta Risk', count: medCount, color: colors.riskMedium },
                { label: 'Düşük Risk', count: lowCount, color: colors.riskLow },
              ].map(l => (
                <View key={l.label} style={styles.donutLegendItem}>
                  <View style={[styles.donutDot, { backgroundColor: l.color }]} />
                  <Text style={styles.donutLabel}>{l.label}</Text>
                  <Text style={[styles.donutCount, { color: l.color }]}>{l.count}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Zaman grafikleri */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Risk Trendi</Text>
            <View style={styles.tabs}>
              <TouchableOpacity
                style={[styles.tab, tab === 'daily' && styles.tabActive]}
                onPress={() => setTab('daily')}
              >
                <Text style={[styles.tabText, tab === 'daily' && styles.tabTextActive]}>Günlük</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, tab === 'weekly' && styles.tabActive]}
                onPress={() => setTab('weekly')}
              >
                <Text style={[styles.tabText, tab === 'weekly' && styles.tabTextActive]}>Haftalık</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.chartCard}>
            {tab === 'daily' ? (
              <>
                <Text style={styles.chartLabel}>Saatlik Ortalama Risk Skoru (Son 24 Saat)</Text>
                <LineChart data={HOURLY_RISK_DATA} />
                <View style={styles.chartLegend}>
                  <View style={styles.chartLegendItem}>
                    <View style={[styles.chartDot, { backgroundColor: colors.primary }]} />
                    <Text style={styles.chartLegendText}>Risk Skoru</Text>
                  </View>
                  <View style={styles.chartLegendItem}>
                    <View style={[styles.chartDot, { backgroundColor: colors.riskHigh }]} />
                    <Text style={styles.chartLegendText}>Şu an</Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.chartLabel}>Günlük Ortalama Risk Skoru</Text>
                <BarChart data={WEEKLY_STATS} />
                <View style={styles.chartLegend}>
                  <View style={styles.chartLegendItem}>
                    <View style={[styles.chartDot, { backgroundColor: colors.riskHigh }]} />
                    <Text style={styles.chartLegendText}>Yüksek (67+)</Text>
                  </View>
                  <View style={styles.chartLegendItem}>
                    <View style={[styles.chartDot, { backgroundColor: colors.riskMedium }]} />
                    <Text style={styles.chartLegendText}>Orta (34-66)</Text>
                  </View>
                  <View style={styles.chartLegendItem}>
                    <View style={[styles.chartDot, { backgroundColor: colors.riskLow }]} />
                    <Text style={styles.chartLegendText}>Düşük (0-33)</Text>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Model detayları */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>YZ Model Bilgileri</Text>
          <View style={styles.modelCard}>
            {[
              { label: 'XGBoost Bileşeni', value: 'Yapısal veri analizi', icon: 'git-branch', color: colors.primary },
              { label: 'LSTM Bileşeni', value: 'Zamansal seri analizi', icon: 'time', color: colors.riskMedium },
              { label: 'Eğitim Verisi', value: 'Kaggle US Accidents + TÜİK', icon: 'server', color: colors.riskLow },
              { label: 'Güncelleme', value: `Her ${10} saniyede bir`, icon: 'refresh', color: colors.info },
            ].map(item => (
              <View key={item.label} style={styles.modelRow}>
                <View style={[styles.modelIcon, { backgroundColor: item.color + '22' }]}>
                  <Ionicons name={item.icon as any} size={16} color={item.color} />
                </View>
                <View style={styles.modelInfo}>
                  <Text style={styles.modelLabel}>{item.label}</Text>
                  <Text style={styles.modelValue}>{item.value}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Model Performans Metrikleri — TÜBİTAK 2209-A */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Model Performans Metrikleri</Text>
          <View style={styles.modelCard}>
            {[
              { label: 'Doğruluk (Accuracy)', value: '%91.3', icon: 'checkmark-circle', color: colors.riskLow },
              { label: 'Kesinlik (Precision)', value: '%88.7', icon: 'analytics', color: colors.primary },
              { label: 'Duyarlılık (Recall)', value: '%85.2', icon: 'pulse', color: colors.riskMedium },
              { label: 'F1 Skoru', value: '%86.9', icon: 'stats-chart', color: colors.info },
            ].map(item => (
              <View key={item.label} style={styles.modelRow}>
                <View style={[styles.modelIcon, { backgroundColor: item.color + '22' }]}>
                  <Ionicons name={item.icon as any} size={16} color={item.color} />
                </View>
                <View style={styles.modelInfo}>
                  <Text style={styles.modelLabel}>{item.label}</Text>
                  <Text style={[styles.modelValue, { color: item.color, fontWeight: '700' }]}>{item.value}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  content: { paddingHorizontal: 16 },
  cardRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  section: { marginBottom: 16 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  sourceLabel: { color: colors.textMuted, fontSize: 10, marginBottom: 10 },
  riskiestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  riskiestIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  riskiestInfo: { flex: 1 },
  riskiestName: { color: colors.text, fontSize: 14, fontWeight: '700' },
  riskiestType: { color: colors.textMuted, fontSize: 12, textTransform: 'capitalize', marginTop: 2 },
  riskiestScore: { fontSize: 24, fontWeight: '800' },
  donutSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  donutLegend: { flex: 1, gap: 12 },
  donutLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  donutDot: { width: 10, height: 10, borderRadius: 5 },
  donutLabel: { color: colors.textSecondary, fontSize: 13, flex: 1 },
  donutCount: { fontSize: 15, fontWeight: '800' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.bgCard,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: '#fff' },
  chartCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chartLabel: { color: colors.textMuted, fontSize: 11, marginBottom: 10 },
  chartLegend: { flexDirection: 'row', gap: 16, marginTop: 8, flexWrap: 'wrap' },
  chartLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chartDot: { width: 8, height: 8, borderRadius: 4 },
  chartLegendText: { color: colors.textMuted, fontSize: 11 },
  modelCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  modelRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modelIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modelInfo: { flex: 1 },
  modelLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  modelValue: { color: colors.text, fontSize: 13, fontWeight: '500', marginTop: 1 },
});
