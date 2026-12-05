export default function StatTile({ label, value, suffix, icon: Icon, color = "text-indigo-600" }) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        {label} {Icon && <Icon size={16} className={color} />}
      </div>
      <p className="text-2xl font-semibold mt-2">
        {value ?? "–"}{value != null && suffix && <span className="text-sm text-slate-400 font-normal">{suffix}</span>}
      </p>
    </div>
  );
}
