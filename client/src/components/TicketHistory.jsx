import React, { useState } from 'react';
import { Search, X, ExternalLink } from 'lucide-react';

export default function TicketHistory({ tickets = [], onCloseTicket }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState(null);

  const filteredTickets = tickets.filter(t => {
    const matchesSearch = (t.ticketName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.authorTag || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="pb-5 border-b border-white/[0.08] space-y-1.5">
        <span className="xa-eyebrow">Archive</span>
        <h1 className="text-[28px] font-display font-bold text-white leading-tight">Ticket History</h1>
        <p className="text-[13px] text-zinc-400">Browse active and resolved tickets with full transcripts.</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tickets or authors..."
            className="w-full xa-input pl-9 pr-4 py-2 text-xs"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-white/[0.03] border border-white/[0.08] self-start">
          {['all', 'open', 'in_progress', 'resolved'].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-all cursor-pointer ${
                filterStatus === status
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="xa-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] font-mono uppercase tracking-[0.08em] text-zinc-500">
                <th className="py-3.5 px-4 font-medium">ID</th>
                <th className="py-3.5 px-4 font-medium">Channel</th>
                <th className="py-3.5 px-4 font-medium">Author</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium">Rating</th>
                <th className="py-3.5 px-4 font-medium">Opened</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {filteredTickets.length > 0 ? filteredTickets.map(t => (
                <tr key={t.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3.5 px-4 font-mono text-zinc-500 text-[11px]">{t.id}</td>
                  <td className="py-3.5 px-4 font-mono font-medium text-white">{t.ticketName}</td>
                  <td className="py-3.5 px-4 text-zinc-300">{t.authorTag || 'User'}</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider border ${
                      t.status === 'resolved' || t.status === 'closed'
                        ? 'bg-white/[0.05] border-white/[0.1] text-zinc-300'
                        : t.status === 'in_progress'
                        ? 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                        : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                    }`}>
                      {t.status?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-[11px] text-zinc-400 font-mono">
                    {t.rating ? `${t.rating}/5 ★` : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-zinc-500 font-mono text-[11px]">
                    {t.openTime ? new Date(t.openTime).toLocaleString() : '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedTicket(t)}
                        className="xa-btn px-2.5 py-1 text-[11px] rounded-md"
                      >
                        View
                      </button>
                      <a
                        href={`/transcripts/${t.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="xa-btn px-2.5 py-1 text-[11px] rounded-md"
                      >
                        HTML <ExternalLink className="w-3 h-3 text-zinc-500" />
                      </a>
                      <a
                        href={`/transcripts/${t.id}/download`}
                        className="xa-btn px-2.5 py-1 text-[11px] rounded-md"
                      >
                        Download
                      </a>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-zinc-500 text-xs">
                    No tickets found matching your query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transcript Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b0b0d]/98 border border-white/[0.12] rounded-[16px] w-full max-w-2xl max-h-[85vh] flex flex-col shadow-[0_32px_80px_rgba(0,0,0,0.85)] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-white text-sm">{selectedTicket.ticketName}</h3>
                <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                  {selectedTicket.authorTag} · {selectedTicket.status}
                </p>
              </div>
              <button onClick={() => setSelectedTicket(null)} className="xa-btn p-1.5 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-y-auto space-y-2.5 bg-black/40">
              {(selectedTicket.messages || []).length > 0 ? (selectedTicket.messages || []).map((msg, i) => (
                <div key={i} className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.06] space-y-1">
                  <div className="flex items-center justify-between text-[10.5px] font-mono">
                    <span className="font-semibold text-white">{msg.author}</span>
                    <span className="text-zinc-500">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-zinc-300 text-xs">{msg.content}</div>
                </div>
              )) : (
                <div className="py-10 text-center text-zinc-500 text-xs">No messages recorded.</div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-white/[0.08] flex items-center justify-between bg-black/50">
              <div className="flex items-center gap-2">
                <a
                  href={`/transcripts/${selectedTicket.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="xa-btn px-3.5 py-2 text-xs"
                >
                  View HTML <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`/transcripts/${selectedTicket.id}/download`}
                  className="xa-btn px-3.5 py-2 text-xs"
                >
                  Download .html
                </a>
              </div>
              <div className="flex items-center gap-2">
                {selectedTicket.status !== 'resolved' && (
                  <button
                    onClick={() => {
                      onCloseTicket(selectedTicket.id);
                      setSelectedTicket(null);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium cursor-pointer"
                  >
                    Close Ticket
                  </button>
                )}
                <button onClick={() => setSelectedTicket(null)} className="xa-btn-primary px-4 py-2 text-xs">
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
