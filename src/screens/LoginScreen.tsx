import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const { login, forgotPassword, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    const ok = await login(username.trim(), password);
    setLoading(false);
    if (!ok) {
      Alert.alert('Giriş Hatası', 'Kullanıcı adı veya şifre hatalı. Demo kullanıcı: demo / demo123');
    }
  };

  const handleRegister = async () => {
    setLoading(true);
    const ok = await register(username.trim(), password);
    setLoading(false);
    if (ok) {
      Alert.alert('Kayıt Başarılı', 'Hesap oluşturuldu ve giriş yapıldı.');
    } else {
      Alert.alert('Kayıt Hatası', 'Kullanıcı zaten mevcut veya alanlar boş.');
    }
  };

  const handleForgot = async () => {
    const id = username.trim();
    if (!id) {
      Alert.alert('Şifremi Unuttum', 'Önce kullanıcı adınızı veya e-postanızı girin.');
      return;
    }
    setLoading(true);
    await forgotPassword(id);
    setLoading(false);
    Alert.alert('Şifre Sıfırlama', `Sıfırlama talimatları (${id}) için gönderildi (demo).`);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <LinearGradient colors={[colors.bgCard, colors.bg]} style={styles.container}>
        <View style={styles.brand}>
          <Ionicons name="shield" size={48} color={colors.primary} />
          <Text style={styles.title}>TrafficGuard</Text>
          <Text style={styles.subtitle}>{mode === 'login' ? 'Giriş yapın veya demo ile devam edin' : 'Yeni hesap oluştur'}</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Kullanıcı Adı</Text>
          <TextInput style={styles.input} value={username} onChangeText={setUsername} placeholder="kullanıcı adınız" placeholderTextColor={colors.textMuted} autoCapitalize="none" />

          <Text style={[styles.label, { marginTop: 12 }]}>Şifre</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="şifreniz" placeholderTextColor={colors.textMuted} secureTextEntry />

          <TouchableOpacity style={styles.loginBtn} onPress={mode === 'login' ? handleLogin : handleRegister} disabled={loading}>
            <Text style={styles.loginText}>{loading ? (mode === 'login' ? 'Giriş yapılıyor...' : 'Kayıt yapılıyor...') : (mode === 'login' ? 'Giriş Yap' : 'Kaydol')}</Text>
          </TouchableOpacity>

          <View style={styles.row}> 
            {mode === 'login' ? (
              <TouchableOpacity onPress={handleForgot}>
                <Text style={styles.link}>Şifremi unuttum</Text>
              </TouchableOpacity>
            ) : (
              <View />
            )}
            <TouchableOpacity onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); }}>
              <Text style={styles.link}>{mode === 'login' ? 'Hesap oluştur' : 'Geri dön'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 20 }} />
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  brand: { alignItems: 'center', marginBottom: 24 },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 8 },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
  form: { backgroundColor: colors.bgCard, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.textMuted, fontSize: 12, marginBottom: 6 },
  input: { backgroundColor: colors.bgCardLight, color: colors.text, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  loginBtn: { marginTop: 16, backgroundColor: colors.primary, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  loginText: { color: '#fff', fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  link: { color: colors.primaryLight, fontWeight: '700', fontSize: 12 },
});
