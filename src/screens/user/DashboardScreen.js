import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import { colors } from '../../theme';

const TIPO_ICO = { viaje: '🚗', mandado_libre: '🛒', delivery_tienda: '🏪' };
const STATUS_LABEL = { buscando: 'Buscando conductor...', aceptado: 'Conductor asignado', en_sitio: 'En sitio', en_ruta: 'En camino' };

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [activo, setActivo] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchActivo = useCallback(async () => {
    try {
      const data = await api.get('/servicio-activo');
      setActivo(data.activo);
    } catch (e) {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchActivo();
    }, [fetchActivo])
  );

  function onRefresh() {
    setRefreshing(true);
    fetchActivo().finally(() => setRefreshing(false));
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.verdeOscuro} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hola, {user?.nombre?.split(' ')[0]} 👋</Text>
          <Text style={styles.sub}>¿A dónde vamos hoy?</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {activo && (
        <TouchableOpacity
          style={styles.activeCard}
          onPress={() => navigation.navigate('Tracking', { servicioId: activo.id, tipo: activo.tipo })}
        >
          <View style={styles.activeHeader}>
            <Text style={styles.activePulse}>🟢</Text>
            <Text style={styles.activeTitle}>Servicio en curso</Text>
          </View>
          <View style={styles.activeBody}>
            <View style={styles.activeRow}>
              <Text style={styles.activeType}>{TIPO_ICO[activo.tipo] || '📦'} {activo.tipo === 'viaje' ? 'Viaje' : 'Mandado'}</Text>
              <Text style={styles.activePrice}>${parseFloat(activo.total_final).toFixed(2)}</Text>
            </View>
            <Text style={styles.activeDir} numberOfLines={1}>📍 {activo.direccion_origen}</Text>
            <Text style={styles.activeDir} numberOfLines={1}>🏁 {activo.direccion_destino}</Text>
            <Text style={styles.activeStatus}>{STATUS_LABEL[activo.estatus] || activo.estatus}</Text>
            <Text style={styles.activeHint}>Toca para ver en tiempo real →</Text>
          </View>
        </TouchableOpacity>
      )}

      <View style={styles.cards}>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('NuevoViaje')}>
          <Text style={styles.cardIcon}>🚗</Text>
          <Text style={styles.cardTitle}>Pedir Viaje</Text>
          <Text style={styles.cardSub}>Te llevamos a donde necesites</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, styles.cardMandado]} onPress={() => navigation.navigate('NuevoMandado')}>
          <Text style={styles.cardIcon}>🛒</Text>
          <Text style={styles.cardTitle}>Pedir Mandado</Text>
          <Text style={styles.cardSub}>Compramos y entregamos por ti</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.historyBtn} onPress={() => navigation.navigate('Historial')}>
        <Text style={styles.historyIcon}>📋</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.historyTitle}>Mis servicios</Text>
          <Text style={styles.historySub}>Historial de viajes y mandados</Text>
        </View>
        <Text style={styles.arrow}>→</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.fondo },
  content: { padding: 20, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  greeting: { fontSize: 26, fontWeight: '800', color: colors.verdeOscuro },
  sub: { fontSize: 14, color: colors.gris, marginTop: 2 },
  logoutBtn: { backgroundColor: colors.grisClaro, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  logoutText: { fontSize: 13, fontWeight: '600', color: colors.gris },
  activeCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.verde,
    marginBottom: 16,
    overflow: 'hidden',
  },
  activeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.verde, paddingHorizontal: 16, paddingVertical: 10 },
  activePulse: { fontSize: 14 },
  activeTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  activeBody: { padding: 16 },
  activeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  activeType: { fontSize: 15, fontWeight: '700', color: colors.verdeOscuro },
  activePrice: { fontSize: 18, fontWeight: '800', color: colors.verdeOscuro },
  activeDir: { fontSize: 12, color: colors.gris, marginBottom: 2 },
  activeStatus: { fontSize: 13, fontWeight: '600', color: colors.verde, marginTop: 6 },
  activeHint: { fontSize: 12, color: colors.azul, fontWeight: '600', marginTop: 8, textAlign: 'center' },
  cards: { gap: 14, marginBottom: 20 },
  card: {
    backgroundColor: colors.blanco,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1.5,
    borderColor: colors.borde,
  },
  cardMandado: { borderColor: '#fde68a' },
  cardIcon: { fontSize: 36, marginBottom: 10 },
  cardTitle: { fontSize: 20, fontWeight: '700', color: colors.texto, marginBottom: 4 },
  cardSub: { fontSize: 13, color: colors.gris },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.blanco,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.borde,
    gap: 14,
  },
  historyIcon: { fontSize: 28 },
  historyTitle: { fontSize: 15, fontWeight: '700', color: colors.texto },
  historySub: { fontSize: 12, color: colors.gris },
  arrow: { fontSize: 20, color: colors.gris },
});
