import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Line } from "react-chartjs-2";
import { ArrowRight, Activity, Gauge, MailCheck, FileText } from "lucide-react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { MODULES } from "../components/modules";
import { Card, Badge } from "../components/ui";
import StatTile from "../components/StatTile";
import ActivityList from "../components/ActivityList";
import { baseOptions, isDark } from "../components/charts";

export default function Dashboard() {
  const { user } = useAuth();
  const [recent, setRecent] = useState(null);
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api.get("/api/history", { params: { limit: 5 } }).then((r) => setRecent(r.data.items)).catch(() => setRecent([]));
    api.get("/api/analytics/summary").then((r) => setStats(r.data)).catch(() => {});
    api.get("/api/health").then((r) => setHealth(r.data)).catch(() => setHealth(null));
  }, []);

  const chart = stats && {
    labels: stats.per_day.map((d) => d.label),
    datasets: [{
      data: stats.per_day.map((d) => d.count), borderColor: "#6366f1", backgroundColor: "rgba(99,102,241,0.12)",
      fill: true, tension: 0.35, pointRadius: 4, pointBackgroundColor: "#6366f1",
    }],
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Welcome back, {user.name.split(" ")[0]}! 👋</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">What would you like to do today?</p>
        </div>
        {health && (
          <div className="flex gap-2 text-xs">
            <Badge color={health.ai_ready ? "green" : "red"}>AI: {health.model} {health.ai_ready ? "ready" : "not available"}</Badge>
            <Badge color={health.mongodb === "connected" ? "green" : "red"}>MongoDB {health.mongodb}</Badge>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {Object.values(MODULES).map(({ to, title, icon: Icon, color, desc }) => (
          <Link key={to} to={to}
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:shadow-md hover:-translate-y-0.5 transition flex flex-col items-center text-center gap-3">
            <div className={`p-3 rounded-xl ${color}`}><Icon size={28} /></div>
            <span className="font-medium text-sm">{title}</span>
            <span className="text-xs text-slate-500 hidden md:block">{desc}</span>
            <span className="text-xs text-indigo-600 flex items-center gap-1 group-hover:gap-2 transition-all">Open <ArrowRight size={14} /></span>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <Card title="Recent Activity" className="lg:col-span-2"
          actions={<Link to="/history" className="text-xs text-indigo-600">View all</Link>}>
          {recent === null ? <p className="text-sm text-slate-400">Loading…</p> : <ActivityList items={recent} />}
        </Card>
        <Card title="Analytics Overview" className="lg:col-span-3"
          actions={<Link to="/analytics" className="text-xs text-indigo-600">Details</Link>}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatTile label="Requests (7d)" value={stats?.total_requests} icon={Activity} />
            <StatTile label="Code Quality" value={stats?.code_quality_avg} suffix="/10" icon={Gauge} color="text-green-600" />
            <StatTile label="Email Success" value={stats?.email_success_avg} suffix="%" icon={MailCheck} color="text-amber-600" />
            <StatTile label="Content" value={stats?.content_generated} icon={FileText} color="text-sky-600" />
          </div>
          <p className="text-sm font-medium mt-5 mb-2">Requests over time</p>
          <div className="h-48">{chart && <Line data={chart} options={baseOptions(isDark())} />}</div>
        </Card>
      </div>
    </div>
  );
}
