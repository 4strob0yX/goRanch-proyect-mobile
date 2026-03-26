import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { setToken, removeToken, getToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [conductor, setConductor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const data = await api.get('/auth/me');
      setUser(data.usuario);
      if (data.conductor) setConductor(data.conductor);
    } catch (e) {
      await removeToken();
    } finally {
      setLoading(false);
    }
  }

  async function login(email, password) {
    const data = await api.post('/auth/login', { email, password });
    await setToken(data.token);
    setUser(data.usuario);
    setConductor(null);
    return data.usuario;
  }

  async function loginConductor(email, password) {
    const data = await api.post('/auth/login-conductor', { email, password });
    await setToken(data.token);
    setUser(data.usuario);
    setConductor(data.conductor);
    return data;
  }

  async function register(nombre, email, telefono, password) {
    const data = await api.post('/auth/register', { nombre, email, telefono, password });
    await setToken(data.token);
    setUser(data.usuario);
    setConductor(null);
    return data.usuario;
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch (e) {}
    await removeToken();
    setUser(null);
    setConductor(null);
  }

  return (
    <AuthContext.Provider value={{ user, conductor, setConductor, loading, login, loginConductor, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
