import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const TIPO_ICO = { viaje: '🚗', mandado_libre: '🛒', delivery_tienda: '🏪' };
const STATUS_COLOR = { completado: '#22c55e', cancelado: '#ef4444', buscando: '#eab308', aceptado: '#3b82f6', en_sitio: '#8b5cf6', en_ruta: '#06b6d4' };

export default function AdminDashboardScreen() {
  const { logout } = useAuth();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('inicio');

  const fetchData = useCallback(async () => {
    try {
      const d = await api.get('/admin/dashboard');
      setData(d);
    } catch (e) {
      Alert.alert('Error', e.message || 'No se pudo cargar.');
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  function onRefresh() {
    setRefreshing(true);
    fetchData().finally(() => setRefreshing(false));
  }

  async function aprobarConductor(id) {
    try {
      await api.patch(`/admin/conductor/${id}/aprobar`);
      fetchData();
    } catch (e) { Alert.alert('Error', e.message); }
  }

  async function rechazarConductor(id) {
    Alert.alert('Rechazar', '¿Seguro?', [
      { text: 'No' },
      { text: 'Sí', style: 'destructive', onPress: async () => {
        try { await api.patch(`/admin/conductor/${id}/rechazar`); fetchData(); }
        catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  }

  async function toggleUsuario(id) {
    try {
      await api.patch(`/admin/usuario/${id}/toggle`);
      fetchData();
    } catch (e) { Alert.alert('Error', e.message); }
  }

  if (!data) {
    return <View style={styles.container}><Text style={styles.loading}>Cargando...</Text></View>;
  }

  const { stats, ganancias, serviciosRecientes, conductores, usuarios } = data;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4ade80" />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Panel Admin</Text>
          <Text style={styles.subtitle}>goRanch</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {['inicio', 'conductores', 'usuarios', 'servicios'].map(t => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'inicio' ? '📊' : t === 'conductores' ? '🚗' : t === 'usuarios' ? '👥' : '📋'} {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* TAB: Inicio */}
      {tab === 'inicio' && (
        <>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>${parseFloat(stats.total_ingresos || 0).toFixed(0)}</Text>
              <Text style={styles.statLabel}>Ingresos totales</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{stats.viajes_hoy}</Text>
              <Text style={styles.statLabel}>Viajes hoy</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{stats.viajes_mes}</Text>
              <Text style={styles.statLabel}>Viajes mes</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{stats.conductores_activos}/{stats.conductores_total}</Text>
              <Text style={styles.statLabel}>Conductores online</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{stats.total_usuarios}</Text>
              <Text style={styles.statLabel}>Usuarios</Text>
            </View>
            <View style={[styles.statCard, stats.solicitudes_pendientes > 0 && { borderColor: '#eab308' }]}>
              <Text style={[styles.statVal, stats.solicitudes_pendientes > 0 && { color: '#eab308' }]}>{stats.solicitudes_pendientes}</Text>
              <Text style={styles.statLabel}>Pendientes</Text>
            </View>
          </View>

          {/* Mini chart */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ganancias últimos 7 días</Text>
            <View style={styles.chart}>
              {ganancias.map((g, i) => {
                const maxVal = Math.max(...ganancias.map(x => x.total), 1);
                const h = Math.max((g.total / maxVal) * 80, 4);
                return (
                  <View key={i} style={styles.chartCol}>
                    <Text style={styles.chartVal}>${g.total.toFixed(0)}</Text>
                    <View style={[styles.chartBar, { height: h }]} />
                    <Text style={styles.chartLabel}>{g.fecha.split(' ')[0]}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </>
      )}

      {/* TAB: Conductores */}
      {tab === 'conductores' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Conductores ({conductores.length})</Text>
          {conductores.map(c => (
            <View key={c.id} style={styles.listCard}>
              <View style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listName}>{c.nombre}</Text>
                  <Text style={styles.listMeta}>{c.vehiculo} · ⭐ {c.calificacion || '--'}</Text>
                  <View style={styles.badges}>
                    <Text style={[styles.badge, { backgroundColor: c.estatus === 'activo' ? '#dcfce7' : c.estatus === 'pendiente' ? '#fef9c3' : '#fecaca', color: c.estatus === 'activo' ? '#166534' : c.estatus === 'pendiente' ? '#854d0e' : '#991b1b' }]}>
                      {c.estatus}
                    </Text>
                    {c.esta_conectado && <Text style={[styles.badge, { backgroundColor: '#dcfce7', color: '#166534' }]}>🟢 online</Text>}
                  </View>
                </View>
                {c.estatus === 'pendiente' && (
                  <View style={styles.listActions}>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => aprobarConductor(c.id)}>
                      <Text style={styles.approveTxt}>✓</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => rechazarConductor(c.id)}>
                      <Text style={styles.rejectTxt}>✗</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* TAB: Usuarios */}
      {tab === 'usuarios' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Usuarios ({usuarios.length})</Text>
          {usuarios.map(u => (
            <View key={u.id} style={styles.listCard}>
              <View style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listName}>{u.nombre}</Text>
                  <Text style={styles.listMeta}>{u.email} · {u.telefono}</Text>
                  <Text style={[styles.badge, { alignSelf: 'flex-start', backgroundColor: u.estatus === 'activo' ? '#dcfce7' : '#fecaca', color: u.estatus === 'activo' ? '#166534' : '#991b1b' }]}>
                    {u.estatus}
                  </Text>
                </View>
                <TouchableOpacity style={[styles.toggleBtn, u.estatus !== 'activo' && { backgroundColor: '#dcfce7' }]} onPress={() => toggleUsuario(u.id)}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: u.estatus === 'activo' ? '#991b1b' : '#166534' }}>
                    {u.estatus === 'activo' ? 'Bloquear' : 'Activar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* TAB: Servicios */}
      {tab === 'servicios' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Servicios recientes</Text>
          {serviciosRecientes.map(s => (
            <View key={s.id} style={styles.listCard}>
              <View style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Text style={{ fontSize: 14 }}>{TIPO_ICO[s.tipo] || '📦'}</Text>
                    <Text style={styles.listName}>#{s.id}</Text>
                    <Text style={[styles.badge, { backgroundColor: (STATUS_COLOR[s.estatus] || '#666') + '22', color: STATUS_COLOR[s.estatus] || '#666' }]}>
                      {s.estatus.replace('_', ' ')}
                    </Text>
                  </View>
                  <Text style={styles.listMeta}>{s.cliente_nombre} → {s.conductor_nombre}</Text>
                  <Text style={styles.listMeta} numberOfLines={1}>{s.direccion_origen}</Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#4ade80' }}>${parseFloat(s.total_final).toFixed(0)}</Text>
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
  loading: { color: '#4ade80', textAlign: 'center', marginTop: 100, fontSize: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#4ade80' },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  logoutBtn: { backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  logoutText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },

  tabs: { flexDirection: 'row', gap: 6, marginBottom: 18, flexWrap: 'wrap' },
  tab: { backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  tabActive: { backgroundColor: '#4ade80', borderColor: '#4ade80' },
  tabText: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  tabTextActive: { color: '#0c1509' },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  statCard: { width: '47%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  statVal: { fontSize: 20, fontWeight: '800', color: '#4ade80' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 4 },

  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.85)', marginBottom: 12 },

  chart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 14, height: 140 },
  chartCol: { alignItems: 'center', flex: 1 },
  chartBar: { width: 18, backgroundColor: '#4ade80', borderRadius: 4, marginVertical: 4 },
  chartVal: { fontSize: 9, color: 'rgba(255,255,255,0.3)' },
  chartLabel: { fontSize: 9, color: 'rgba(255,255,255,0.3)' },

  listCard: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  listName: { fontSize: 14, fontWeight: '700', color: '#fff' },
  listMeta: { fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 6 },
  badge: { fontSize: 10, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  listActions: { flexDirection: 'row', gap: 8 },
  approveBtn: { backgroundColor: '#22c55e', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  approveTxt: { color: '#fff', fontSize: 18, fontWeight: '700' },
  rejectBtn: { backgroundColor: '#ef4444', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  rejectTxt: { color: '#fff', fontSize: 18, fontWeight: '700' },
  toggleBtn: { backgroundColor: '#fecaca', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
});
