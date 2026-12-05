import { useState } from "react";
import { Check, Copy, Loader2, AlertCircle, Brain, ChevronDown } from "lucide-react";

export function PageHeader({ icon: Icon, title, subtitle, color = "text-indigo-600 bg-indigo-50 dark:bg-indigo-950" }) {
  return (
    <div className="flex items-center gap-4 mb-6">
      {Icon && <div className={`p-3 rounded-xl ${color}`}><Icon size={26} /></div>}
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

export function Card({ title, actions, children, className = "" }) {
  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between mb-4 gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

export function Button({ children, variant = "primary", loading, className = "", ...props }) {
  const styles = {
    primary: "bg-indigo-600 hover:bg-indigo-700 text-white",
    secondary: "bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100",
    ghost: "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300",
    danger: "bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950 dark:hover:bg-red-900",
  };
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

const inputCls = "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500";

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{label}</span>
      {children}
    </label>
  );
}

export function Input(props) {
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

export function Textarea({ mono, ...props }) {
  return <textarea {...props} className={`${inputCls} ${mono ? "font-mono text-[13px]" : ""} ${props.className || ""}`} />;
}

export function Select({ options, ...props }) {
  return (
    <select {...props} className={inputCls}>
      {options.map((o) => {
        const [value, label] = Array.isArray(o) ? o : [o, o];
        return <option key={value} value={value}>{label}</option>;
      })}
    </select>
  );
}

export function CopyButton({ text, label = "Copy" }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { navigator.clipboard.writeText(text || ""); setDone(true); setTimeout(() => setDone(false), 1500); }}
      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
    >
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? "Copied" : label}
    </button>
  );
}

export function CodeBlock({ code, title }) {
  return (
    <div className="rounded-lg overflow-hidden border border-slate-800">
      <div className="flex items-center justify-between bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
        <span>{title || "code"}</span>
        <CopyButton text={code} />
      </div>
      <pre className="bg-slate-950 text-slate-100 p-4 text-[13px] overflow-auto max-h-[480px]"><code>{code}</code></pre>
    </div>
  );
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 p-3 text-sm">
      <AlertCircle size={18} className="shrink-0 mt-0.5" /> {message}
    </div>
  );
}

export function AILoading({ elapsed, text = "AI is thinking" }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500">
      <Loader2 size={32} className="animate-spin text-indigo-600" />
      <p className="text-sm">{text}... {elapsed}s</p>
      {elapsed > 20 && <p className="text-xs">Local models can take a minute on CPU. Hang tight.</p>}
    </div>
  );
}

export function ThinkingToggle({ value, onChange }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="accent-indigo-600" />
      <Brain size={16} className="text-purple-500" /> Thinking mode
    </label>
  );
}

export function ThinkingPanel({ thinking }) {
  const [open, setOpen] = useState(false);
  if (!thinking) return null;
  return (
    <div className="rounded-lg border border-purple-200 dark:border-purple-900 bg-purple-50 dark:bg-purple-950/40 text-sm">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-3 py-2 text-purple-700 dark:text-purple-300 font-medium">
        <span className="flex items-center gap-2"><Brain size={16} /> AI reasoning steps</span>
        <ChevronDown size={16} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <pre className="px-3 pb-3 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300 max-h-72 overflow-auto">{thinking}</pre>}
    </div>
  );
}

export function Meta({ res }) {
  if (!res) return null;
  return <p className="text-xs text-slate-400">Generated by {res.model} in {(res.duration_ms / 1000).toFixed(1)}s</p>;
}

export function Badge({ children, color = "slate" }) {
  const c = {
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    red: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    green: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    indigo: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  }[color];
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c}`}>{children}</span>;
}

export function Empty({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center justify-center text-slate-400 py-12 gap-2 text-sm text-center">
      {Icon && <Icon size={36} strokeWidth={1.5} />}
      {text}
    </div>
  );
}

export function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
