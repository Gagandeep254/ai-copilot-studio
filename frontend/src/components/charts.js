import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement,
  ArcElement, Tooltip, Legend, Filler,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

export function baseOptions(dark, extra = {}) {
  const grid = dark ? "rgba(148,163,184,0.15)" : "rgba(15,23,42,0.06)";
  const tick = dark ? "#94a3b8" : "#64748b";
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { color: tick } },
      y: { beginAtZero: true, grid: { color: grid }, ticks: { color: tick, precision: 0 } },
    },
    ...extra,
  };
}

export const isDark = () => document.documentElement.classList.contains("dark");
