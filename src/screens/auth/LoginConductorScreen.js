import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme';

export default function LoginConductorScreen({ navigation }) {
  const { loginConductor } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Error', 'Ingresa tu correo y contraseña.');
      return;
    }
    setLoading(true);
    try {
      await loginConductor(email.trim(), password);
    } catch (e) {
      Alert.alert('Error', e.message || 'Credenciales incorrectas.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.icon}>🚗</Text>
          <Text style={styles.title}>Portal Conductor</Text>
          <Text style={styles.sub}>Ingresa con tu cuenta de conductor</Text>
        </View>

        <Text style={styles.label}>Correo electrónico</Text>
        <TextInput style={styles.input} placeholder="conductor@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.label}>Contraseña</Text>
        <TextInput style={styles.input} placeholder="••••••••" value={password} onChangeText={setPassword} secureTextEntry />

        <TouchableOpacity style={[styles.btn, loading && styles.btnDis]} onPress={handleLogin} disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Ingresando...' : 'Entrar como Conductor'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.link}>
          <Text style={styles.linkText}>← Volver al login de usuario</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c1509' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 30 },
  icon: { fontSize: 48 },
  title: { fontSize: 28, fontWeight: '800', color: '#4ade80', marginTop: 10 },
  sub: { fontSize: 14, color: 'rgba(255,255,255,0.5)', marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.7)', marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 14, fontSize: 15, color: '#fff' },
  btn: { backgroundColor: '#4ade80', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24 },
  btnDis: { opacity: 0.6 },
  btnText: { color: '#0c1509', fontWeight: '700', fontSize: 16 },
  link: { alignItems: 'center', marginTop: 18 },
  linkText: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },
});
