import { useEffect, useRef, useState } from "react";
import api, { errorMessage } from "../api/client";

/** POST to an AI endpoint with loading, elapsed-time and error state. */
export default function useAI() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);

  async function run(url, body) {
    setLoading(true);
    setError("");
    setElapsed(0);
    const t0 = Date.now();
    timer.current = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 500);
    try {
      const { data } = await api.post(url, body);
      return data;
    } catch (e) {
      setError(errorMessage(e));
      return null;
    } finally {
      clearInterval(timer.current);
      setLoading(false);
    }
  }

  return { run, loading, error, elapsed, setError };
}
