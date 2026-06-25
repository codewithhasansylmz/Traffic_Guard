import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, getRiskColor } from '../theme/colors';
import { useRisk } from '../context/RiskContext';
import AlertItem from '../components/AlertItem';
import { AlertRecord } from '../types';

type FilterType = 'all' | 'high' | 'medium' | 'low' | 'unread';

export default function AlertsScreen() {
  const { state, acknowledgeAlert, clearAlerts } = useRisk();
  const [filter, setFilter] = useState<FilterType>('all');

  const filtered = state.alerts.filter(a => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !a.acknowledged;
    return a.riskLevel === filter;
  });

  const highCount = state.alerts.filter(a => a.riskLevel === 'high').length;
  const mediumCount = state.alerts.filter(a => a.riskLevel === 'medium').length;
  const lowCount = state.alerts.filter(a => a.riskLevel === 'low').length;
  const unreadCount = state.alerts.filter(a => !a.acknowledged).length;

  const filters: { key: FilterType; label: string; count: number; color?: string }[] = [
    { key: 'all', label: 'Tümü', count: state.alerts.length },
    { key: 'unread', label: 'Okunmadı', count: unreadCount, color: colors.riskHigh },
    { key: 'high', label: 'Yüksek', count: highCount, color: colors.riskHigh },
    { key: 'medium', label: 'Orta', count: mediumCount, color: colors.riskMedium },
    { key: 'low', label: 'Düşük', count: lowCount, color: colors.riskLow },
  ];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <LinearGradient colors={[colors.bg, 'transparent']} style={styles.headerGrad}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Uyarı Geçmişi</Text>
              <Text style={styles.subtitle}>{state.alerts.length} toplam kayıt</Text>
            </View>
            {state.alerts.length > 0 && (
              <TouchableOpacity style={styles.clearBtn} onPress={clearAlerts}>
                <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                <Text style={styles.clearText}>Temizle</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Özet kartlar */}
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { backgroundColor: colors.riskHighBg, borderColor: colors.riskHigh + '40' }]}>
              <Text style={[styles.summaryValue, { color: colors.riskHigh }]}>{highCount}</Text>
              <Text style={[styles.summaryLabel, { color: colors.riskHigh + 'AA' }]}>Yüksek</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.riskMediumBg, borderColor: colors.riskMedium + '40' }]}>
              <Text style={[styles.summaryValue, { color: colors.riskMedium }]}>{mediumCount}</Text>
              <Text style={[styles.summaryLabel, { color: colors.riskMedium + 'AA' }]}>Orta</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.riskLowBg, borderColor: colors.riskLow + '40' }]}>
              <Text style={[styles.summaryValue, { color: colors.riskLow }]}>{lowCount}</Text>
              <Text style={[styles.summaryLabel, { color: colors.riskLow + 'AA' }]}>Düşük</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.bgCardLight, borderColor: colors.border }]}>
              <Text style={[styles.summaryValue, { color: colors.textSecondary }]}>{unreadCount}</Text>
              <Text style={styles.summaryLabel}>Okunmadı</Text>
            </View>
          </View>

          {/* Filtre satırı */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContent}>
            {filters.map(f => (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterBtn, filter === f.key && { backgroundColor: colors.primaryGlow, borderColor: colors.primary + '50' }]}
                onPress={() => setFilter(f.key)}
              >
                {f.color && <View style={[styles.filterDot, { backgroundColor: f.color }]} />}
                <Text style={[styles.filterLabel, filter === f.key && { color: colors.primary }]}>{f.label}</Text>
                <View style={[styles.filterCount, filter === f.key && { backgroundColor: colors.primary }]}>
                  <Text style={[styles.filterCountText, filter === f.key && { color: '#fff' }]}>{f.count}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="shield-checkmark" size={56} color={colors.riskLow + '60'} />
          <Text style={styles.emptyTitle}>Uyarı Yok</Text>
          <Text style={styles.emptySubtitle}>
            {filter === 'all'
              ? 'Henüz bir risk uyarısı oluşmadı.'
              : `Bu kategoride uyarı bulunmuyor.`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={a => a.id}
          renderItem={({ item }) => (
            <AlertItem alert={item} onAcknowledge={acknowledgeAlert} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.listHeader}>{filtered.length} uyarı listeleniyor</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safeTop: { backgroundColor: colors.bg },
  headerGrad: { paddingBottom: 8 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 8,
    marginBottom: 12,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.bgCardLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 12,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  summaryValue: { fontSize: 20, fontWeight: '800' },
  summaryLabel: { fontSize: 10, fontWeight: '600', color: colors.textMuted, marginTop: 1 },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 8,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterDot: { width: 7, height: 7, borderRadius: 3.5 },
  filterLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  filterCount: {
    backgroundColor: colors.bgCardLight,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  filterCountText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  listHeader: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 12,
    marginTop: 4,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 40,
  },
  emptyTitle: { color: colors.textSecondary, fontSize: 18, fontWeight: '700' },
  emptySubtitle: { color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
