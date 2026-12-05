import { useEffect, useState } from "react";
import { Bar, Line, Doughnut } from "react-chartjs-2";
import { BarChart3, Activity, Gauge, MailCheck, FileText, Timer } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { MODULES } from "../components/modules";
import { PageHeader, Card, Select, ErrorBox, Empty } from "../components/ui";
import StatTile from "../components/StatTile";
import { baseOptions, isDark } from "../components/charts";

const COLORS = { coding: "#6366f1", mentor: "#3b82f6", email: "#22c55e", content: "#0ea5e9", projects: "#f97316" };

export default function Analytics() {
  const [days, setDays] = useState(7);
  const [s, setS] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/api/analytics/summary", { params: { days } }).then((r) => setS(r.data)).catch((e) => setError(errorMessage(e)));
  }, [days]);

  const dark = isDark();
  const modules = s ? Object.keys(s.by_module) : [];

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <PageHeader icon={BarChart3} title="Analytics Dashboard" subtitle="Usage stats, quality score, email success score and activity" color="text-violet-600 bg-violet-50 dark:bg-violet-950" />
        <div className="w-40"><Select value={days} onChange={(e) => setDays(+e.target.value)} options={[[7, "This week"], [30, "Last 30 days"], [90, "Last 90 days"]]} /></div>
      </div>
      <ErrorBox message={error} />
      {s && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            <StatTile label="Total requests" value={s.total_requests} icon={Activity} />
            <StatTile label="Avg code quality" value={s.code_quality_avg} suffix="/10" icon={Gauge} color="text-green-600" />
            <StatTile label="Email success score" value={s.email_success_avg} suffix="%" icon={MailCheck} color="text-amber-600" />
            <StatTile label="Content generated" value={s.content_generated} icon={FileText} color="text-sky-600" />
            <StatTile label="Avg response time" value={s.avg_response_sec} suffix="s" icon={Timer} color="text-violet-600" />
          </div>
          <div className="grid xl:grid-cols-3 gap-6">
            <Card title="Requests over time" className="xl:col-span-2">
              <div className="h-72">
                <Line options={baseOptions(dark)} data={{
                  labels: s.per_day.map((d) => d.label),
                  datasets: [{ data: s.per_day.map((d) => d.count), borderColor: "#6366f1", backgroundColor: "rgba(99,102,241,0.12)", fill: true, tension: 0.35, pointRadius: 3 }],
                }} />
              </div>
            </Card>
            <Card title="Usage by module">
              {modules.length ? (
                <div className="h-72">
                  <Doughnut options={{ responsive: true, maintainAspectRatio: false, cutout: "65%", plugins: { legend: { position: "bottom", labels: { color: dark ? "#cbd5e1" : "#334155", boxWidth: 12 } } } }}
                    data={{
                      labels: modules.map((m) => MODULES[m]?.title || m),
                      datasets: [{ data: modules.map((m) => s.by_module[m]), backgroundColor: modules.map((m) => COLORS[m] || "#94a3b8"), borderColor: dark ? "#0f172a" : "#fff", borderWidth: 2 }],
                    }} />
                </div>
              ) : <Empty icon={BarChart3} text="No usage in this period yet." />}
            </Card>
          </div>
          <Card title="Code quality trend (last 10 reviews)">
            {s.quality_trend.length ? (
              <div className="h-64">
                <Bar options={baseOptions(dark, { scales: { ...baseOptions(dark).scales, y: { ...baseOptions(dark).scales.y, max: 10 } } })}
                  data={{
                    labels: s.quality_trend.map((q) => new Date(q.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })),
                    datasets: [{ data: s.quality_trend.map((q) => q.score), backgroundColor: s.quality_trend.map((q) => q.score >= 8 ? "#22c55e" : q.score >= 5 ? "#f59e0b" : "#ef4444"), borderRadius: 6, maxBarThickness: 40 }],
                  }} />
              </div>
            ) : <Empty icon={Gauge} text="Run 'Find Bugs & Score' in the Coding Assistant to see your quality trend." />}
          </Card>
        </div>
      )}
    </div>
  );
}
