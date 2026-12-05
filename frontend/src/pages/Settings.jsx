import { useEffect, useState } from "react";
import { Settings as SettingsIcon, Save, Cpu } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { PageHeader, Card, Button, Field, Input, Select, ErrorBox, ThinkingToggle, Badge } from "../components/ui";

export default function Settings() {
  const { refresh } = useAuth();
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { api.get("/api/settings").then((r) => setS(r.data)).catch((e) => setError(errorMessage(e))); }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true); setMsg(""); setError("");
    try {
      await api.put("/api/settings", { name: s.name, role: s.role, model: s.model, thinking: s.thinking, tone: s.tone });
      await refresh();
      setMsg("Settings saved");
    } catch (err) { setError(errorMessage(err)); } finally { setSaving(false); }
  }

  if (!s) return <ErrorBox message={error} />;
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });

  return (
    <div className="max-w-2xl">
      <PageHeader icon={SettingsIcon} title="Settings" subtitle="Profile and AI preferences" color="text-slate-600 bg-slate-100 dark:bg-slate-800" />
      <form onSubmit={save} className="space-y-6">
        <Card title="Profile">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Name"><Input required minLength={2} value={s.name} onChange={set("name")} /></Field>
            <Field label="Role"><Select value={s.role} onChange={set("role")} options={["Developer", "Student", "Job Seeker", "Professional"]} /></Field>
          </div>
        </Card>
        <Card title="AI preferences" actions={<Badge color="green"><Cpu size={12} className="inline" /> {s.provider} · free</Badge>}>
          <div className="space-y-4">
            <Field label="Model">
              <Select value={s.model} onChange={set("model")}
                options={[["", `Default (${s.default_model})`], ...s.available_models.filter((m) => m !== s.default_model).map((m) => [m, m])]} />
            </Field>
            {s.available_models.length === 0 && <p className="text-xs text-amber-600">No local models found. Is Ollama running?</p>}
            <Field label="Default writing tone"><Select value={s.tone} onChange={set("tone")} options={["professional", "friendly", "confident", "formal", "casual"]} /></Field>
            <ThinkingToggle value={s.thinking} onChange={(v) => setS({ ...s, thinking: v })} />
            <p className="text-xs text-slate-500">Thinking mode shows the AI's step-by-step reasoning. It gives better answers but is slower.</p>
          </div>
        </Card>
        <ErrorBox message={error} />
        <div className="flex items-center gap-3">
          <Button type="submit" loading={saving}><Save size={16} /> Save settings</Button>
          {msg && <span className="text-sm text-green-600">{msg}</span>}
        </div>
      </form>
    </div>
  );
}
