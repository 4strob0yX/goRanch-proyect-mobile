import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import api from '../../api/client';
import { colors } from '../../theme';

const DEFAULT_REGION = { latitude: 20.5, longitude: -100.35, latitudeDelta: 0.05, longitudeDelta: 0.05 };

export default function NuevoViajeScreen({ navigation }) {
  const mapRef = useRef(null);
  const [step, setStep] = useState('origen'); // 'origen' | 'destino' | 'confirm'
  const [origen, setOrigen] = useState(null);
  const [destino, setDestino] = useState(null);
  const [origenDir, setOrigenDir] = useState('');
  const [destinoDir, setDestinoDir] = useState('');
  const [loading, setLoading] = useState(false);
  const [region, setRegion] = useState(DEFAULT_REGION);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        const r = { latitude: loc.coords.latitude, longitude: loc.coords.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 };
        setRegion(r);
        mapRef.current?.animateToRegion(r, 500);
      }
    })();
  }, []);

  async function reverseGeocode(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await res.json();
      return data.display_name?.split(',').slice(0, 3).join(',') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch {
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  }

  async function handleMapPress(e) {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    const dir = await reverseGeocode(latitude, longitude);

    if (step === 'origen') {
      setOrigen({ latitude, longitude });
      setOrigenDir(dir);
      setStep('destino');
    } else if (step === 'destino') {
      setDestino({ latitude, longitude });
      setDestinoDir(dir);
      setStep('confirm');
    }
  }

  async function handleConfirm() {
    setLoading(true);
    try {
      // Check availability first
      const avail = await api.get(`/conductores-disponibles?lat=${origen.latitude}&lng=${origen.longitude}`);
      if (avail.disponibles === 0) {
        const cont = await new Promise(resolve => {
          Alert.alert(
            'Sin conductores',
            'No hay conductores conectados en tu zona. ¿Deseas continuar? Tu solicitud quedará en espera.',
            [
              { text: 'Cancelar', onPress: () => resolve(false) },
              { text: 'Continuar', onPress: () => resolve(true) },
            ]
          );
        });
        if (!cont) { setLoading(false); return; }
      }

      const data = await api.post('/viaje', {
        direccion_origen: origenDir,
        direccion_destino: destinoDir,
        lat_origen: origen.latitude,
        lng_origen: origen.longitude,
        lat_destino: destino.latitude,
        lng_destino: destino.longitude,
        metodo_pago: 'efectivo',
        notas: null,
      });

      navigation.replace('Tracking', { servicioId: data.servicio_id, tipo: 'viaje' });
    } catch (e) {
      Alert.alert('Error', e.message || 'No se pudo crear el viaje.');
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setOrigen(null);
    setDestino(null);
    setOrigenDir('');
    setDestinoDir('');
    setStep('origen');
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={region}
        onPress={step !== 'confirm' ? handleMapPress : undefined}
      >
        {origen && <Marker coordinate={origen} pinColor="green" title="Origen" />}
        {destino && <Marker coordinate={destino} pinColor="red" title="Destino" />}
      </MapView>

      <View style={styles.panel}>
        {step === 'origen' && (
          <>
            <Text style={styles.stepTitle}>📍 Selecciona tu origen</Text>
            <Text style={styles.stepSub}>Toca el mapa donde te encuentras</Text>
          </>
        )}
        {step === 'destino' && (
          <>
            <Text style={styles.stepTitle}>🏁 Selecciona tu destino</Text>
            <Text style={styles.stepSub}>Toca el mapa a donde quieres ir</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Origen:</Text>
              <Text style={styles.infoVal} numberOfLines={1}>{origenDir}</Text>
            </View>
          </>
        )}
        {step === 'confirm' && (
          <>
            <Text style={styles.stepTitle}>✅ Confirmar viaje</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>📍 Origen:</Text>
              <Text style={styles.infoVal} numberOfLines={1}>{origenDir}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>🏁 Destino:</Text>
              <Text style={styles.infoVal} numberOfLines={1}>{destinoDir}</Text>
            </View>

            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.confirmText}>Confirmar Viaje →</Text>
              }
            </TouchableOpacity>
          </>
        )}

        {(step === 'destino' || step === 'confirm') && (
          <TouchableOpacity onPress={reset} style={styles.resetBtn}>
            <Text style={styles.resetText}>↩ Empezar de nuevo</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  panel: {
    backgroundColor: colors.blanco,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 34,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  stepTitle: { fontSize: 20, fontWeight: '700', color: colors.texto, marginBottom: 4 },
  stepSub: { fontSize: 13, color: colors.gris, marginBottom: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  infoLabel: { fontSize: 13, fontWeight: '600', color: colors.gris },
  infoVal: { fontSize: 13, color: colors.texto, flex: 1 },
  confirmBtn: {
    backgroundColor: colors.verdeOscuro,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginTop: 18,
  },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  resetBtn: { alignItems: 'center', marginTop: 14 },
  resetText: { fontSize: 13, color: colors.gris },
});
