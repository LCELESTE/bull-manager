'use client';

import { formatDateTime, formatDuration, cn } from '@/lib/utils';
import { BadgeInfo, ChevronRight, Clock, ExternalLink } from 'lucide-react';

interface Job {
  id: string;
  name: string;
  queueName: string;
  status: string;
  timestamp: number;
  processedOn: number | null;
  finishedOn: number | null;
  duration: number | null;
  data: any;
  returnValue: any;
  stacktrace: string[];
}

interface JobTableProps {
  jobs: Job[];
  onSelectJob: (job: Job) => void;
  isLoading: boolean;
  error?: string | null;
}

const statusColors: Record<string, string> = {
  completed: 'bg-green-100 text-green-700 border-green-200',
  failed: 'bg-red-100 text-red-700 border-red-200',
  active: 'bg-blue-100 text-blue-700 border-blue-200',
  waiting: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  delayed: 'bg-purple-100 text-purple-700 border-purple-200',
};

const statusLabels: Record<string, string> = {
  completed: 'Concluído',
  failed: 'Falhou',
  active: 'Ativo',
  waiting: 'Aguardando',
  delayed: 'Atrasado',
};

export function JobTable({ jobs, onSelectJob, isLoading, error }: JobTableProps) {
      <div className="flex-1 flex items-center justify-center p-8 bg-white text-slate-500">
        <div className="flex flex-col items-center gap-2 animate-pulse">
          <div className="w-8 h-8 rounded-full border-4 border-slate-200 border-t-blue-500 animate-spin" />
          <p className="text-sm font-medium">Carregando tarefas...</p>
        </div>
      </div>

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 bg-white text-red-500">
        <div className="p-4 bg-red-50 border border-red-100 rounded-lg flex flex-col items-center gap-2">
          <BadgeInfo className="w-8 h-8 opacity-50" />
          <p className="text-sm font-semibold">Erro: {error}</p>
          <p className="text-xs text-red-400">Por favor, verifique sua conexão com o Redis ou tente atualizar.</p>
        </div>
      </div>
    );
  }

  if (!Array.isArray(jobs) || jobs.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 bg-white text-slate-500">
        <BadgeInfo className="w-12 h-12 mb-4 opacity-20" />
        <p className="text-lg font-medium">Nenhuma tarefa encontrada</p>
        <p className="text-sm">Tente ajustar seus filtros ou selecione uma fila diferente.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-x-auto bg-white shadow-sm border rounded-lg m-4">
      <table className="w-full text-left border-collapse min-w-[800px]">
        <thead>
          <tr className="bg-slate-50 border-b">
            <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">ID</th>
            <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
            <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Linha do Tempo</th>
            <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Duração</th>
            <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {jobs.map((job) => (
            <tr key={job.id} className="hover:bg-slate-50 transition-colors group">
              <td className="px-4 py-4 whitespace-nowrap">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-slate-900">#{job.id}</span>
                  <span className="text-xs text-slate-500">{job.name}</span>
                </div>
              </td>
              <td className="px-4 py-4 whitespace-nowrap">
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                  statusColors[job.status] || 'bg-slate-100 text-slate-700'
                )}>
                  {statusLabels[job.status] || job.status}
                </span>
              </td>
              <td className="px-4 py-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="w-3 h-3" />
                    <span>Criada: {formatDateTime(job.timestamp)}</span>
                  </div>
                  {job.processedOn && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 pl-4">
                      <div className="w-1 h-1 rounded-full bg-slate-300" />
                      <span>Iniciada: {formatDateTime(job.processedOn)}</span>
                    </div>
                  )}
                  {job.finishedOn && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 pl-4">
                      <div className="w-1 h-1 rounded-full bg-slate-300" />
                      <span>Finalizada: {formatDateTime(job.finishedOn)}</span>
                    </div>
                  )}
                </div>
              </td>
              <td className="px-4 py-4 whitespace-nowrap text-right">
                <span className="text-sm font-mono font-medium text-slate-600">
                  {formatDuration(job.duration)}
                </span>
              </td>
              <td className="px-4 py-4 whitespace-nowrap text-right">
                <button
                  onClick={() => onSelectJob(job)}
                  className="p-1 px-3 text-blue-600 hover:bg-blue-50 rounded-md transition-colors inline-flex items-center gap-1 text-sm font-medium"
                >
                  Ver Detalhes
                  <ChevronRight className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
