import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

// Auth screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import LoginConductorScreen from '../screens/auth/LoginConductorScreen';

// User screens
import DashboardScreen from '../screens/user/DashboardScreen';
import NuevoViajeScreen from '../screens/user/NuevoViajeScreen';
import NuevoMandadoScreen from '../screens/user/NuevoMandadoScreen';
import TrackingScreen from '../screens/user/TrackingScreen';
import HistorialScreen from '../screens/user/HistorialScreen';

// Conductor screens
import ConductorDashboardScreen from '../screens/conductor/ConductorDashboardScreen';

// Admin screens
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';

const Stack = createNativeStackNavigator();

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="LoginConductor" component={LoginConductorScreen} />
    </Stack.Navigator>
  );
}

function UserStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.fondo },
        headerTintColor: colors.verdeOscuro,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="NuevoViaje" component={NuevoViajeScreen} options={{ title: 'Nuevo Viaje' }} />
      <Stack.Screen name="NuevoMandado" component={NuevoMandadoScreen} options={{ title: 'Nuevo Mandado' }} />
      <Stack.Screen name="Tracking" component={TrackingScreen} options={{ title: 'Seguimiento', headerBackVisible: false }} />
      <Stack.Screen name="Historial" component={HistorialScreen} options={{ title: 'Mis Servicios' }} />
    </Stack.Navigator>
  );
}

function ConductorStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ConductorDashboard" component={ConductorDashboardScreen} />
    </Stack.Navigator>
  );
}

function AdminStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, conductor, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.fondo }}>
        <ActivityIndicator size="large" color={colors.verdeOscuro} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthStack />
      ) : user.rol === 'super_admin' ? (
        <AdminStack />
      ) : user.rol === 'conductor' && conductor ? (
        <ConductorStack />
      ) : (
        <UserStack />
      )}
    </NavigationContainer>
  );
}
