import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  TextInput,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
import { useRisk } from "../context/RiskContext";

function SettingRow({
  icon,
  label,
  subtitle,
  children,
  iconColor = colors.primary,
}: {
  icon: string;
  label: string;
  subtitle?: string;
  children?: React.ReactNode;
  iconColor?: string;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: iconColor + "22" }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={styles.settingLabel}>{label}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {children}
    </View>
  );
}

function SectionHeader({ label }: { label: string }) {
  return <Text style={styles.sectionHeader}>{label}</Text>;
}

export default function SettingsScreen() {
  const { settings, updateSettings, state, clearAlerts } = useRisk();
  const [threshold, setThreshold] = useState(String(settings.alertThreshold));

  const experiences: {
    key: typeof settings.driverExperience;
    label: string;
  }[] = [
    { key: "beginner", label: "Yeni Başlayan" },
    { key: "intermediate", label: "Orta Düzey" },
    { key: "expert", label: "Deneyimli" },
  ];

  const mapTypes: { key: typeof settings.mapType; label: string }[] = [
    { key: "standard", label: "Standart" },
    { key: "satellite", label: "Uydu" },
    { key: "hybrid", label: "Hibrit" },
  ];

  const handleThresholdChange = (v: string) => {
    setThreshold(v);
    const n = parseInt(v);
    if (!isNaN(n) && n >= 1 && n <= 100) {
      updateSettings({ alertThreshold: n });
    }
  };

  const handleClearAlerts = () => {
    Alert.alert(
      "Geçmişi Temizle",
      "Tüm uyarı geçmişi silinecek. Onaylıyor musunuz?",
      [
        { text: "İptal", style: "cancel" },
        { text: "Temizle", style: "destructive", onPress: clearAlerts },
      ],
    );
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={["top"]}>
        <View style={styles.header}>
          <Text style={styles.title}>Ayarlar</Text>
          <Text style={styles.subtitle}>Uygulama tercihleri</Text>
        </View>
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Profil Kartı */}
        <View style={styles.profileCard}>
          <View style={styles.profileAvatar}>
            <Ionicons name="person" size={28} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>Sürücü Profili</Text>
            <Text style={styles.profileSub}>
              {experiences.find((e) => e.key === settings.driverExperience)
                ?.label ?? "Orta Düzey"}{" "}
              Sürücü
            </Text>
          </View>
          <View
            style={[
              styles.trackingStatus,
              {
                backgroundColor: state.isTracking
                  ? colors.riskLowBg
                  : colors.bgCardLight,
              },
            ]}
          >
            <View
              style={[
                styles.trackingDot,
                {
                  backgroundColor: state.isTracking
                    ? colors.riskLow
                    : colors.textMuted,
                },
              ]}
            />
            <Text
              style={[
                styles.trackingText,
                { color: state.isTracking ? colors.riskLow : colors.textMuted },
              ]}
            >
              {state.isTracking ? "Aktif" : "Pasif"}
            </Text>
          </View>
        </View>

        {/* Uyarı Ayarları */}
        <SectionHeader label="UYARI AYARLARI" />
        <View style={styles.card}>
          <SettingRow
            icon="alert-circle"
            label="Uyarı Eşiği"
            subtitle={`Şu an: ${settings.alertThreshold}/100`}
            iconColor={colors.riskMedium}
          >
            <View style={styles.thresholdInput}>
              <TouchableOpacity
                onPress={() =>
                  handleThresholdChange(
                    String(Math.max(1, settings.alertThreshold - 5)),
                  )
                }
                style={styles.thresholdBtn}
              >
                <Ionicons
                  name="remove"
                  size={16}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
              <Text style={styles.thresholdVal}>{settings.alertThreshold}</Text>
              <TouchableOpacity
                onPress={() =>
                  handleThresholdChange(
                    String(Math.min(100, settings.alertThreshold + 5)),
                  )
                }
                style={styles.thresholdBtn}
              >
                <Ionicons name="add" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </SettingRow>

          <View style={styles.divider} />
          <SettingRow
            icon="volume-high"
            label="Sesli Uyarılar"
            subtitle="Yüksek risk bölgelerinde ses çal"
            iconColor={colors.primary}
          >
            <Switch
              value={settings.soundEnabled}
              onValueChange={(v) => updateSettings({ soundEnabled: v })}
              trackColor={{
                false: colors.bgCardLight,
                true: colors.primaryDark,
              }}
              thumbColor={
                settings.soundEnabled ? colors.primary : colors.textMuted
              }
            />
          </SettingRow>

          <View style={styles.divider} />
          <SettingRow
            icon="phone-portrait"
            label="Titreşim"
            subtitle="Uyarı titreşimi"
            iconColor={colors.riskMedium}
          >
            <Switch
              value={settings.vibrationEnabled}
              onValueChange={(v) => updateSettings({ vibrationEnabled: v })}
              trackColor={{
                false: colors.bgCardLight,
                true: colors.riskMediumBg,
              }}
              thumbColor={
                settings.vibrationEnabled ? colors.riskMedium : colors.textMuted
              }
            />
          </SettingRow>

          <View style={styles.divider} />
          <SettingRow
            icon="eye"
            label="Görsel Uyarılar"
            subtitle="Ekranda uyarı göster"
            iconColor={colors.info}
          >
            <Switch
              value={settings.visualAlerts}
              onValueChange={(v) => updateSettings({ visualAlerts: v })}
              trackColor={{
                false: colors.bgCardLight,
                true: colors.info + "40",
              }}
              thumbColor={
                settings.visualAlerts ? colors.info : colors.textMuted
              }
            />
          </SettingRow>
        </View>

        {/* Sürücü Profili */}
        <SectionHeader label="SÜRÜCÜ PROFİLİ" />
        <View style={styles.card}>
          {experiences.map((exp, i) => (
            <React.Fragment key={exp.key}>
              {i > 0 && <View style={styles.divider} />}
              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => updateSettings({ driverExperience: exp.key })}
              >
                <View
                  style={[
                    styles.optionDot,
                    settings.driverExperience === exp.key && {
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.optionLabel,
                    settings.driverExperience === exp.key && {
                      color: colors.primary,
                    },
                  ]}
                >
                  {exp.label}
                </Text>
                {settings.driverExperience === exp.key && (
                  <Ionicons name="checkmark" size={16} color={colors.primary} />
                )}
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* Harita Ayarları */}
        <SectionHeader label="HARİTA AYARLARI" />
        <View style={styles.card}>
          <SettingRow icon="map" label="Harita Tipi" iconColor={colors.info} />
          <View style={styles.mapTypeRow}>
            {mapTypes.map((mt) => (
              <TouchableOpacity
                key={mt.key}
                style={[
                  styles.mapTypeBtn,
                  settings.mapType === mt.key && {
                    backgroundColor: colors.primaryGlow,
                    borderColor: colors.primary + "60",
                  },
                ]}
                onPress={() => updateSettings({ mapType: mt.key })}
              >
                <Text
                  style={[
                    styles.mapTypeBtnText,
                    settings.mapType === mt.key && { color: colors.primary },
                  ]}
                >
                  {mt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.divider} />
          <SettingRow
            icon="layers"
            label="Tüm Bölgeleri Göster"
            subtitle="Haritada tüm risk bölgelerini görüntüle"
            iconColor={colors.riskLow}
          >
            <Switch
              value={settings.showAllZones}
              onValueChange={(v) => updateSettings({ showAllZones: v })}
              trackColor={{ false: colors.bgCardLight, true: colors.riskLowBg }}
              thumbColor={
                settings.showAllZones ? colors.riskLow : colors.textMuted
              }
            />
          </SettingRow>
        </View>

        {/* Güncelleme Hızı */}
        <SectionHeader label="PERFORMANS" />
        <View style={styles.card}>
          <SettingRow
            icon="refresh"
            label="Güncelleme Aralığı"
            subtitle={`Her ${settings.updateInterval} saniyede bir`}
            iconColor={colors.info}
          >
            <View style={styles.thresholdInput}>
              <TouchableOpacity
                onPress={() =>
                  updateSettings({
                    updateInterval: Math.max(5, settings.updateInterval - 5),
                  })
                }
                style={styles.thresholdBtn}
              >
                <Ionicons
                  name="remove"
                  size={16}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
              <Text style={styles.thresholdVal}>
                {settings.updateInterval}s
              </Text>
              <TouchableOpacity
                onPress={() =>
                  updateSettings({
                    updateInterval: Math.min(60, settings.updateInterval + 5),
                  })
                }
                style={styles.thresholdBtn}
              >
                <Ionicons name="add" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </SettingRow>
        </View>

        {/* Veri Yönetimi */}
        <SectionHeader label="VERİ YÖNETİMİ" />
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.dangerRow}
            onPress={handleClearAlerts}
          >
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: colors.riskHighBg },
              ]}
            >
              <Ionicons name="trash" size={18} color={colors.riskHigh} />
            </View>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: colors.riskHigh }]}>
                Geçmişi Temizle
              </Text>
              <Text style={styles.settingSubtitle}>
                {state.alerts.length} uyarı kaydı
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.riskHigh}
            />
          </TouchableOpacity>
        </View>

        {/* Hakkında */}
        <SectionHeader label="HAKKINDA" />
        <View style={styles.card}>
          {[
            { label: "Proje Adı", value: "TrafficGuard" },
            { label: "Sürüm", value: "1.0.0 (Demo)" },
            { label: "Desteklenen Program", value: "TÜBİTAK 2209-A" },
            { label: "Yürütücü", value: "Hasan Söylemez" },
            { label: "Danışman", value: "Dr. Öğr. Üyesi Y. KALINKARA" },
            { label: "Üniversite", value: "GİBTÜ Bilgisayar Müh." },
          ].map((item, i, arr) => (
            <React.Fragment key={item.label}>
              <View style={styles.aboutRow}>
                <Text style={styles.aboutLabel}>{item.label}</Text>
                <Text style={styles.aboutValue}>{item.value}</Text>
              </View>
              {i < arr.length - 1 && <View style={styles.divider} />}
            </React.Fragment>
          ))}
        </View>

        <View style={{ height: 30 }} />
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
  title: { color: colors.text, fontSize: 22, fontWeight: "800" },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  content: { paddingHorizontal: 16 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileAvatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primaryGlow,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: { flex: 1 },
  profileName: { color: colors.text, fontSize: 15, fontWeight: "700" },
  profileSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  trackingStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  trackingDot: { width: 7, height: 7, borderRadius: 3.5 },
  trackingText: { fontSize: 12, fontWeight: "700" },
  sectionHeader: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingInfo: { flex: 1 },
  settingLabel: { color: colors.text, fontSize: 14, fontWeight: "600" },
  settingSubtitle: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: 12 },
  thresholdInput: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bgCardLight,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  thresholdBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  thresholdVal: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    minWidth: 32,
    textAlign: "center",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  optionDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.textMuted,
  },
  optionLabel: { color: colors.textSecondary, fontSize: 14, flex: 1 },
  mapTypeRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 12,
    marginTop: 4,
  },
  mapTypeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.bgCardLight,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  mapTypeBtnText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
  },
  aboutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
  },
  aboutLabel: { color: colors.textMuted, fontSize: 13 },
  aboutValue: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    maxWidth: "55%",
    textAlign: "right",
  },
});
