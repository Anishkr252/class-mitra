import { cn } from '../utils/helpers';

const ACCENTS = {
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
};

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'indigo' }) {
  return (
    <div className="card-hover p-5 flex items-start justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          {title}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {value}
        </p>
        {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={cn('w-11 h-11 rounded-2xl flex items-center justify-center shrink-0', ACCENTS[accent] || ACCENTS.indigo)}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
