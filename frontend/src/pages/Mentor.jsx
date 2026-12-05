import { useState } from "react";
import { GraduationCap, Lightbulb, ChevronRight, Send, Eye } from "lucide-react";
import useAI from "../hooks/useAI";
import { useAuth } from "../context/AuthContext";
import {
  PageHeader, Card, Button, Field, Input, Select, Textarea, ErrorBox, AILoading, CodeBlock,
  ThinkingToggle, ThinkingPanel, Meta, Empty,
} from "../components/ui";

export default function Mentor() {
  const { user } = useAuth();
  const [form, setForm] = useState({ problem: "Reverse a linked list", level: "beginner", language: "python" });
  const [thinking, setThinking] = useState(!!user.prefs?.thinking);
  const [lesson, setLesson] = useState(null);
  const [shown, setShown] = useState(1);
  const [hints, setHints] = useState({});
  const [showPartial, setShowPartial] = useState(false);
  const [showFinal, setShowFinal] = useState(false);
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState([]);
  const lessonAI = useAI();
  const askAI = useAI();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function start(e) {
    e.preventDefault();
    const data = await lessonAI.run("/api/mentor/start", { ...form, thinking });
    if (data) { setLesson(data); setShown(1); setHints({}); setShowPartial(false); setShowFinal(false); setChat([]); }
  }

  async function ask(e) {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setQuestion("");
    setChat((c) => [...c, { role: "you", text: q }]);
    const context = lesson ? `${lesson.data.concept}\n${lesson.data.steps.map((s) => s.title).join("; ")}` : "";
    const data = await askAI.run("/api/mentor/ask", { problem: form.problem, question: q, context, thinking: false });
    setChat((c) => [...c, { role: "mentor", text: data ? data.data.answer : askAI.error || "Sorry, try again." }]);
  }

  const steps = lesson?.data.steps || [];

  return (
    <div>
      <PageHeader icon={GraduationCap} title="Mentor Mode" subtitle="Step-by-step learning with hints, explanations and concept clarity" color="text-blue-600 bg-blue-50 dark:bg-blue-950" />
      <div className="grid xl:grid-cols-3 gap-6">
        <div className="space-y-6">
          <Card title="What do you want to learn?">
            <form onSubmit={start} className="space-y-4">
              <Field label="Problem or topic"><Textarea rows={3} required value={form.problem} onChange={set("problem")} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Level"><Select value={form.level} onChange={set("level")} options={["beginner", "intermediate", "advanced"]} /></Field>
                <Field label="Language"><Select value={form.language} onChange={set("language")} options={["python", "javascript", "java", "c++", "go"]} /></Field>
              </div>
              <ThinkingToggle value={thinking} onChange={setThinking} />
              <Button type="submit" loading={lessonAI.loading} className="w-full">Start lesson</Button>
            </form>
          </Card>
          <Card title="Ask your mentor">
            <div className="space-y-3 max-h-80 overflow-auto mb-3">
              {chat.length === 0 && <p className="text-sm text-slate-400">Stuck on a step? Ask anything.</p>}
              {chat.map((m, i) => (
                <div key={i} className={`text-sm rounded-lg p-3 whitespace-pre-wrap ${m.role === "you" ? "bg-indigo-50 dark:bg-indigo-950 ml-6" : "bg-slate-100 dark:bg-slate-800 mr-6"}`}>{m.text}</div>
              ))}
              {askAI.loading && <p className="text-xs text-slate-400">Mentor is typing… {askAI.elapsed}s</p>}
            </div>
            <form onSubmit={ask} className="flex gap-2">
              <Input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Why do we need a prev pointer?" />
              <Button type="submit" loading={askAI.loading} aria-label="Send"><Send size={16} /></Button>
            </form>
          </Card>
        </div>

        <Card title="Your lesson" className="xl:col-span-2">
          <ErrorBox message={lessonAI.error} />
          {lessonAI.loading ? <AILoading elapsed={lessonAI.elapsed} text="Preparing your lesson" /> : !lesson ? (
            !lessonAI.error && <Empty icon={GraduationCap} text="Enter a problem and start a lesson." />
          ) : (
            <div className="space-y-5">
              <ThinkingPanel thinking={lesson.thinking} />
              <div className="rounded-lg bg-blue-50 dark:bg-blue-950/50 p-4 text-sm"><b>Key concept:</b> {lesson.data.concept}</div>
              <ol className="space-y-3">
                {steps.slice(0, shown).map((s, i) => (
                  <li key={i} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
                    <p className="font-medium flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">{i + 1}</span>{s.title}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 whitespace-pre-wrap">{s.explanation}</p>
                    {hints[i] ? (
                      <p className="text-sm mt-2 text-amber-700 dark:text-amber-300 flex gap-2"><Lightbulb size={16} className="shrink-0" />{s.hint}</p>
                    ) : (
                      <button onClick={() => setHints({ ...hints, [i]: true })} className="text-xs text-amber-600 mt-2 flex items-center gap-1"><Lightbulb size={14} /> Show hint</button>
                    )}
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap gap-2">
                {shown < steps.length && <Button onClick={() => setShown(shown + 1)}>Next step <ChevronRight size={16} /></Button>}
                {lesson.data.partial_code && <Button variant="secondary" onClick={() => setShowPartial(!showPartial)}><Eye size={16} /> Partial code</Button>}
                {shown >= steps.length && lesson.data.final_code && <Button variant="secondary" onClick={() => setShowFinal(!showFinal)}><Eye size={16} /> Final solution</Button>}
              </div>
              {showPartial && <CodeBlock code={lesson.data.partial_code} title="Starter code (fill the TODOs)" />}
              {showFinal && <CodeBlock code={lesson.data.final_code} title="Final solution" />}
              {shown >= steps.length && lesson.data.practice && (
                <div className="rounded-lg bg-green-50 dark:bg-green-950/50 p-4 text-sm"><b>Practice:</b> {lesson.data.practice}</div>
              )}
              <Meta res={lesson} />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
