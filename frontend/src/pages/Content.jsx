import { useState } from "react";
import { Megaphone, Sparkles } from "lucide-react";
import useAI from "../hooks/useAI";
import { useAuth } from "../context/AuthContext";
import {
  PageHeader, Card, Button, Field, Input, Select, Textarea, ErrorBox, AILoading, CopyButton,
  ThinkingToggle, ThinkingPanel, Meta, Badge, Empty,
} from "../components/ui";

const PLATFORMS = [["linkedin", "LinkedIn Post"], ["twitter", "Twitter / X Thread"], ["email_draft", "Email / Newsletter Draft"]];

export default function Content() {
  const { user } = useAuth();
  const [form, setForm] = useState({ platform: "linkedin", topic: "AI in Software Development", audience: "software developers and recruiters", tone: user.prefs?.tone || "professional", draft: "" });
  const [thinking, setThinking] = useState(!!user.prefs?.thinking);
  const [res, setRes] = useState(null);
  const { run, loading, error, elapsed } = useAI();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const d = await run("/api/content/generate", { ...form, thinking });
    if (d) setRes(d);
  }

  const full = res ? `${res.data.post}\n\n${(res.data.hashtags || []).join(" ")}` : "";

  return (
    <div>
      <PageHeader icon={Megaphone} title="LinkedIn & Content Generator" subtitle="LinkedIn posts, Twitter threads and email drafts, personalised with memory" color="text-sky-600 bg-sky-50 dark:bg-sky-950" />
      <div className="grid xl:grid-cols-3 gap-6">
        <Card title="Content details">
          <form onSubmit={submit} className="space-y-4">
            <Field label="Platform"><Select value={form.platform} onChange={set("platform")} options={PLATFORMS} /></Field>
            <Field label="Topic"><Input required value={form.topic} onChange={set("topic")} /></Field>
            <Field label="Audience"><Input value={form.audience} onChange={set("audience")} /></Field>
            <Field label="Tone"><Select value={form.tone} onChange={set("tone")} options={["professional", "inspiring", "storytelling", "casual", "witty"]} /></Field>
            <Field label="Your draft (optional, to improve)"><Textarea rows={4} value={form.draft} onChange={set("draft")} placeholder="Paste a draft and the AI will improve it" /></Field>
            <ThinkingToggle value={thinking} onChange={setThinking} />
            <Button type="submit" loading={loading} className="w-full"><Sparkles size={16} /> {form.draft.trim() ? "Improve draft" : "Generate"}</Button>
          </form>
        </Card>
        <Card title="Preview" className="xl:col-span-2" actions={res && <CopyButton text={full} label="Copy post" />}>
          <ErrorBox message={error} />
          {loading ? <AILoading elapsed={elapsed} text="Writing your content" /> : res ? (
            <div className="space-y-4">
              <ThinkingPanel thinking={res.thinking} />
              {res.memory_used > 0 && <Badge color="indigo">Matched your voice from {res.memory_used} past posts</Badge>}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-semibold">{user.name[0]}</div>
                  <div><p className="text-sm font-semibold">{user.name}</p><p className="text-xs text-slate-500">{user.role}</p></div>
                </div>
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{res.data.post}</p>
                {res.data.hashtags?.length > 0 && <p className="text-sm text-sky-600 mt-4">{res.data.hashtags.join(" ")}</p>}
              </div>
              {res.data.improvement_tips?.length > 0 && (
                <div><h3 className="text-sm font-medium mb-1">How to make it better</h3><ul className="list-disc pl-5 text-sm space-y-1 text-slate-600 dark:text-slate-300">{res.data.improvement_tips.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
              )}
              <Meta res={res} />
            </div>
          ) : !error && <Empty icon={Megaphone} text="Pick a platform and topic to generate content." />}
        </Card>
      </div>
    </div>
  );
}
