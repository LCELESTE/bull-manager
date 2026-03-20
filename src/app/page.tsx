'use client';

import { useEffect, useState, useCallback } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { JobTable } from '@/components/JobTable';
import { Filters } from '@/components/Filters';
import { JobDetails } from '@/components/JobDetails';
import { ClearModal } from '@/components/ClearModal';
import { LayoutPanelLeft, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

// Helper: format a local date as "YYYY-MM-DDTHH:MM" for datetime-local inputs
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

// Helper: parse a datetime-local string as a LOCAL time Date (not UTC)
function fromLocalInputValue(value: string): Date {
  // "2026-03-18T10:21" → treated as local time
  return new Date(value);
}

export default function Dashboard() {
  const [queues, setQueues] = useState<any[]>([]);
  const [selectedServer, setSelectedServer] = useState<string | null>(null);
  const [selectedQueue, setSelectedQueue] = useState<string | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [isLoadingQueues, setIsLoadingQueues] = useState(true);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);

  // Filters state — initialized on client to avoid hydration mismatch
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState(['completed', 'failed', 'active', 'waiting', 'delayed']);
  const [minDurationMs, setMinDurationMs] = useState<number | null>(null);

  const [jobError, setJobError] = useState<string | null>(null);
  const [customNames, setCustomNames] = useState<Record<string, string>>({});

  // Initialize dates and custom names on client mount
  useEffect(() => {
    const d = new Date();
    const end = new Date(d);
    end.setMinutes(end.getMinutes() + 5);
    setEndDate(toLocalInputValue(end));
    
    const start = new Date(d);
    start.setHours(start.getHours() - 24);
    setStartDate(toLocalInputValue(start));

    // Load custom names from localStorage
    const savedNames = localStorage.getItem('redis-manager-custom-names');
    if (savedNames) {
      try {
        setCustomNames(JSON.parse(savedNames));
      } catch (e) {
        console.error('Failed to parse custom names:', e);
      }
    }
  }, []);

  const handleUpdateServerName = (serverId: string, newName: string) => {
    const updated = { ...customNames, [serverId]: newName };
    setCustomNames(updated);
    localStorage.setItem('redis-manager-custom-names', JSON.stringify(updated));
  };

  const fetchQueues = useCallback(async () => {
    setIsLoadingQueues(true);
    try {
      const res = await fetch('/api/queues');
      const data = await res.json();
      if (Array.isArray(data)) {
        setQueues(data);
        if (data.length > 0 && !selectedQueue) {
          setSelectedServer(data[0].serverId);
          setSelectedQueue(data[0].queueName);
        }
      }
    } catch (error) {
      console.error('Failed to fetch queues:', error);
    } finally {
      setIsLoadingQueues(false);
    }
  }, [selectedQueue]);

  const fetchJobs = useCallback(async () => {
    if (!selectedServer || !selectedQueue) return;
    
    setIsLoadingJobs(true);
    setJobError(null);
    try {
      const params = new URLSearchParams({
        serverId: selectedServer,
        queueName: selectedQueue,
        startDate: fromLocalInputValue(startDate).toISOString(),
        endDate: fromLocalInputValue(endDate).toISOString(),
        statuses: selectedStatuses.join(','),
      });

      if (minDurationMs != null) {
        params.set('minDurationMs', String(minDurationMs));
      }

      const res = await fetch(`/api/jobs?${params}`);
      const data = await res.json();
      
      if (res.ok) {
        if (data && Array.isArray(data.jobs)) {
          setJobs(data.jobs);
          setTotalJobs(data.total ?? data.jobs.length);
        } else if (Array.isArray(data)) {
          setJobs(data);
          setTotalJobs(data.length);
        }
      } else {
        setJobError(data.error || 'Falha ao buscar tarefas');
      }
    } catch (error: any) {
      setJobError(error.message || 'Ocorreu um erro inesperado');
      console.error('Failed to fetch jobs:', error);
    } finally {
      setIsLoadingJobs(false);
    }
  }, [selectedServer, selectedQueue, startDate, endDate, selectedStatuses, minDurationMs]);

  const handleClearQueue = () => {
    setIsClearModalOpen(true);
  };

  const handleConfirmClear = async (start: string, end: string) => {
    if (!selectedServer || !selectedQueue) return;
    
    setIsClearing(true);
    try {
      const res = await fetch('/api/jobs/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverId: selectedServer,
          queueName: selectedQueue,
          startDate: fromLocalInputValue(start).toISOString(),
          endDate: fromLocalInputValue(end).toISOString(),
        }),
      });
      
      const data = await res.json();
      if (res.ok) {
        alert(`${data.count} tarefas removidas com sucesso.`);
        setIsClearModalOpen(false);
        fetchJobs();
      } else {
        alert(`Erro ao limpar fila: ${data.error}`);
      }
    } catch (error: any) {
      alert(`Erro inesperado: ${error.message}`);
    } finally {
      setIsClearing(false);
    }
  };

  const handleRefreshAll = () => {
    fetchQueues();
    fetchJobs();
  };

  useEffect(() => { fetchQueues(); }, [fetchQueues]);
  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const handleQueueSelect = (serverId: string, queueName: string) => {
    setSelectedServer(serverId);
    setSelectedQueue(queueName);
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Sidebar
        queues={queues}
        selectedServer={selectedServer}
        selectedQueue={selectedQueue}
        onSelect={handleQueueSelect}
        customNames={customNames}
        onUpdateName={handleUpdateServerName}
      />

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg text-white shadow-md shadow-blue-200">
              <LayoutPanelLeft className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">Painel do Redis Manager</h1>
              {selectedQueue && (
                <p className="text-xs text-slate-500 font-medium flex items-center gap-1">
                  Monitorando <span className="text-blue-600 font-bold tracking-tight">{selectedQueue}</span>
                  {totalJobs > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-bold ring-1 ring-blue-100">{totalJobs} tarefas</span>
                  )}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <button
                onClick={handleRefreshAll}
                disabled={isLoadingJobs || isLoadingQueues || isClearing}
                className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none shadow-sm"
              >
                <RefreshCw className={cn("w-4 h-4 text-blue-600", (isLoadingJobs || isLoadingQueues) && "animate-spin")} />
                <span>Atualizar Tudo</span>
             </button>

             <div className="h-8 w-px bg-slate-200 mx-1" />
             
             <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-full border border-slate-100">
                <div className="w-2 h-2 rounded-full bg-slate-400" />
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Monitoramento Manual</span>
             </div>
          </div>
        </header>

        {/* Filters */}
        <Filters
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onRefresh={fetchJobs}
          isRefreshing={isLoadingJobs}
          onClear={handleClearQueue}
          isClearing={isClearing}
          statuses={['completed', 'failed', 'active', 'waiting', 'delayed']}
          selectedStatuses={selectedStatuses}
          onStatusesChange={setSelectedStatuses}
          minDurationMs={minDurationMs}
          onMinDurationChange={setMinDurationMs}
        />


        {/* Job List */}
        <div className="flex-1 overflow-y-auto bg-slate-50/50">
          <JobTable
            jobs={jobs}
            isLoading={isLoadingJobs}
            error={jobError}
            onSelectJob={setSelectedJob}
          />
        </div>
      </main>

      {/* Details View */}
      {selectedJob && (
        <JobDetails
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
        />
      )}
      {/* Clear Modal */}
      <ClearModal
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        onConfirm={handleConfirmClear}
        isClearing={isClearing}
        defaultStartDate={startDate}
        defaultEndDate={endDate}
      />
    </div>
  );
}
