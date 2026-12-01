import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { login as apiLogin, logout as apiLogout, me } from './api';

const AuthContext = createContext(null);

function normalizeUser(raw) {
  if (!raw) return null;
  return {
    ...raw,
    permissions: Array.isArray(raw.permissions) ? raw.permissions : []
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    me()
      .then((r) => {
        if (r.user) setUser(normalizeUser(r.user));
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const r = await apiLogin(email, password);
    if (r.user) {
      setUser(normalizeUser(r.user));
      return { ok: true, msg: r.msg };
    }
    return { ok: false, msg: r.msg || 'Error al iniciar sesión' };
  }

  async function logout() {
    await apiLogout();
    setUser(null);
  }

  // Recarga usuario/permisos desde /me (útil tras grant/revoke)
  async function refreshUser() {
    const r = await me();
    if (r.user) setUser(normalizeUser(r.user));
    return r.user || null;
  }

  // Permiso dinámico desde BD (Object_method), no por profile_id fijo
  const can = useCallback(
    (objectDe, methodDe) => {
      if (!user?.permissions?.length) return false;
      return user.permissions.includes(`${objectDe}_${methodDe}`);
    },
    [user]
  );

  const canWrite = useMemo(
    () =>
      can('Department', 'insertDepartment') ||
      can('Employee', 'insertEmployee') ||
      can('Payroll', 'insertPayroll') ||
      can('Loan', 'insertLoan') ||
      can('Concept', 'insertConcept') ||
      can('Position', 'insertPosition'),
    [can]
  );

  const isAdmin = useMemo(
    () => can('Permission', 'grantPermission') || can('Permission', 'revokePermission'),
    [can]
  );

  const value = useMemo(
    () => ({ user, loading, login, logout, refreshUser, can, canWrite, isAdmin }),
    [user, loading, can, canWrite, isAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
