import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import api from '../../api/client';
import { colors } from '../../theme';

const STATUS_LABELS = {
  buscando: '🔍 Buscando conductor...',
  aceptado: '✅ Conductor asignado',
  en_sitio: '📍 Conductor en sitio',
  en_ruta: '🚗 En camino',
  completado: '🎉 Servicio completado',
  cancelado: '❌ Servicio cancelado',
};

const STATUS_COLORS = {
  buscando: colors.amarillo,
  aceptado: colors.azul,
  en_sitio: colors.azul,
  en_ruta: colors.verdeOscuro,
  completado: colors.verde,
  cancelado: colors.rojo,
};

export default function TrackingScreen({ route, navigation }) {
  const { servicioId, tipo } = route.params;
  const [servicio, setServicio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    fetchStatus();
    intervalRef.current = setInterval(fetchStatus, 4000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    // Auto-cancel after 5 minutes if still buscando
    if (servicio?.estatus === 'buscando') {
      const elapsed = Date.now() - startTimeRef.current;
      if (elapsed > 5 * 60 * 1000) {
        handleCancel(true);
      }
    }
    // Stop polling on terminal states
    if (servicio?.estatus === 'completado' || servicio?.estatus === 'cancelado') {
      clearInterval(intervalRef.current);
    }
  }, [servicio]);

  async function fetchStatus() {
    try {
      const data = await api.get(`/servicio/${servicioId}/status`);
      setServicio(data);
    } catch (e) {
      // silent fail on polling
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel(auto = false) {
    if (!auto) {
      const confirmed = await new Promise(resolve => {
        Alert.alert('Cancelar servicio', '¿Estás seguro?', [
          { text: 'No', onPress: () => resolve(false) },
          { text: 'Sí, cancelar', style: 'destructive', onPress: () => resolve(true) },
        ]);
      });
      if (!confirmed) return;
    }

    setCancelling(true);
    try {
      await api.post(`/servicio/${servicioId}/cancelar`);
      setServicio(prev => ({ ...prev, estatus: 'cancelado' }));
      clearInterval(intervalRef.current);
      if (auto) Alert.alert('Cancelado', 'El servicio fue cancelado automáticamente por timeout.');
    } catch (e) {
      Alert.alert('Error', e.message || 'No se pudo cancelar.');
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.verdeOscuro} />
      </View>
    );
  }

  const estatus = servicio?.estatus || 'buscando';
  const canCancel = estatus === 'buscando' || estatus === 'aceptado';
  const isTerminal = estatus === 'completado' || estatus === 'cancelado';

  return (
    <View style={styles.container}>
      {/* Status card */}
      <View style={[styles.statusCard, { borderColor: STATUS_COLORS[estatus] }]}>
        <Text style={styles.statusIcon}>
          {tipo === 'viaje' ? '🚗' : '🛒'}
        </Text>
        <Text style={[styles.statusText, { color: STATUS_COLORS[estatus] }]}>
          {STATUS_LABELS[estatus]}
        </Text>

        {/* Progress dots */}
        <View style={styles.progressRow}>
          {['buscando', 'aceptado', 'en_ruta', 'completado'].map((s, i) => {
            const steps = ['buscando', 'aceptado', 'en_ruta', 'completado'];
            const currentIdx = steps.indexOf(estatus);
            const active = i <= currentIdx;
            return (
              <View key={s} style={styles.progressItem}>
                <View style={[styles.dot, active && styles.dotActive]} />
                {i < 3 && <View style={[styles.line, active && styles.lineActive]} />}
              </View>
            );
          })}
        </View>
      </View>

      {/* Route info */}
      <View style={styles.routeCard}>
        <View style={styles.routeRow}>
          <View style={[styles.routeDot, { backgroundColor: colors.verde }]} />
          <Text style={styles.routeText} numberOfLines={2}>{servicio?.direccion_origen}</Text>
        </View>
        <View style={styles.routeDivider} />
        <View style={styles.routeRow}>
          <View style={[styles.routeDot, { backgroundColor: colors.rojo }]} />
          <Text style={styles.routeText} numberOfLines={2}>{servicio?.direccion_destino}</Text>
        </View>
      </View>

      {/* Conductor info */}
      {servicio?.conductor && (
        <View style={styles.conductorCard}>
          <Text style={styles.conductorTitle}>Tu conductor</Text>
          <Text style={styles.conductorName}>{servicio.conductor.nombre}</Text>
          <Text style={styles.conductorVehicle}>{servicio.conductor.vehiculo}</Text>
          <Text style={styles.conductorRating}>⭐ {servicio.conductor.calificacion}</Text>
        </View>
      )}

      {/* Price */}
      <View style={styles.priceRow}>
        <Text style={styles.priceLabel}>Total</Text>
        <Text style={styles.priceVal}>${parseFloat(servicio?.total_final || 0).toFixed(2)}</Text>
      </View>

      {/* Cancel button */}
      {canCancel && (
        <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(false)} disabled={cancelling}>
          <Text style={styles.cancelText}>{cancelling ? 'Cancelando...' : 'Cancelar servicio'}</Text>
        </TouchableOpacity>
      )}

      {/* Back button on terminal */}
      {isTerminal && (
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.popToTop()}>
          <Text style={styles.backText}>Volver al inicio</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.fondo, padding: 20, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.fondo },
  statusCard: {
    backgroundColor: colors.blanco,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: 16,
  },
  statusIcon: { fontSize: 40, marginBottom: 10 },
  statusText: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  progressItem: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.grisClaro },
  dotActive: { backgroundColor: colors.verde },
  line: { width: 40, height: 3, backgroundColor: colors.grisClaro, marginHorizontal: 2 },
  lineActive: { backgroundColor: colors.verde },
  routeCard: {
    backgroundColor: colors.blanco,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.borde,
    marginBottom: 14,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  routeDot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { fontSize: 13, color: colors.texto, flex: 1 },
  routeDivider: { width: 1.5, height: 18, backgroundColor: colors.borde, marginLeft: 4, marginVertical: 4 },
  conductorCard: {
    backgroundColor: colors.blanco,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.borde,
    marginBottom: 14,
  },
  conductorTitle: { fontSize: 12, color: colors.gris, marginBottom: 4 },
  conductorName: { fontSize: 16, fontWeight: '700', color: colors.texto },
  conductorVehicle: { fontSize: 13, color: colors.gris, marginTop: 2 },
  conductorRating: { fontSize: 13, color: colors.amarillo, marginTop: 4 },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.blanco,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.borde,
    marginBottom: 14,
  },
  priceLabel: { fontSize: 14, color: colors.gris },
  priceVal: { fontSize: 22, fontWeight: '800', color: colors.verdeOscuro },
  cancelBtn: {
    backgroundColor: '#fef2f2',
    borderWidth: 1.5,
    borderColor: colors.rojo,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelText: { color: colors.rojo, fontWeight: '700', fontSize: 15 },
  backBtn: {
    backgroundColor: colors.verdeOscuro,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  backText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
