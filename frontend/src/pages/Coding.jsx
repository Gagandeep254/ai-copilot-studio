import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Code2, Bug, Wrench, FlaskConical, BookOpen, GitBranch, ArrowDownToLine } from "lucide-react";
import api from "../api/client";
import useAI from "../hooks/useAI";
import { useAuth } from "../context/AuthContext";
import {
  PageHeader, Card, Button, Select, Textarea, ErrorBox, AILoading, CodeBlock, ThinkingToggle,
  ThinkingPanel, Meta, Badge, Empty,
} from "../components/ui";

const LANGS = ["python", "javascript", "typescript", "java", "c++", "c#", "go", "rust", "php", "sql"];
const MODES = [
  { id: "analyze", label: "Find Bugs & Score", icon: Bug },
  { id: "fix", label: "Fix Code", icon: Wrench },
  { id: "tests", label: "Generate Tests", icon: FlaskConical },
  { id: "explain", label: "Explain", icon: BookOpen },
];
const SAMPLE = `def binary_search(arr, target):
    low, high = 0, len(arr)
    while low < high:
        mid = (low + high) / 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid
        else:
            high = mid - 1
    return -1`;

const sevColor = { high: "red", medium: "amber", low: "slate" };

function scoreColor(s) { return s >= 8 ? "text-green-600" : s >= 5 ? "text-amber-600" : "text-red-600"; }

function Result({ mode, data, onApply }) {
  if (mode === "analyze") return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <div className={`text-4xl font-bold ${scoreColor(data.quality_score)}`}>{data.quality_score}<span className="text-lg text-slate-400">/10</span></div>
        <p className="text-sm text-slate-600 dark:text-slate-300">{data.summary}</p>
      </div>
      <div>
        <h3 className="font-medium text-sm mb-2">Bugs found ({data.bugs.length})</h3>
        {data.bugs.length === 0 ? <p className="text-sm text-green-600">No bugs found 🎉</p> : (
          <ul className="space-y-2">
            {data.bugs.map((b, i) => (
              <li key={i} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-sm">
                <div className="flex items-center gap-2 mb-1">
                  <Badge color={sevColor[b.severity] || "slate"}>{b.severity || "info"}</Badge>
                  {b.line != null && <span className="text-xs text-slate-500">Line {b.line}</span>}
                </div>
                <p className="font-medium">{b.issue}</p>
                <p className="text-slate-500 mt-1">💡 {b.suggestion}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      {data.improvements?.length > 0 && (
        <div>
          <h3 className="font-medium text-sm mb-2">Improvements</h3>
          <ul className="list-disc pl-5 text-sm space-y-1 text-slate-600 dark:text-slate-300">{data.improvements.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      )}
    </div>
  );
  if (mode === "fix") return (
    <div className="space-y-4">
      {data.explanation && <p className="text-sm text-slate-600 dark:text-slate-300">{data.explanation}</p>}
      {data.changes?.length > 0 && <ul className="list-disc pl-5 text-sm space-y-1">{data.changes.map((x, i) => <li key={i}>{x}</li>)}</ul>}
      <CodeBlock code={data.fixed_code} title="Fixed code" />
      <Button variant="secondary" onClick={onApply}><ArrowDownToLine size={16} /> Use fixed code in editor</Button>
    </div>
  );
  if (mode === "tests") return (
    <div className="space-y-4">
      <Badge color="indigo">{data.framework}</Badge>
      {data.cases?.length > 0 && <ul className="list-disc pl-5 text-sm space-y-1">{data.cases.map((x, i) => <li key={i}>{x}</li>)}</ul>}
      <CodeBlock code={data.test_code} title="Test file" />
    </div>
  );
  return (
    <div className="space-y-4 text-sm">
      <div><h3 className="font-medium mb-1">What it does</h3><p className="whitespace-pre-wrap text-slate-600 dark:text-slate-300">{data.explanation}</p></div>
      <div><h3 className="font-medium mb-1">Approach</h3><p className="whitespace-pre-wrap text-slate-600 dark:text-slate-300">{data.approach}</p></div>
      <div><h3 className="font-medium mb-1">Complexity</h3><p className="text-slate-600 dark:text-slate-300">{data.complexity}</p></div>
    </div>
  );
}

export default function Coding() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [code, setCode] = useState(SAMPLE);
  const [language, setLanguage] = useState("python");
  const [thinking, setThinking] = useState(!!user.prefs?.thinking);
  const [threadId, setThreadId] = useState(null);
  const [res, setRes] = useState(null);
  const [lastMode, setLastMode] = useState("analyze");
  const { run, loading, error, elapsed } = useAI();

  useEffect(() => {
    const id = params.get("activity");
    if (!id) return;
    api.get(`/api/history/${id}`).then(({ data }) => {
      setCode(data.code || data.input?.code || "");
      setLanguage(data.input?.language || "python");
      setThreadId(data.thread_id);
    });
  }, [params]);

  async function go(mode) {
    setLastMode(mode);
    const data = await run("/api/coding/run", { code, language, mode, thinking, thread_id: threadId });
    if (data) { setRes({ ...data, mode }); setThreadId(data.thread_id); }
  }

  return (
    <div>
      <PageHeader icon={Code2} title="Coding Assistant" subtitle="Bug finder, code fixer, quality analyzer and test case generator" />
      <div className="grid xl:grid-cols-2 gap-6">
        <Card title="Your code" actions={
          <div className="flex items-center gap-3">
            {threadId && <Link to={`/history?thread=${threadId}`} className="text-xs text-indigo-600 flex items-center gap-1"><GitBranch size={14} />Versions</Link>}
            <div className="w-36"><Select value={language} onChange={(e) => setLanguage(e.target.value)} options={LANGS} /></div>
          </div>}>
          <Textarea mono rows={20} value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} placeholder="Paste your code here..." />
          <div className="flex flex-wrap items-center gap-2 mt-4">
            {MODES.map(({ id, label, icon: Icon }) => (
              <Button key={id} variant={id === "analyze" ? "primary" : "secondary"} disabled={!code.trim() || loading} onClick={() => go(id)}>
                <Icon size={16} /> {label}
              </Button>
            ))}
          </div>
          <div className="flex items-center justify-between mt-4">
            <ThinkingToggle value={thinking} onChange={setThinking} />
            {threadId && <Button variant="ghost" onClick={() => { setThreadId(null); setRes(null); }}>New session</Button>}
          </div>
        </Card>
        <Card title="AI result">
          <ErrorBox message={error} />
          {loading ? <AILoading elapsed={elapsed} text={`Running ${lastMode}`} /> : res ? (
            <div className="space-y-4">
              <ThinkingPanel thinking={res.thinking} />
              <Result mode={res.mode} data={res.data} onApply={() => setCode(res.data.fixed_code)} />
              <Meta res={res} />
            </div>
          ) : !error && <Empty icon={Code2} text="Paste code and pick an action. Results appear here." />}
        </Card>
      </div>
    </div>
  );
}
