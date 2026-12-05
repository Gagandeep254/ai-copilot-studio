import { NavLink } from "react-router-dom";
import { LayoutDashboard, History, BarChart3, Settings, Bot, LogOut, Moon } from "lucide-react";
import { MODULES } from "./modules";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/", title: "Dashboard", icon: LayoutDashboard },
  ...Object.values(MODULES),
  { to: "/history", title: "History & Timeline", icon: History },
  { to: "/analytics", title: "Analytics", icon: BarChart3 },
  { to: "/settings", title: "Settings", icon: Settings },
];

export default function Sidebar({ dark, setDark }) {
  const { logout } = useAuth();
  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-300 flex flex-col h-screen sticky top-0">
      <div className="flex items-center gap-2 px-5 py-6 text-white font-semibold text-lg">
        <Bot size={26} className="text-indigo-400" /> AI Copilot Studio
      </div>
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {links.map(({ to, title, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${isActive ? "bg-indigo-600 text-white" : "hover:bg-slate-800"}`}>
            <Icon size={18} /> {title}
          </NavLink>
        ))}
        <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-slate-800">
          <LogOut size={18} /> Logout
        </button>
      </nav>
      <div className="px-5 py-5 flex items-center justify-between text-sm border-t border-slate-800">
        <span className="flex items-center gap-2"><Moon size={16} /> Dark Mode</span>
        <button onClick={() => setDark(!dark)} aria-label="Toggle dark mode"
          className={`w-11 h-6 rounded-full relative transition ${dark ? "bg-indigo-600" : "bg-slate-600"}`}>
          <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${dark ? "left-5" : "left-0.5"}`} />
        </button>
      </div>
    </aside>
  );
}
