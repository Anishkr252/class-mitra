import { FolderOpen } from 'lucide-react';

export default function EmptyState({ title = 'No data available', description = 'Records will appear here once added.' }) {
  return (
    <div className="py-12 text-center flex flex-col items-center justify-center gap-2">
      <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-1">
        <FolderOpen className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">{description}</p>
    </div>
  );
}
