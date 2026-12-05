import { CodeBlock } from "./ui";

const CODE_KEYS = ["fixed_code", "test_code", "partial_code", "final_code", "content", "folder_structure"];
const pretty = (k) => k.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Generic, readable view of any saved AI output. */
export default function OutputView({ value, name }) {
  if (value == null || value === "") return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    if (name && CODE_KEYS.includes(name)) return <CodeBlock code={String(value)} title={pretty(name)} />;
    return <p className="text-sm whitespace-pre-wrap text-slate-600 dark:text-slate-300">{String(value)}</p>;
  }
  if (Array.isArray(value)) {
    if (value.every((v) => typeof v !== "object")) {
      return <ul className="list-disc pl-5 text-sm space-y-1 text-slate-600 dark:text-slate-300">{value.map((v, i) => <li key={i}>{String(v)}</li>)}</ul>;
    }
    return <div className="space-y-2">{value.map((v, i) => (
      <div key={i} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3"><OutputView value={v} /></div>
    ))}</div>;
  }
  return (
    <div className="space-y-3">
      {Object.entries(value).map(([k, v]) => (
        <div key={k}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">{pretty(k)}</p>
          <OutputView value={v} name={k} />
        </div>
      ))}
    </div>
  );
}
