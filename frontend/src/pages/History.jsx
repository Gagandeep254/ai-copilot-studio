import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { History as HistoryIcon, Trash2, GitCompare, RotateCcw, GitBranch } from "lucide-react";
import api, { errorMessage } from "../api/client";
import { MODULES } from "../components/modules";
import ActivityList from "../components/ActivityList";
import OutputView from "../components/OutputView";
import { PageHeader, Card, Button, Select, Badge, Empty, ErrorBox, CodeBlock } from "../components/ui";

const PAGE = 15;

function Timeline({ threadId }) {
  const nav = useNavigate();
  const [versions, setVersions] = useState([]);
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  const [diff, setDiff] = useState(null);

  useEffect(() => {
    api.get(`/api/history/thread/${threadId}`).then((r) => {
      const v = r.data.versions;
      setVersions(v); setA(Math.max(0, v.length - 2)); setB(v.length - 1); setDiff(null);
    });
  }, [threadId]);

  async function compare() {
    const { data } = await api.post("/api/history/compare", { old: versions[a].code, new: versions[b].code });
    setDiff(data);
  }

  if (!versions.length) return null;
  const opts = versions.map((v, i) => [i, `Version ${i + 1} · ${v.action}`]);
  const restoreId = versions[b]?.id.split(":")[0];

  return (
    <Card title="Code Evolution Timeline" actions={<Badge color="indigo"><GitBranch size={12} className="inline" /> {versions.length} versions</Badge>}>
      <ol className="relative border-l-2 border-indigo-200 dark:border-indigo-900 ml-3 space-y-4 mb-5">
        {versions.map((v, i) => (
          <li key={v.id} className="ml-5">
            <span className="absolute -left-[9px] w-4 h-4 rounded-full bg-indigo-600 border-2 border-white dark:border-slate-900" />
            <p className="text-sm font-medium">Version {i + 1} <span className="text-slate-400 font-normal">· {v.action}</span></p>
            <p className="text-xs text-slate-500">{new Date(v.created_at).toLocaleString()}
              {v.metrics?.quality_score != null && <> · quality {v.metrics.quality_score}/10</>}</p>
          </li>
        ))}
      </ol>
      {versions.length > 1 && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-44"><Select value={a} onChange={(e) => setA(+e.target.value)} options={opts} /></div>
          <span className="text-sm text-slate-400 pb-2">vs</span>
          <div className="w-44"><Select value={b} onChange={(e) => setB(+e.target.value)} options={opts} /></div>
          <Button variant="secondary" onClick={compare}><GitCompare size={16} /> Compare</Button>
          <Button variant="ghost" onClick={() => nav(`/coding?activity=${restoreId}`)}><RotateCcw size={16} /> Restore</Button>
        </div>
      )}
      {versions.length === 1 && <CodeBlock code={versions[0].code} title="Version 1" />}
      {diff && (
        <div className="mt-4">
          <p className="text-xs text-slate-500 mb-2">{diff.similarity}% similar</p>
          <pre className="text-[13px] bg-slate-950 rounded-lg p-3 overflow-auto max-h-96">
            {diff.lines.map((l, i) => (
              <div key={i} className={l.type === "added" ? "bg-green-900/50 text-green-300" : l.type === "removed" ? "bg-red-900/50 text-red-300" : "text-slate-400"}>
                {l.type === "added" ? "+ " : l.type === "removed" ? "- " : "  "}{l.text}
              </div>
            ))}
          </pre>
        </div>
      )}
    </Card>
  );
}

export default function History() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const [module, setModule] = useState("");
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const thread = params.get("thread") || selected?.thread_id;

  const load = useCallback(() => {
    api.get("/api/history", { params: { module: module || undefined, limit: PAGE, skip: page * PAGE } })
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .catch((e) => setError(errorMessage(e)));
  }, [module, page]);

  useEffect(load, [load]);

  useEffect(() => {
    const id = params.get("id");
    if (id) api.get(`/api/history/${id}`).then((r) => setSelected(r.data)).catch(() => {});
  }, [params]);

  async function select(a) {
    setParams({});
    const { data } = await api.get(`/api/history/${a.id}`);
    setSelected(data);
  }

  async function remove() {
    if (!confirm("Delete this item from history?")) return;
    await api.delete(`/api/history/${selected.id}`);
    setSelected(null); setParams({}); load();
  }

  const m = selected && MODULES[selected.module];

  return (
    <div>
      <PageHeader icon={HistoryIcon} title="History & Timeline" subtitle="Saved history, code evolution timeline and version comparison" color="text-teal-600 bg-teal-50 dark:bg-teal-950" />
      <ErrorBox message={error} />
      <div className="grid xl:grid-cols-5 gap-6">
        <Card title={`All activity (${total})`} className="xl:col-span-2"
          actions={<div className="w-40"><Select value={module} onChange={(e) => { setModule(e.target.value); setPage(0); }}
            options={[["", "All modules"], ...Object.entries(MODULES).map(([k, v]) => [k, v.title])]} /></div>}>
          <ActivityList items={items} onSelect={select} />
          {total > PAGE && (
            <div className="flex justify-between items-center mt-3 text-sm">
              <Button variant="ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-slate-500">{page + 1} / {Math.ceil(total / PAGE)}</span>
              <Button variant="ghost" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </Card>
        <div className="xl:col-span-3 space-y-6">
          {thread && <Timeline threadId={thread} />}
          {selected ? (
            <Card title={selected.title} actions={
              <div className="flex gap-2">
                {selected.module === "coding" && <Button variant="secondary" onClick={() => nav(`/coding?activity=${selected.id}`)}><RotateCcw size={16} /> Open</Button>}
                <Button variant="danger" onClick={remove} aria-label="Delete"><Trash2 size={16} /></Button>
              </div>}>
              <div className="flex flex-wrap gap-2 mb-4 text-xs">
                <Badge color="indigo">{m?.title}</Badge><Badge>{selected.action}</Badge>
                <Badge>{new Date(selected.created_at).toLocaleString()}</Badge>
                {selected.model && <Badge>{selected.model} · {(selected.duration_ms / 1000).toFixed(1)}s</Badge>}
              </div>
              <details className="mb-4"><summary className="text-sm font-medium cursor-pointer">Input</summary><div className="mt-2"><OutputView value={selected.input} /></div></details>
              <OutputView value={selected.output} />
            </Card>
          ) : !thread && <Card><Empty icon={HistoryIcon} text="Select an item to see the full result." /></Card>}
        </div>
      </div>
    </div>
  );
}
