import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!nombre || !email || !telefono || !password) {
      Alert.alert('Error', 'Completa todos los campos.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Error', 'La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setLoading(true);
    try {
      await register(nombre.trim(), email.trim(), telefono.trim(), password);
    } catch (e) {
      const msg = e.errors
        ? Object.values(e.errors).flat().join('\n')
        : e.message || 'Error al registrar.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Crear cuenta</Text>
        <Text style={styles.sub}>Únete a goRanch</Text>

        <Text style={styles.label}>Nombre completo</Text>
        <TextInput style={styles.input} placeholder="Juan Pérez" value={nombre} onChangeText={setNombre} />

        <Text style={styles.label}>Correo electrónico</Text>
        <TextInput style={styles.input} placeholder="tu@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.label}>Teléfono</Text>
        <TextInput style={styles.input} placeholder="4421234567" value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" />

        <Text style={styles.label}>Contraseña</Text>
        <TextInput style={styles.input} placeholder="Mínimo 8 caracteres" value={password} onChangeText={setPassword} secureTextEntry />

        <TouchableOpacity style={[styles.btn, loading && styles.btnDis]} onPress={handleRegister} disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Registrando...' : 'Crear cuenta'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.link}>
          <Text style={styles.linkText}>Ya tengo cuenta — <Text style={styles.linkBold}>Iniciar sesión</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.fondo },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 28, fontWeight: '800', color: colors.verdeOscuro, textAlign: 'center' },
  sub: { fontSize: 14, color: colors.gris, textAlign: 'center', marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', color: colors.texto, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: colors.blanco, borderWidth: 1.5, borderColor: colors.borde, borderRadius: 12, padding: 14, fontSize: 15 },
  btn: { backgroundColor: colors.verdeOscuro, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24 },
  btnDis: { opacity: 0.6 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { alignItems: 'center', marginTop: 18 },
  linkText: { fontSize: 14, color: colors.gris },
  linkBold: { fontWeight: '700', color: colors.verdeOscuro },
});
