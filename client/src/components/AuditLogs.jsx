import React, { useState, useEffect } from 'react';
import { Search, RefreshCw } from 'lucide-react';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('all');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/audit-logs');
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.user?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = filterAction === 'all' || log.action === filterAction;
    return matchesSearch && matchesAction;
  });

  const getBadgeStyle = (action) => {
    switch (action) {
      case 'TICKET_CREATE':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/25';
      case 'TICKET_CLOSE':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
      case 'PANEL_SAVED':
      case 'PANEL_UPDATE':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'PANEL_DEPLOY':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      default:
        return 'bg-white/[0.06] text-zinc-300 border-white/[0.1]';
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <span className="xa-eyebrow">Security</span>
          <h1 className="text-[28px] font-display font-bold text-white leading-tight">Audit Logs</h1>
          <p className="text-[13px] text-zinc-400">Real-time record of panel edits, deployments, and login events.</p>
        </div>

        <button onClick={fetchLogs} className="xa-btn px-3.5 py-2 text-xs">
          <RefreshCw className={`w-3.5 h-3.5 text-zinc-400 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search user, action, or details..."
            className="w-full xa-input pl-9 pr-4 py-2 text-xs"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-white/[0.03] border border-white/[0.08] flex-wrap">
          {[
            { id: 'all', label: 'All' },
            { id: 'AUTH_LOGIN', label: 'Logins' },
            { id: 'PANEL_SAVED', label: 'Saved' },
            { id: 'PANEL_DEPLOY', label: 'Deployed' },
            { id: 'TICKET_CLOSE', label: 'Closed' }
          ].map(action => (
            <button
              key={action.id}
              onClick={() => setFilterAction(action.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                filterAction === action.id
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      <div className="xa-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] font-mono uppercase tracking-[0.08em] text-zinc-500">
                <th className="py-3.5 px-5 font-medium">Timestamp</th>
                <th className="py-3.5 px-5 font-medium">Action</th>
                <th className="py-3.5 px-5 font-medium">Actor</th>
                <th className="py-3.5 px-5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {filteredLogs.length > 0 ? filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3.5 px-5 text-zinc-500 text-[11px] font-mono whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-mono uppercase tracking-wider ${getBadgeStyle(log.action)}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-white text-black flex items-center justify-center text-[10px] font-bold">
                        {(log.user?.[0] || 'S').toUpperCase()}
                      </div>
                      <span className="font-medium text-white text-xs">{log.user || 'System'}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-5 text-zinc-300">{log.details}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-zinc-500 text-xs">
                    {loading ? 'Loading audit logs...' : 'No audit events recorded yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
