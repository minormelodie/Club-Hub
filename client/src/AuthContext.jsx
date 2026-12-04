// client/src/AuthContext.jsx
// Keeps track of who is logged in, and shares login/logout with every page.
import { createContext, useContext, useState } from 'react';
import { api, setToken, getToken } from './api';

const AuthContext = createContext(null);

function loadUser() {
  try {
    return getToken() ? JSON.parse(localStorage.getItem('user')) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  async function authenticate(path, body) {
    const result = await api(path, { method: 'POST', body });
    setToken(result.token);
    localStorage.setItem('user', JSON.stringify(result.user));
    setUser(result.user);
  }

  const value = {
    user,
    login: (email, password) => authenticate('/api/auth/login', { email, password }),
    register: (name, email, password) => authenticate('/api/auth/register', { name, email, password }),
    logout() {
      setToken(null);
      localStorage.removeItem('user');
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}