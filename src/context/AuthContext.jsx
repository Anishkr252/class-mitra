import { createContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';

export const AuthContext = createContext(null);

const PROF_CLASS_KEY = 'prof_class_selected';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [classSelected, setClassSelected] = useState(() => sessionStorage.getItem(PROF_CLASS_KEY) === '1');

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getMe();
      setUser(data.user);
      setProfile(data.profile);
    } catch {
      setStoredToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const data = await api.login({ email, password });
    sessionStorage.removeItem(PROF_CLASS_KEY);
    setClassSelected(false);
    setStoredToken(data.token);
    setUser(data.user);
    setProfile(data.profile);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.register(payload);
    sessionStorage.removeItem(PROF_CLASS_KEY);
    setClassSelected(false);
    setStoredToken(data.token);
    setUser(data.user);
    setProfile(data.profile);
    return data.user;
  };

  const logout = () => {
    sessionStorage.removeItem(PROF_CLASS_KEY);
    setClassSelected(false);
    setStoredToken(null);
    setUser(null);
    setProfile(null);
  };

  const markClassSelected = () => {
    sessionStorage.setItem(PROF_CLASS_KEY, '1');
    setClassSelected(true);
  };

  const updateProfile = async (payload) => {
    const data = await api.updateProfile(payload);
    setUser(data.user);
    setProfile({
      ...(data.profile || {}),
      ...(payload.academicBatch !== undefined ? { academicBatch: payload.academicBatch } : {}),
      ...(payload.teachingSemester !== undefined ? { teachingSemester: Number(payload.teachingSemester) } : {}),
      ...(payload.semester !== undefined ? { semester: Number(payload.semester) } : {}),
    });
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        classSelected,
        markClassSelected,
        login,
        register,
        logout,
        updateProfile,
        refreshSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
