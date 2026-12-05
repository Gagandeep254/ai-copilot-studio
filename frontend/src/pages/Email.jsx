import { useState } from "react";
import { Mail, Send, Reply, Sparkles } from "lucide-react";
import useAI from "../hooks/useAI";
import { useAuth } from "../context/AuthContext";
import {
  PageHeader, Card, Button, Field, Input, Select, Textarea, ErrorBox, AILoading, CopyButton,
  ThinkingToggle, ThinkingPanel, Meta, Badge, Empty,
} from "../components/ui";

const TONES = ["professional", "friendly", "confident", "formal", "casual"];

function Variant({ label, v, onSimulate }) {
  const full = `Subject: ${v?.subject}\n\n${v?.body}`;
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <Badge color={label === "A" ? "indigo" : "green"}>Variant {label}</Badge>
        <CopyButton text={full} />
      </div>
      <p className="text-sm font-semibold">{v?.subject}</p>
      <p className="text-sm whitespace-pre-wrap mt-2 text-slate-600 dark:text-slate-300 flex-1">{v?.body}</p>
      <Button variant="secondary" className="mt-4" onClick={() => onSimulate(full)}><Reply size={16} /> Simulate reply</Button>
    </div>
  );
}

export default function Email() {
  const { user } = useAuth();
  const [tab, setTab] = useState("generate");
  const [thinking, setThinking] = useState(!!user.prefs?.thinking);
  const [gen, setGen] = useState({ purpose: "Apply for a junior software developer role", recipient: "Hiring Manager at TechCorp", context: "", tone: user.prefs?.tone || "professional" });
  const [sim, setSim] = useState({ email: "", persona: "busy hiring manager at a tech company", scenario: "realistic" });
  const [genRes, setGenRes] = useState(null);
  const [simRes, setSimRes] = useState(null);
  const genAI = useAI();
  const simAI = useAI();

  async function generate(e) {
    e.preventDefault();
    const d = await genAI.run("/api/email/generate", { ...gen, thinking });
    if (d) setGenRes(d);
  }

  async function simulate(e) {
    e?.preventDefault();
    const d = await simAI.run("/api/email/simulate", { ...sim, thinking });
    if (d) setSimRes(d);
  }

  function toSimulator(text) { setSim({ ...sim, email: text }); setSimRes(null); setTab("simulate"); }

  const sentimentColor = { positive: "green", negative: "red", neutral: "amber" };
  const tabs = [["generate", "Cold Email Generator", Sparkles], ["simulate", "Reply Simulator", Reply]];

  return (
    <div>
      <PageHeader icon={Mail} title="Email Simulator" subtitle="Cold email generator, reply simulator, follow-up suggestions and A/B testing" color="text-green-600 bg-green-50 dark:bg-green-950" />
      <div className="flex gap-2 mb-6">
        {tabs.map(([id, label, Icon]) => (
          <Button key={id} variant={tab === id ? "primary" : "secondary"} onClick={() => setTab(id)}><Icon size={16} />{label}</Button>
        ))}
      </div>

      {tab === "generate" ? (
        <div className="grid xl:grid-cols-3 gap-6">
          <Card title="Email details">
            <form onSubmit={generate} className="space-y-4">
              <Field label="Purpose"><Textarea rows={2} required value={gen.purpose} onChange={(e) => setGen({ ...gen, purpose: e.target.value })} /></Field>
              <Field label="Recipient"><Input value={gen.recipient} onChange={(e) => setGen({ ...gen, recipient: e.target.value })} /></Field>
              <Field label="About you / extra context"><Textarea rows={3} value={gen.context} placeholder="Skills, projects, why this company..." onChange={(e) => setGen({ ...gen, context: e.target.value })} /></Field>
              <Field label="Tone"><Select value={gen.tone} onChange={(e) => setGen({ ...gen, tone: e.target.value })} options={TONES} /></Field>
              <ThinkingToggle value={thinking} onChange={setThinking} />
              <Button type="submit" loading={genAI.loading} className="w-full"><Send size={16} /> Generate A/B emails</Button>
            </form>
          </Card>
          <Card title="Generated emails" className="xl:col-span-2">
            <ErrorBox message={genAI.error} />
            {genAI.loading ? <AILoading elapsed={genAI.elapsed} text="Writing your emails" /> : genRes ? (
              <div className="space-y-4">
                <ThinkingPanel thinking={genRes.thinking} />
                {genRes.memory_used > 0 && <Badge color="indigo">Personalised using {genRes.memory_used} of your past emails</Badge>}
                <div className="grid md:grid-cols-2 gap-4">
                  <Variant label="A" v={genRes.data.variant_a} onSimulate={toSimulator} />
                  <Variant label="B" v={genRes.data.variant_b} onSimulate={toSimulator} />
                </div>
                {genRes.data.tips?.length > 0 && (
                  <div><h3 className="text-sm font-medium mb-1">Tips</h3><ul className="list-disc pl-5 text-sm space-y-1 text-slate-600 dark:text-slate-300">{genRes.data.tips.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
                )}
                <Meta res={genRes} />
              </div>
            ) : !genAI.error && <Empty icon={Mail} text="Fill the details to generate two email variants for A/B testing." />}
          </Card>
        </div>
      ) : (
        <div className="grid xl:grid-cols-3 gap-6">
          <Card title="Your email">
            <form onSubmit={simulate} className="space-y-4">
              <Field label="Email to test"><Textarea rows={9} required minLength={10} value={sim.email} onChange={(e) => setSim({ ...sim, email: e.target.value })} placeholder="Paste the email you want to send..." /></Field>
              <Field label="Recipient persona"><Input value={sim.persona} onChange={(e) => setSim({ ...sim, persona: e.target.value })} /></Field>
              <Field label="Reply scenario"><Select value={sim.scenario} onChange={(e) => setSim({ ...sim, scenario: e.target.value })} options={[["realistic", "Realistic"], ["positive", "Positive"], ["negative", "Negative"], ["neutral", "Neutral"]]} /></Field>
              <ThinkingToggle value={thinking} onChange={setThinking} />
              <Button type="submit" loading={simAI.loading} className="w-full"><Reply size={16} /> Simulate reply</Button>
            </form>
          </Card>
          <Card title="Simulated reply" className="xl:col-span-2">
            <ErrorBox message={simAI.error} />
            {simAI.loading ? <AILoading elapsed={simAI.elapsed} text="The recipient is reading your email" /> : simRes ? (
              <div className="space-y-5">
                <ThinkingPanel thinking={simRes.thinking} />
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-xs text-slate-500">Success score</p>
                    <p className={`text-3xl font-bold ${simRes.data.success_score >= 70 ? "text-green-600" : simRes.data.success_score >= 40 ? "text-amber-600" : "text-red-600"}`}>{simRes.data.success_score}%</p>
                  </div>
                  <div><p className="text-xs text-slate-500 mb-1">Sentiment</p><Badge color={sentimentColor[simRes.data.sentiment] || "slate"}>{simRes.data.sentiment}</Badge></div>
                </div>
                <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-4 text-sm whitespace-pre-wrap">{simRes.data.reply}</div>
                <div><h3 className="text-sm font-medium mb-1">Analysis</h3><p className="text-sm text-slate-600 dark:text-slate-300">{simRes.data.analysis}</p></div>
                {simRes.data.follow_up_suggestions?.length > 0 && (
                  <div><h3 className="text-sm font-medium mb-1">Follow-up suggestions</h3><ul className="list-disc pl-5 text-sm space-y-1 text-slate-600 dark:text-slate-300">{simRes.data.follow_up_suggestions.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
                )}
                <Meta res={simRes} />
              </div>
            ) : !simAI.error && <Empty icon={Reply} text="See how a real recipient might respond before you hit send." />}
          </Card>
        </div>
      )}
    </div>
  );
}
