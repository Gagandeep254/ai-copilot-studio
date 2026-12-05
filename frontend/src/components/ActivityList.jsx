import { useNavigate } from "react-router-dom";
import { History } from "lucide-react";
import { MODULES } from "./modules";
import { Empty, timeAgo } from "./ui";

export default function ActivityList({ items, onSelect }) {
  const nav = useNavigate();
  if (!items?.length) return <Empty icon={History} text="No activity yet. Try one of the tools above!" />;
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {items.map((a) => {
        const m = MODULES[a.module] || MODULES.coding;
        const Icon = m.icon;
        return (
          <li key={a.id}>
            <button onClick={() => (onSelect ? onSelect(a) : nav(`/history?id=${a.id}`))}
              className="w-full flex items-center gap-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg px-2">
              <div className={`p-2 rounded-lg ${m.color}`}><Icon size={16} /></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{a.title}</p>
                <p className="text-xs text-slate-500">{m.title} · {a.action}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{timeAgo(a.created_at)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
