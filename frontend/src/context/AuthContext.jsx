import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("token")) { setReady(true); return; }
    api.get("/api/auth/me").then((r) => setUser(r.data)).catch(() => localStorage.removeItem("token"))
      .finally(() => setReady(true));
  }, []);

  async function auth(path, body) {
    const { data } = await api.post(`/api/auth/${path}`, body);
    localStorage.setItem("token", data.token);
    setUser(data.user);
  }

  const value = {
    user, ready, setUser,
    login: (email, password) => auth("login", { email, password }),
    signup: (body) => auth("signup", body),
    logout: () => { localStorage.removeItem("token"); setUser(null); },
    refresh: () => api.get("/api/auth/me").then((r) => setUser(r.data)),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
