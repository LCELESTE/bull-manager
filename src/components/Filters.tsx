import { Calendar, Clock, Filter, RefreshCcw, Timer, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FiltersProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onClear: () => void;
  isClearing: boolean;
  statuses: string[];
  selectedStatuses: string[];
  onStatusesChange: (statuses: string[]) => void;
  minDurationMs: number | null;
  onMinDurationChange: (ms: number | null) => void;
}

const durationOptions = [
  { label: 'Qualquer', value: null },
  { label: '> 1 min', value: 60_000 },
  { label: '> 2 min', value: 120_000 },
  { label: '> 5 min', value: 300_000 },
  { label: '> 10 min', value: 600_000 },
];

const statusLabels: Record<string, string> = {
  completed: 'Concluído',
  failed: 'Falhou',
  active: 'Ativo',
  waiting: 'Aguardando',
  delayed: 'Atrasado',
};

export function Filters({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onRefresh,
  isRefreshing,
  onClear,
  isClearing,
  statuses,
  selectedStatuses,
  onStatusesChange,
  minDurationMs,
  onMinDurationChange,
}: FiltersProps) {
  const toggleStatus = (status: string) => {
    if (selectedStatuses.includes(status)) {
      onStatusesChange(selectedStatuses.filter((s) => s !== status));
    } else {
      onStatusesChange([...selectedStatuses, status]);
    }
  };

  return (
    <div className="px-4 py-3 bg-white border-b flex flex-wrap items-center gap-x-6 gap-y-2 shadow-sm">
      {/* Start Date */}
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 shrink-0">
          <Calendar className="w-3.5 h-3.5" /> De
        </label>
        <input
          type="datetime-local"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-50 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* End Date */}
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 shrink-0">
          <Calendar className="w-3.5 h-3.5" /> Até
        </label>
        <input
          type="datetime-local"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-50 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Divider */}
      <div className="h-6 w-px bg-slate-200" />

      {/* Status Filter */}
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 shrink-0">
          <Filter className="w-3.5 h-3.5" /> Status
        </label>
        <div className="flex gap-1.5">
          {statuses.map((status) => (
            <button
              key={status}
              onClick={() => toggleStatus(status)}
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium border transition-all ${
                selectedStatuses.includes(status)
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
              }`}
            >
              {statusLabels[status] || status}
            </button>
          ))}
        </div>
      </div>

      {/* Divider */}
      <div className="h-6 w-px bg-slate-200" />

      {/* Min Duration Filter */}
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 shrink-0">
          <Timer className="w-3.5 h-3.5" /> Duração
        </label>
        <div className="flex gap-1.5">
          {durationOptions.map((opt) => (
            <button
              key={opt.label}
              onClick={() => onMinDurationChange(opt.value)}
              className={cn(
                'px-2.5 py-0.5 rounded-full text-xs font-medium border transition-all',
                minDurationMs === opt.value
                  ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={onClear}
          disabled={isClearing || isRefreshing}
          className="flex items-center gap-2 px-4 py-1.5 text-red-600 hover:bg-red-50 rounded-md text-sm font-medium transition-all disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          Limpar Fila
        </button>
        
        <button
          onClick={onRefresh}
          disabled={isRefreshing || isClearing}
          className="flex items-center gap-2 px-4 py-1.5 bg-slate-900 text-white rounded-md text-sm font-medium hover:bg-slate-800 disabled:opacity-50 transition-all shadow-sm active:scale-95"
        >
          <RefreshCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>
    </div>
  );
}
