import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AlertRecord } from '../types';
import { colors, getRiskColor, getRiskBgColor } from '../theme/colors';

interface Props {
  alert: AlertRecord;
  onAcknowledge?: (id: string) => void;
}

function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  if (mins < 1) return 'Az önce';
  if (mins < 60) return `${mins} dk önce`;
  if (hours < 24) return `${hours} sa önce`;
  return date.toLocaleDateString('tr-TR');
}

const ZONE_TYPE_ICONS: Record<string, string> = {
  kavşak: 'git-merge',
  köprü: 'link',
  otoyol: 'speedometer',
  'şehir merkezi': 'business',
  sanayi: 'construct',
  okul: 'school',
  'eğimli yol': 'trending-up',
};

export default function AlertItem({ alert, onAcknowledge }: Props) {
  const riskColor = getRiskColor(alert.riskLevel);
  const riskBg = getRiskBgColor(alert.riskLevel);
  const iconName = ZONE_TYPE_ICONS[alert.zoneType] ?? 'warning';
  const levelLabel = alert.riskLevel === 'high' ? 'YÜKSEK' : alert.riskLevel === 'medium' ? 'ORTA' : 'DÜŞÜK';

  return (
    <View style={[styles.container, !alert.acknowledged && styles.unread]}>
      {/* Sol şerit */}
      <View style={[styles.stripe, { backgroundColor: riskColor }]} />

      {/* İkon */}
      <View style={[styles.iconBox, { backgroundColor: riskBg }]}>
        <Ionicons name={iconName as any} size={20} color={riskColor} />
      </View>

      {/* İçerik */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.zoneName} numberOfLines={1}>{alert.zoneName}</Text>
          <View style={[styles.badge, { backgroundColor: riskBg }]}>
            <Text style={[styles.badgeText, { color: riskColor }]}>{levelLabel}</Text>
          </View>
        </View>

        <View style={styles.midRow}>
          <Text style={styles.score}>
            <Text style={[styles.scoreValue, { color: riskColor }]}>{alert.riskScore}</Text>
            <Text style={styles.scoreLabel}> / 100</Text>
          </Text>
          <Text style={styles.time}>{formatRelativeTime(alert.timestamp)}</Text>
        </View>

        {alert.reasons.length > 0 && (
          <View style={styles.reasons}>
            {alert.reasons.slice(0, 2).map((r, i) => (
              <View key={i} style={styles.reasonChip}>
                <Ionicons name="alert-circle" size={10} color={colors.textMuted} />
                <Text style={styles.reasonText}>{r}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Onayla butonu */}
      {!alert.acknowledged && onAcknowledge && (
        <TouchableOpacity style={styles.ackBtn} onPress={() => onAcknowledge(alert.id)}>
          <Ionicons name="checkmark" size={16} color={colors.primary} />
        </TouchableOpacity>
      )}

      {alert.acknowledged && (
        <Ionicons name="checkmark-done" size={16} color={colors.textMuted} style={styles.ackIcon} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  unread: {
    borderColor: colors.riskHigh + '60',
    backgroundColor: colors.riskHighBg,
  },
  stripe: {
    width: 3,
    alignSelf: 'stretch',
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 12,
    marginRight: 8,
  },
  content: {
    flex: 1,
    paddingVertical: 10,
    paddingRight: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  zoneName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  midRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  score: {
    fontSize: 13,
  },
  scoreValue: {
    fontWeight: '800',
    fontSize: 15,
  },
  scoreLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
  time: {
    color: colors.textMuted,
    fontSize: 11,
  },
  reasons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  reasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.bgCardLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  reasonText: {
    color: colors.textMuted,
    fontSize: 10,
  },
  ackBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primaryGlow,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 12,
  },
  ackIcon: {
    margin: 14,
  },
});
