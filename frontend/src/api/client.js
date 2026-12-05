import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes("/auth/")) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export function errorMessage(err) {
  const d = err?.response?.data?.detail;
  if (Array.isArray(d)) return d.map((x) => `${x.loc?.at(-1)}: ${x.msg}`).join(", ");
  if (typeof d === "string") return d;
  if (err?.code === "ERR_NETWORK") return "Cannot reach the backend. Is it running on port 8000?";
  return err?.message || "Something went wrong";
}

export default api;
