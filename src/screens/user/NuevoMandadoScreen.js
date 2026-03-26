import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import api from '../../api/client';
import { colors } from '../../theme';

const DEFAULT_REGION = { latitude: 20.5, longitude: -100.35, latitudeDelta: 0.05, longitudeDelta: 0.05 };

export default function NuevoMandadoScreen({ navigation }) {
  const mapRef = useRef(null);
  const [step, setStep] = useState('origen'); // origen | destino | items | confirm
  const [origen, setOrigen] = useState(null);
  const [destino, setDestino] = useState(null);
  const [origenDir, setOrigenDir] = useState('');
  const [destinoDir, setDestinoDir] = useState('');
  const [items, setItems] = useState([]);
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('1');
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
      setStep('items');
    }
  }

  function addItem() {
    if (!itemName.trim()) return;
    setItems([...items, { nombre: itemName.trim(), cantidad: parseInt(itemQty) || 1 }]);
    setItemName('');
    setItemQty('1');
  }

  function removeItem(idx) {
    setItems(items.filter((_, i) => i !== idx));
  }

  async function handleConfirm() {
    if (items.length === 0) { Alert.alert('Error', 'Agrega al menos un artículo.'); return; }
    setLoading(true);
    try {
      const avail = await api.get(`/conductores-disponibles?lat=${origen.latitude}&lng=${origen.longitude}`);
      if (avail.disponibles === 0) {
        const cont = await new Promise(resolve => {
          Alert.alert('Sin conductores', 'No hay conductores conectados en tu zona. ¿Continuar?', [
            { text: 'Cancelar', onPress: () => resolve(false) },
            { text: 'Continuar', onPress: () => resolve(true) },
          ]);
        });
        if (!cont) { setLoading(false); return; }
      }

      const data = await api.post('/mandado', {
        direccion_origen: origenDir,
        direccion_destino: destinoDir,
        lat_origen: origen.latitude,
        lng_origen: origen.longitude,
        lat_destino: destino.latitude,
        lng_destino: destino.longitude,
        metodo_pago: 'efectivo',
        notas: null,
        items: items.map(i => ({ nombre: i.nombre, cantidad: i.cantidad, precio_est: 0 })),
      });

      navigation.replace('Tracking', { servicioId: data.servicio_id, tipo: 'mandado' });
    } catch (e) {
      Alert.alert('Error', e.message || 'No se pudo crear el mandado.');
    } finally {
      setLoading(false);
    }
  }

  if (step === 'items' || step === 'confirm') {
    return (
      <KeyboardAvoidingView style={styles.itemsContainer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.itemsHeader}>
          <Text style={styles.stepTitle}>🛒 Lista de artículos</Text>
          <Text style={styles.stepSub}>{origenDir}</Text>
        </View>

        <View style={styles.addRow}>
          <TextInput style={styles.itemInput} placeholder="Nombre del artículo" value={itemName} onChangeText={setItemName} />
          <TextInput style={styles.qtyInput} placeholder="Cant." value={itemQty} onChangeText={setItemQty} keyboardType="numeric" />
          <TouchableOpacity style={styles.addBtn} onPress={addItem}>
            <Text style={styles.addBtnText}>+</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={items}
          keyExtractor={(_, i) => i.toString()}
          style={{ flex: 1 }}
          renderItem={({ item, index }) => (
            <View style={styles.itemRow}>
              <Text style={styles.itemText}>{item.cantidad}x {item.nombre}</Text>
              <TouchableOpacity onPress={() => removeItem(index)}>
                <Text style={styles.removeText}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>Aún no has agregado artículos</Text>}
        />

        <TouchableOpacity style={[styles.confirmBtn, items.length === 0 && { opacity: 0.4 }]} onPress={handleConfirm} disabled={loading || items.length === 0}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmText}>Pedir Mandado ({items.length} artículos) →</Text>}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.container}>
      <MapView ref={mapRef} style={styles.map} initialRegion={region} onPress={handleMapPress}>
        {origen && <Marker coordinate={origen} pinColor="green" title="Compra" />}
        {destino && <Marker coordinate={destino} pinColor="red" title="Entrega" />}
      </MapView>
      <View style={styles.panel}>
        {step === 'origen' && (
          <>
            <Text style={styles.stepTitle}>🛒 ¿Dónde compramos?</Text>
            <Text style={styles.stepSub}>Toca el mapa en el punto de compra</Text>
          </>
        )}
        {step === 'destino' && (
          <>
            <Text style={styles.stepTitle}>📦 ¿Dónde entregamos?</Text>
            <Text style={styles.stepSub}>Toca el mapa en el punto de entrega</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Compra:</Text>
              <Text style={styles.infoVal} numberOfLines={1}>{origenDir}</Text>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  panel: { backgroundColor: colors.blanco, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 34, elevation: 10 },
  stepTitle: { fontSize: 20, fontWeight: '700', color: colors.texto, marginBottom: 4 },
  stepSub: { fontSize: 13, color: colors.gris, marginBottom: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  infoLabel: { fontSize: 13, fontWeight: '600', color: colors.gris },
  infoVal: { fontSize: 13, color: colors.texto, flex: 1 },
  // Items screen
  itemsContainer: { flex: 1, backgroundColor: colors.fondo, padding: 20, paddingTop: 50 },
  itemsHeader: { marginBottom: 16 },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  itemInput: { flex: 1, backgroundColor: colors.blanco, borderWidth: 1.5, borderColor: colors.borde, borderRadius: 12, padding: 12, fontSize: 14 },
  qtyInput: { width: 55, backgroundColor: colors.blanco, borderWidth: 1.5, borderColor: colors.borde, borderRadius: 12, padding: 12, fontSize: 14, textAlign: 'center' },
  addBtn: { backgroundColor: colors.verdeOscuro, width: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  addBtnText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.blanco, borderRadius: 10, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.borde },
  itemText: { fontSize: 14, fontWeight: '600', color: colors.texto },
  removeText: { fontSize: 16, color: colors.rojo, fontWeight: '700' },
  emptyText: { textAlign: 'center', color: colors.gris, marginTop: 30, fontSize: 14 },
  confirmBtn: { backgroundColor: colors.verdeOscuro, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 12, marginBottom: 20 },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
