import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import api from '../../api/client';
import { colors } from '../../theme';

const TIPO_ICO = { viaje: '🚗', mandado_libre: '🛒', delivery_tienda: '🏪' };
const TIPO_LABEL = { viaje: 'Viaje', mandado_libre: 'Mandado', delivery_tienda: 'Delivery' };
const STATUS_COLOR = {
  completado: colors.verde,
  cancelado: colors.rojo,
  buscando: colors.amarillo,
  aceptado: colors.azul,
  en_sitio: colors.azul,
  en_ruta: colors.verdeOscuro,
};

export default function HistorialScreen({ navigation }) {
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtro, setFiltro] = useState('todos');

  const fetchServicios = useCallback(async () => {
    try {
      let url = '/mis-servicios?';
      if (filtro === 'viajes') url += 'tipo=viaje';
      else if (filtro === 'mandados') url += 'tipo=mandado_libre';
      const data = await api.get(url);
      setServicios(data.data || []);
    } catch (e) {
      // silent
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filtro]);

  useEffect(() => {
    setLoading(true);
    fetchServicios();
  }, [fetchServicios]);

  function onRefresh() {
    setRefreshing(true);
    fetchServicios();
  }

  function renderItem({ item }) {
    const isActive = !['completado', 'cancelado'].includes(item.estatus);
    return (
      <TouchableOpacity
        style={styles.card}
        disabled={!isActive}
        onPress={() => isActive && navigation.navigate('Tracking', { servicioId: item.id, tipo: item.tipo })}
      >
        <View style={styles.cardTop}>
          <View style={styles.cardType}>
            <Text style={styles.cardIcon}>{TIPO_ICO[item.tipo] || '📦'}</Text>
            <View>
              <Text style={styles.cardTypeName}>{TIPO_LABEL[item.tipo] || item.tipo}</Text>
              <Text style={styles.cardDate}>{new Date(item.creado_en).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: STATUS_COLOR[item.estatus] || colors.gris }]}>
            <Text style={styles.badgeText}>{item.estatus.replace('_', ' ')}</Text>
          </View>
        </View>

        <View style={styles.routeSection}>
          <View style={styles.routeRow}>
            <View style={[styles.routeDot, { backgroundColor: colors.verde }]} />
            <Text style={styles.routeText} numberOfLines={1}>{item.direccion_origen}</Text>
          </View>
          <View style={styles.routeRow}>
            <View style={[styles.routeDot, { backgroundColor: colors.rojo }]} />
            <Text style={styles.routeText} numberOfLines={1}>{item.direccion_destino}</Text>
          </View>
        </View>

        <View style={styles.cardBottom}>
          <Text style={styles.conductor}>{item.conductor?.usuario?.nombre || 'Sin conductor'}</Text>
          <Text style={styles.price}>${parseFloat(item.total_final).toFixed(2)}</Text>
        </View>

        {isActive && <Text style={styles.activeHint}>Toca para ver en tiempo real →</Text>}
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mis Servicios</Text>

      <View style={styles.filters}>
        {['todos', 'viajes', 'mandados'].map(f => (
          <TouchableOpacity key={f} style={[styles.chip, filtro === f && styles.chipActive]} onPress={() => setFiltro(f)}>
            <Text style={[styles.chipText, filtro === f && styles.chipTextActive]}>
              {f === 'todos' ? 'Todos' : f === 'viajes' ? '🚗 Viajes' : '🛒 Mandados'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.verdeOscuro} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={servicios}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.verdeOscuro} />}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🗺️</Text>
              <Text style={styles.emptyTitle}>Sin servicios</Text>
              <Text style={styles.emptySub}>Pide tu primer viaje o mandado</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.fondo, paddingTop: 55, paddingHorizontal: 18 },
  title: { fontSize: 24, fontWeight: '800', color: colors.verdeOscuro, marginBottom: 14 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: colors.borde, backgroundColor: colors.blanco },
  chipActive: { backgroundColor: colors.verdeOscuro, borderColor: colors.verdeOscuro },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.gris },
  chipTextActive: { color: '#fff' },
  card: { backgroundColor: colors.blanco, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.borde },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardType: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardIcon: { fontSize: 28 },
  cardTypeName: { fontSize: 15, fontWeight: '700', color: colors.texto },
  cardDate: { fontSize: 11, color: colors.gris },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#fff', textTransform: 'capitalize' },
  routeSection: { gap: 6, marginBottom: 12 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  routeDot: { width: 8, height: 8, borderRadius: 4 },
  routeText: { fontSize: 13, color: colors.texto, flex: 1 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borde },
  conductor: { fontSize: 12, color: colors.gris },
  price: { fontSize: 17, fontWeight: '800', color: colors.verdeOscuro },
  activeHint: { fontSize: 12, color: colors.azul, fontWeight: '600', marginTop: 8, textAlign: 'center' },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.texto },
  emptySub: { fontSize: 13, color: colors.gris, marginTop: 4 },
});
