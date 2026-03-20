import { cn } from '@/lib/utils';
import { Database, ListChecks, Server, Edit2, Check, X } from 'lucide-react';
import { useState } from 'react';

interface QueueInfo {
  serverId: string;
  serverName: string;
  queueName: string;
}

interface SidebarProps {
  queues: QueueInfo[];
  selectedServer: string | null;
  selectedQueue: string | null;
  onSelect: (serverId: string, queueName: string) => void;
  customNames: Record<string, string>;
  onUpdateName: (serverId: string, newName: string) => void;
}

export function Sidebar({ 
  queues, 
  selectedServer, 
  selectedQueue, 
  onSelect,
  customNames,
  onUpdateName
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

      <div className="w-64 border-r bg-slate-50 flex flex-col h-full items-center justify-center p-4 text-slate-400">
        <p className="text-xs text-center font-medium">Nenhuma fila disponível ou erro ao carregar dados.</p>
      </div>

  const servers = Array.from(new Set(queues.map((q) => q.serverId))).map((id) => {
    const queue = queues.find((q) => q.serverId === id);
    return { 
      id, 
      name: customNames[id] || queue?.serverName || id 
    };
  });

  const startEditing = (id: string, name: string) => {
    setEditingId(id);
    setEditValue(name);
  };

  const saveEdit = () => {
    if (editingId && editValue.trim()) {
      onUpdateName(editingId, editValue.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="w-64 border-r bg-slate-50 flex flex-col h-full overflow-hidden shrink-0">
      <div className="p-4 border-b bg-white shadow-sm">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
          <Server className="w-3.5 h-3.5" /> Servidores Redis
        </h2>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {servers.map((server) => (
          <div key={server.id} className="group">
            {editingId === server.id ? (
              <div className="flex items-center gap-1 px-2 py-1 bg-white border border-blue-200 rounded-md shadow-sm ring-2 ring-blue-50">
                <input
                  autoFocus
                  className="flex-1 text-sm font-medium bg-transparent outline-none w-full"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveEdit();
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                />
                <button onClick={saveEdit} className="p-1 text-green-600 hover:bg-green-50 rounded">
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => setEditingId(null)} className="p-1 text-slate-400 hover:bg-slate-50 rounded">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 px-3 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-lg shadow-sm group-hover:border-blue-200 transition-colors">
                <div className="flex items-center gap-2 truncate">
                  <Database className="w-4 h-4 text-blue-500 shrink-0" />
                  <span className="truncate">{server.name}</span>
                </div>
                <button 
                  onClick={() => startEditing(server.id, server.name)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            
            <div className="mt-2 flex flex-col gap-1 ml-4 pl-2 border-l-2 border-slate-200/50">
              {queues
                .filter((q) => q.serverId === server.id)
                .map((queue) => (
                  <button
                    key={`${queue.serverId}-${queue.queueName}`}
                    onClick={() => onSelect(queue.serverId, queue.queueName)}
                    className={cn(
                      "px-3 py-2 text-xs text-left rounded-lg transition-all flex items-center gap-2 font-medium",
                      selectedServer === server.id && selectedQueue === queue.queueName
                        ? "bg-blue-600 text-white shadow-md shadow-blue-100 translate-x-1"
                        : "text-slate-500 hover:bg-white hover:text-slate-900 hover:shadow-sm"
                    )}
                  >
                    <ListChecks className={cn("w-3.5 h-3.5", selectedServer === server.id && selectedQueue === queue.queueName ? "text-blue-100" : "text-slate-400")} />
                    <span className="truncate">{queue.queueName}</span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
