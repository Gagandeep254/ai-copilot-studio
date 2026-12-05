import { useState } from "react";
import { FolderKanban, Download, FileCode, Hammer } from "lucide-react";
import api, { errorMessage } from "../api/client";
import useAI from "../hooks/useAI";
import { useAuth } from "../context/AuthContext";
import {
  PageHeader, Card, Button, Field, Input, Select, Textarea, ErrorBox, AILoading, CodeBlock,
  ThinkingToggle, ThinkingPanel, Meta, Badge, Empty,
} from "../components/ui";

export default function Projects() {
  const { user } = useAuth();
  const [form, setForm] = useState({ idea: "Calculator app with history", stack: "React + Vite", level: "beginner" });
  const [thinking, setThinking] = useState(!!user.prefs?.thinking);
  const [res, setRes] = useState(null);
  const [file, setFile] = useState(0);
  const [dlError, setDlError] = useState("");
  const { run, loading, error, elapsed } = useAI();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const d = await run("/api/projects/generate", { ...form, thinking });
    if (d) { setRes(d); setFile(0); }
  }

  async function download() {
    setDlError("");
    try {
      const r = await api.get(`/api/projects/${res.activity_id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(r.data);
      const a = Object.assign(document.createElement("a"), { href: url, download: `${res.data.project_name || "project"}.zip` });
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setDlError(errorMessage(e)); }
  }

  const d = res?.data;
  return (
    <div>
      <PageHeader icon={FolderKanban} title="Project Builder" subtitle="Generate project structure, files, code and a step-by-step guide" color="text-orange-600 bg-orange-50 dark:bg-orange-950" />
      <div className="grid xl:grid-cols-3 gap-6">
        <Card title="Your project idea">
          <form onSubmit={submit} className="space-y-4">
            <Field label="Idea"><Textarea rows={4} required value={form.idea} onChange={set("idea")} /></Field>
            <Field label="Tech stack"><Input value={form.stack} onChange={set("stack")} placeholder="e.g. FastAPI + React, Flask, Node + Express" /></Field>
            <Field label="Your level"><Select value={form.level} onChange={set("level")} options={["beginner", "intermediate", "advanced"]} /></Field>
            <ThinkingToggle value={thinking} onChange={setThinking} />
            <Button type="submit" loading={loading} className="w-full"><Hammer size={16} /> Build project</Button>
          </form>
        </Card>
        <Card title="Generated project" className="xl:col-span-2"
          actions={d && <Button variant="secondary" onClick={download}><Download size={16} /> Download ZIP</Button>}>
          <ErrorBox message={error || dlError} />
          {loading ? <AILoading elapsed={elapsed} text="Designing your project" /> : d ? (
            <div className="space-y-5">
              <ThinkingPanel thinking={res.thinking} />
              <div>
                <h3 className="text-lg font-semibold">{d.project_name}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{d.description}</p>
                <div className="flex flex-wrap gap-2 mt-3">{(d.tech_stack || []).map((t) => <Badge key={t} color="indigo">{t}</Badge>)}</div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div><h4 className="text-sm font-medium mb-2">Folder structure</h4><pre className="text-xs bg-slate-100 dark:bg-slate-800 rounded-lg p-3 overflow-auto max-h-64">{d.folder_structure}</pre></div>
                <div>
                  <h4 className="text-sm font-medium mb-2">Steps</h4>
                  <ol className="list-decimal pl-5 text-sm space-y-1 text-slate-600 dark:text-slate-300">{(d.steps || []).map((s, i) => <li key={i}>{s}</li>)}</ol>
                </div>
              </div>
              {d.files?.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Files</h4>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {d.files.map((f, i) => (
                      <button key={f.path} onClick={() => setFile(i)}
                        className={`text-xs px-2.5 py-1 rounded-md flex items-center gap-1 ${i === file ? "bg-orange-600 text-white" : "bg-slate-100 dark:bg-slate-800"}`}>
                        <FileCode size={13} />{f.path}
                      </button>
                    ))}
                  </div>
                  <CodeBlock code={d.files[file]?.content} title={d.files[file]?.path} />
                </div>
              )}
              <Meta res={res} />
            </div>
          ) : !error && <Empty icon={FolderKanban} text="Describe an idea and get a ready-to-run starter project." />}
        </Card>
      </div>
    </div>
  );
}
