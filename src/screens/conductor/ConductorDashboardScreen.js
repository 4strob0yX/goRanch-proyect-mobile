import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, RefreshControl, Vibration } from 'react-native';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme';

const TIPO_ICO = { viaje: '🚗', mandado_libre: '🛒', delivery_tienda: '🏪' };
const TIPO_LABEL = { viaje: 'Viaje', mandado_libre: 'Mandado', delivery_tienda: 'Delivery' };
const STATUS_LABEL = { aceptado: 'Aceptado', en_sitio: 'En sitio', en_ruta: 'En ruta' };

export default function ConductorDashboardScreen() {
  const { conductor, setConductor, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [pendientes, setPendientes] = useState([]);
  const [puntos, setPuntos] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [accepting, setAccepting] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const pollingRef = useRef(null);
  const prevCountRef = useRef(0);

  const fetchDashboard = useCallback(async () => {
    try {
      const data = await api.get('/conductor/dashboard');
      setDashboard(data);
      setConductor(data.conductor);
    } catch (e) {}
  }, []);

  const fetchPuntos = useCallback(async () => {
    try {
      const data = await api.get('/puntos');
      setPuntos(data.puntos || []);
    } catch (e) {}
  }, []);

  const fetchPendientes = useCallback(async () => {
    try {
      const data = await api.get('/conductor/pendientes');
      const lista = data.servicios || [];
      if (lista.length > prevCountRef.current) {
        Vibration.vibrate(500);
      }
      prevCountRef.current = lista.length;
      setPendientes(lista);
    } catch (e) {}
  }, []);

  useEffect(() => {
    fetchDashboard();
    fetchPuntos();
  }, []);

  useEffect(() => {
    if (conductor?.esta_conectado) {
      fetchPendientes();
      pollingRef.current = setInterval(fetchPendientes, 5000);
    } else {
      clearInterval(pollingRef.current);
      setPendientes([]);
    }
    return () => clearInterval(pollingRef.current);
  }, [conductor?.esta_conectado]);

  async function handleConectar(puntoId) {
    try {
      await api.post('/conductor/conectar', { punto_recoleccion_id: puntoId });
      await fetchDashboard();
    } catch (e) {
      Alert.alert('Error', e.message || 'No se pudo conectar.');
    }
  }

  async function handleDesconectar() {
    try {
      await api.post('/conductor/desconectar');
      await fetchDashboard();
    } catch (e) {
      Alert.alert('Error', e.message || 'No se pudo desconectar.');
    }
  }

  async function handleAceptar(id) {
    setAccepting(id);
    try {
      await api.post(`/conductor/servicio/${id}/aceptar`);
      Alert.alert('Aceptado', 'Servicio asignado.');
      await fetchDashboard();
      fetchPendientes();
    } catch (e) {
      Alert.alert('Error', e.message || 'Ya fue tomado.');
    } finally {
      setAccepting(null);
    }
  }

  async function handleUpdateStatus(id, nuevoEstatus) {
    const labels = { en_sitio: 'Llegué al sitio', en_ruta: 'Iniciar ruta', completado: 'Completar servicio' };
    const confirmed = await new Promise(resolve => {
      Alert.alert('Confirmar', `¿${labels[nuevoEstatus]}?`, [
        { text: 'No', onPress: () => resolve(false) },
        { text: 'Sí', onPress: () => resolve(true) },
      ]);
    });
    if (!confirmed) return;

    setUpdatingStatus(true);
    try {
      await api.patch(`/conductor/servicio/${id}/estatus`, { estatus: nuevoEstatus });
      await fetchDashboard();
    } catch (e) {
      Alert.alert('Error', e.message || 'No se pudo actualizar.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  function onRefresh() {
    setRefreshing(true);
    Promise.all([fetchDashboard(), fetchPendientes()]).finally(() => setRefreshing(false));
  }

  const stats = dashboard?.stats;
  const activo = dashboard?.servicioActivo;
  const conectado = conductor?.esta_conectado;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4ade80" />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Panel Conductor</Text>
          <Text style={styles.subtitle}>
            {conectado ? '🟢 Conectado' : '🔴 Desconectado'}
          </Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      {stats && (
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>{stats.viajes_hoy}</Text>
            <Text style={styles.statLabel}>Viajes hoy</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>${parseFloat(stats.ganado_hoy || 0).toFixed(0)}</Text>
            <Text style={styles.statLabel}>Ganado hoy</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>⭐ {stats.calificacion || '--'}</Text>
            <Text style={styles.statLabel}>Calificación</Text>
          </View>
        </View>
      )}

      {/* Connect/Disconnect */}
      {!conectado ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Selecciona punto para conectarte</Text>
          {puntos.map(p => (
            <TouchableOpacity key={p.id} style={styles.puntoBtn} onPress={() => handleConectar(p.id)}>
              <Text style={styles.puntoIcon}>📍</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.puntoName}>{p.nombre}</Text>
                <Text style={styles.puntoDir}>{p.direccion}</Text>
              </View>
              <Text style={styles.puntoArrow}>→</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <TouchableOpacity style={styles.disconnectBtn} onPress={handleDesconectar}>
          <Text style={styles.disconnectText}>Desconectarse</Text>
        </TouchableOpacity>
      )}

      {/* Active service */}
      {activo && (
        <View style={styles.activeCard}>
          <Text style={styles.activeTitle}>🟢 Servicio en curso</Text>
          <View style={styles.activeInfo}>
            <View style={styles.activeRow}>
              <Text style={styles.activeType}>{TIPO_ICO[activo.tipo]} {TIPO_LABEL[activo.tipo]}</Text>
              <Text style={styles.activePrice}>${parseFloat(activo.total_final).toFixed(2)}</Text>
            </View>
            <Text style={styles.activeDir}>📍 {activo.direccion_origen}</Text>
            <Text style={styles.activeDir}>🏁 {activo.direccion_destino}</Text>
            <Text style={styles.activeMeta}>
              {activo.cliente_nombre} · Estatus: {STATUS_LABEL[activo.estatus] || activo.estatus}
            </Text>

            <View style={styles.actionBtns}>
              {activo.estatus === 'aceptado' && (
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleUpdateStatus(activo.id, 'en_sitio')} disabled={updatingStatus}>
                  <Text style={styles.actionText}>📍 Llegué al sitio</Text>
                </TouchableOpacity>
              )}
              {activo.estatus === 'en_sitio' && (
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleUpdateStatus(activo.id, 'en_ruta')} disabled={updatingStatus}>
                  <Text style={styles.actionText}>🚗 Iniciar ruta</Text>
                </TouchableOpacity>
              )}
              {activo.estatus === 'en_ruta' && (
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#22c55e' }]} onPress={() => handleUpdateStatus(activo.id, 'completado')} disabled={updatingStatus}>
                  <Text style={styles.actionText}>✓ Completar servicio</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Pending services (polling) */}
      {conectado && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            🔔 Solicitudes entrantes {pendientes.length > 0 && <Text style={styles.badge}> {pendientes.length}</Text>}
          </Text>

          {pendientes.length === 0 ? (
            <Text style={styles.emptyText}>Esperando nuevas solicitudes...</Text>
          ) : (
            pendientes.map(s => (
              <View key={s.id} style={styles.pendingCard}>
                <View style={styles.pendingTop}>
                  <Text style={styles.pendingType}>{TIPO_ICO[s.tipo]} {TIPO_LABEL[s.tipo]}</Text>
                  <Text style={styles.pendingPrice}>${parseFloat(s.total_final).toFixed(2)}</Text>
                </View>
                <Text style={styles.pendingDir}>{s.direccion_origen}</Text>
                <Text style={styles.pendingDir}>→ {s.direccion_destino}</Text>
                <Text style={styles.pendingMeta}>{s.cliente_nombre} · {parseFloat(s.distancia_km).toFixed(1)} km</Text>
                <View style={styles.pendingActions}>
                  <TouchableOpacity
                    style={styles.acceptBtn}
                    onPress={() => handleAceptar(s.id)}
                    disabled={accepting === s.id}
                  >
                    <Text style={styles.acceptText}>{accepting === s.id ? 'Aceptando...' : '✓ Aceptar'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {/* Recent services */}
      {dashboard?.recientes?.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Servicios recientes</Text>
          {dashboard.recientes.map(s => (
            <View key={s.id} style={styles.recentItem}>
              <Text style={styles.recentType}>{TIPO_ICO[s.tipo]} {s.direccion_origen?.substring(0, 30)}</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.recentPrice}>${parseFloat(s.total_final).toFixed(2)}</Text>
                <Text style={styles.recentStatus}>{s.estatus.replace('_', ' ')}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c1509' },
  content: { padding: 18, paddingTop: 55, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '800', color: '#4ade80' },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  logoutBtn: { backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  logoutText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  statVal: { fontSize: 18, fontWeight: '800', color: '#4ade80' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 4 },

  section: { marginBottom: 22 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.85)', marginBottom: 12 },
  badge: { color: '#4ade80', fontSize: 14, fontWeight: '800' },

  puntoBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  puntoIcon: { fontSize: 22 },
  puntoName: { fontSize: 14, fontWeight: '700', color: '#fff' },
  puntoDir: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  puntoArrow: { fontSize: 18, color: '#4ade80' },

  disconnectBtn: { backgroundColor: 'rgba(239,68,68,0.15)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.4)', borderRadius: 14, padding: 14, alignItems: 'center', marginBottom: 20 },
  disconnectText: { color: '#ef4444', fontWeight: '700', fontSize: 14 },

  activeCard: { marginBottom: 20 },
  activeTitle: { fontSize: 16, fontWeight: '700', color: '#4ade80', marginBottom: 10 },
  activeInfo: { backgroundColor: 'rgba(74,222,128,0.08)', borderWidth: 1.5, borderColor: 'rgba(74,222,128,0.3)', borderRadius: 16, padding: 18 },
  activeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  activeType: { fontSize: 15, fontWeight: '700', color: '#4ade80' },
  activePrice: { fontSize: 18, fontWeight: '800', color: '#4ade80' },
  activeDir: { fontSize: 13, color: 'rgba(255,255,255,0.55)', marginBottom: 3 },
  activeMeta: { fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 6, marginBottom: 14 },
  actionBtns: { gap: 8 },
  actionBtn: { backgroundColor: '#4ade80', borderRadius: 12, padding: 14, alignItems: 'center' },
  actionText: { color: '#0c1509', fontWeight: '700', fontSize: 15 },

  pendingCard: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  pendingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pendingType: { fontSize: 14, fontWeight: '700', color: '#fff' },
  pendingPrice: { fontSize: 16, fontWeight: '800', color: '#4ade80' },
  pendingDir: { fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 2 },
  pendingMeta: { fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 4, marginBottom: 10 },
  pendingActions: { flexDirection: 'row', gap: 8 },
  acceptBtn: { flex: 1, backgroundColor: '#4ade80', borderRadius: 10, padding: 12, alignItems: 'center' },
  acceptText: { color: '#0c1509', fontWeight: '700', fontSize: 14 },

  emptyText: { color: 'rgba(255,255,255,0.3)', textAlign: 'center', paddingVertical: 20, fontSize: 13 },

  recentItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 14, marginBottom: 6 },
  recentType: { fontSize: 13, color: 'rgba(255,255,255,0.6)', flex: 1 },
  recentPrice: { fontSize: 14, fontWeight: '700', color: '#4ade80' },
  recentStatus: { fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 2 },
});
