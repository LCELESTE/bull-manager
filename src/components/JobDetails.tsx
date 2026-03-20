'use client';

import { X, Copy, Check, FileJson, AlertCircle, PlayCircle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime, formatDuration, cn } from '@/lib/utils';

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

interface JobDetailsProps {
  job: Job | null;
  onClose: () => void;
}

const statusLabels: Record<string, string> = {
  completed: 'Concluído',
  failed: 'Falhou',
  active: 'Ativo',
  waiting: 'Aguardando',
  delayed: 'Atrasado',
};

export function JobDetails({ job, onClose }: JobDetailsProps) {
  const [copied, setCopied] = useState<string | null>(null);

  if (!job) return null;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const JsonSection = ({ title, data, label }: { title: string; data: any; label: string }) => (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <FileJson className="w-4 h-4 text-blue-500" />
          {title}
        </h4>
        <button
          onClick={() => copyToClipboard(JSON.stringify(data, null, 2), label)}
          className="text-xs text-slate-500 hover:text-blue-600 flex items-center gap-1 transition-colors"
        >
          {copied === label ? <Check className="w-3" h-3 /> : <Copy className="w-3" h-3 />}
          {copied === label ? 'Copiado!' : 'Copiar JSON'}
        </button>
      </div>
      <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs overflow-x-auto max-h-[300px] border border-slate-800 shadow-inner font-mono">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-sm transition-opacity">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        <div className="p-6 border-b flex items-center justify-between bg-slate-50">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Detalhes da Tarefa</span>
              <span className={cn(
                "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border",
                job.status === 'completed' ? 'bg-green-100 text-green-700 border-green-200' :
                job.status === 'failed' ? 'bg-red-100 text-red-700 border-red-200' :
                'bg-blue-100 text-blue-700 border-blue-200'
              )}>
                {statusLabels[job.status] || job.status}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">#{job.id}</h2>
            <p className="text-sm text-slate-500 font-medium">{job.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border bg-slate-50/50">
              <p className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <PlayCircle className="w-3.5 h-3.5" /> Linha do Tempo
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Criada</span>
                  <span className="font-medium text-slate-700">{formatDateTime(job.timestamp)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Processada</span>
                  <span className="font-medium text-slate-700">{formatDateTime(job.processedOn)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Finalizada</span>
                  <span className="font-medium text-slate-700">{formatDateTime(job.finishedOn)}</span>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-xl border bg-slate-50/50">
              <p className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Desempenho
              </p>
              <div className="flex flex-col items-center justify-center h-full pb-4">
                <span className="text-3xl font-bold text-slate-900">{formatDuration(job.duration)}</span>
                <span className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Tempo Total de Execução</span>
              </div>
            </div>
          </div>

          {/* Payload and Result */}
          <JsonSection title="Dados do Payload" data={job.data} label="payload" />
          {job.returnValue !== undefined && (
            <JsonSection title="Valor de Retorno" data={job.returnValue} label="result" />
          )}

          {/* Stacktrace */}
          {job.stacktrace && job.stacktrace.length > 0 && (
            <div className="mt-8">
              <h4 className="text-sm font-semibold text-red-600 flex items-center gap-2 mb-3">
                <AlertCircle className="w-4 h-4" />
                Rastro de Erro (Stacktrace)
              </h4>
              <div className="p-4 bg-red-50 border border-red-100 rounded-lg overflow-x-auto">
                <pre className="text-xs text-red-800 font-mono space-y-1">
                  {job.stacktrace.join('\n')}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
