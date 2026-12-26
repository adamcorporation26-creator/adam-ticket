import React from 'react';
import {
  Ticket,
  Clock,
  Sigma,
  Hash,
  Users,
  Bot,
  Smile,
  Sticker,
  ArrowUpRight,
  Layers,
  MessageSquare,
  Volume2
} from 'lucide-react';

export default function DashboardOverview({ stats, tickets = [], onSelectTicket, onNavigateTab }) {
  const openCount = stats?.openTickets ?? 0;
  const inProgressCount = stats?.inProgressTickets ?? 0;
  const closedCount = stats?.closedTickets ?? (tickets.length > 0 ? tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length : 0);
  const totalCount = stats?.totalTickets ?? tickets.length;

  const activeServer = stats?.activeServer || {
    name: 'ADAM CORPORATION',
    iconUrl: '/adam_corp_logo.jpg'
  };

  const categoriesCount = stats?.categoriesCount ?? 0;
  const textChannelsCount = stats?.textChannelsCount ?? 0;
  const voiceChannelsCount = stats?.voiceChannelsCount ?? 0;
  const totalChannelsCount = stats?.channelsCount ?? 0;

  const totalForChart = totalCount || 1;
  const openPct = Math.round((openCount / totalForChart) * 100);
  const inProgressPct = Math.round((inProgressCount / totalForChart) * 100);
  const resolvedPct = totalCount === 0 ? 0 : Math.max(0, 100 - openPct - inProgressPct);

  const R = 62;
  const C = 2 * Math.PI * R;
  const openLen = (openPct / 100) * C;
  const inProgressLen = (inProgressPct / 100) * C;
  const resolvedLen = (resolvedPct / 100) * C;

  const daysActivity = [
    { day: 'Sun', open: 3, resolved: 3 },
    { day: 'Mon', open: 1, resolved: 2 },
    { day: 'Tue', open: 0, resolved: 0 },
    { day: 'Wed', open: 2, resolved: 1 },
    { day: 'Thu', open: 1, resolved: 1 },
    { day: 'Fri', open: 0, resolved: 0 },
    { day: 'Sat', open: 0, resolved: 0 },
  ];

  const displayTickets = tickets.slice(0, 5);

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <span className="xa-eyebrow">System Overview</span>
          <h1 className="text-[28px] font-display font-bold text-white leading-tight">
            {activeServer?.name || 'ADAM CORPORATION'}
          </h1>
          <p className="text-[13px] text-zinc-400">
            Live ticket telemetry and server status.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
          <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center gap-1.5">
            <Layers className="w-3 h-3 text-zinc-500" /> {categoriesCount} Categories
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center gap-1.5">
            <MessageSquare className="w-3 h-3 text-zinc-500" /> {textChannelsCount} Text
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center gap-1.5">
            <Volume2 className="w-3 h-3 text-zinc-500" /> {voiceChannelsCount} Voice
          </span>
        </div>
      </div>

      {/* Unified KPI Strip (ADAM Auth style) */}
      <div className="xa-card overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
          {[
            { label: 'Open Tickets', value: openCount, icon: Ticket, accent: 'text-emerald-400' },
            { label: 'In Progress', value: inProgressCount, icon: Clock, accent: 'text-amber-400' },
            { label: 'Closed', value: closedCount, icon: Ticket, accent: 'text-zinc-300' },
            { label: 'Total Tickets', value: totalCount, icon: Sigma, accent: 'text-white' },
          ].map(({ label, value, icon: Icon, accent }) => (
            <div key={label} className="p-5 flex items-start justify-between hover:bg-white/[0.02] transition-colors">
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-[0.1em] text-zinc-500">{label}</div>
                <div className="text-3xl font-display font-bold text-white tabular-nums">{value}</div>
              </div>
              <Icon className={`w-4 h-4 ${accent} opacity-80`} />
            </div>
          ))}
        </div>

        {/* Secondary Server Metrics Strip */}
        <div className="px-5 py-3 border-t border-white/[0.06] bg-white/[0.015] flex flex-wrap items-center gap-x-6 gap-y-2 text-[11.5px] font-mono text-zinc-400">
          <span className="flex items-center gap-1.5"><Hash className="w-3 h-3 text-zinc-600" /><strong className="text-zinc-200">{totalChannelsCount}</strong> channels</span>
          <span className="flex items-center gap-1.5"><Users className="w-3 h-3 text-zinc-600" /><strong className="text-zinc-200">{stats?.rolesCount ?? 0}</strong> roles</span>
          <span className="flex items-center gap-1.5"><Bot className="w-3 h-3 text-zinc-600" /><strong className="text-zinc-200">{stats?.botsCount ?? 0}</strong> bots</span>
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('emojis')}
            className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
          >
            <Smile className="w-3 h-3 text-zinc-600" /><strong className="text-zinc-200">{stats?.emojisCount ?? 0}</strong> emojis
          </button>
          <span className="flex items-center gap-1.5"><Sticker className="w-3 h-3 text-zinc-600" /><strong className="text-zinc-200">{stats?.stickersCount ?? 0}</strong> stickers</span>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Distribution Donut */}
        <div className="lg:col-span-2 xa-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-display font-bold text-white">Distribution</h2>
              <p className="text-[11px] text-zinc-500">Ticket status breakdown</p>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-zinc-400">
              All Time
            </span>
          </div>

          <div className="relative flex items-center justify-center my-5">
            <svg className="w-44 h-44 transform -rotate-90">
              <circle cx="88" cy="88" r="62" stroke="rgba(255,255,255,0.08)" strokeWidth="14" fill="transparent" />
              {openLen > 0 && (
                <circle
                  cx="88" cy="88" r="62"
                  stroke="#34d399" strokeWidth="14" fill="transparent"
                  strokeDasharray={`${openLen} ${C - openLen}`}
                  strokeDashoffset={0}
                  className="transition-all duration-500"
                />
              )}
              {inProgressLen > 0 && (
                <circle
                  cx="88" cy="88" r="62"
                  stroke="#fbbf24" strokeWidth="14" fill="transparent"
                  strokeDasharray={`${inProgressLen} ${C - inProgressLen}`}
                  strokeDashoffset={-openLen}
                  className="transition-all duration-500"
                />
              )}
              {resolvedLen > 0 && (
                <circle
                  cx="88" cy="88" r="62"
                  stroke="#fafafa" strokeWidth="14" fill="transparent"
                  strokeDasharray={`${resolvedLen} ${C - resolvedLen}`}
                  strokeDashoffset={-(openLen + inProgressLen)}
                  className="transition-all duration-500"
                />
              )}
            </svg>
            <div className="absolute text-center">
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Total</span>
              <div className="text-3xl font-display font-bold text-white tabular-nums">{totalCount}</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 pt-3 border-t border-white/[0.06]">
            <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-emerald-400" /> Open {openPct}%</span>
            <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-amber-400" /> Active {inProgressPct}%</span>
            <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-white" /> Done {resolvedPct}%</span>
          </div>
        </div>

        {/* Weekly Activity */}
        <div className="lg:col-span-3 xa-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-display font-bold text-white">Recent Activity</h2>
              <p className="text-[11px] text-zinc-500">Volume across the past 7 days</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
              <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-sm bg-white" /> Open</span>
              <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-sm bg-white/30" /> Resolved</span>
            </div>
          </div>

          <div className="h-44 flex items-end justify-between px-4 pb-3 pt-4 border-b border-white/[0.06] relative mt-3">
            <div className="absolute inset-x-0 inset-y-3 flex flex-col justify-between pointer-events-none">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="border-b border-white/[0.05] w-full" />
              ))}
            </div>
            {daysActivity.map((item, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2 z-10 flex-1">
                <div className="flex items-end gap-1.5 h-28">
                  <div
                    style={{ height: `${Math.max(4, item.open * 28)}px` }}
                    className="w-3 bg-white rounded-t-[3px] transition-all"
                  />
                  <div
                    style={{ height: `${Math.max(4, item.resolved * 28)}px` }}
                    className="w-3 bg-white/25 rounded-t-[3px] transition-all"
                  />
                </div>
                <span className="text-[10.5px] font-mono text-zinc-500">{item.day}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 flex items-center justify-between text-[11px] text-zinc-500">
            <span>Updated in real time via WebSocket</span>
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('history')}
              className="text-zinc-200 hover:text-white inline-flex items-center gap-1 font-medium cursor-pointer"
            >
              View History <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Tickets */}
      <div className="xa-card overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-display font-bold text-white">Recent Tickets</h2>
            <p className="text-[11px] text-zinc-500">Latest conversations logged by the bot.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('history')}
            className="xa-btn px-3 py-1.5 text-[11px]"
          >
            View All <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02] text-[10.5px] font-mono uppercase tracking-[0.08em] text-zinc-500">
                <th className="py-3 px-5 font-medium">Ticket</th>
                <th className="py-3 px-5 font-medium">Topic</th>
                <th className="py-3 px-5 font-medium">Status</th>
                <th className="py-3 px-5 font-medium">Opened</th>
                <th className="py-3 px-5 font-medium">Author</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {displayTickets.length > 0 ? displayTickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => onSelectTicket && onSelectTicket(t)}
                  className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-mono font-medium text-white">{t.ticketName || t.name || t.id}</td>
                  <td className="py-3.5 px-5">
                    <span className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] font-mono text-[10.5px] text-zinc-300">
                      {t.topic || 'General'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5">
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider border ${
                      t.status === 'open'
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                        : t.status === 'in_progress'
                        ? 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                        : 'bg-white/[0.05] border-white/[0.1] text-zinc-400'
                    }`}>
                      {t.status?.replace('_', ' ') || 'closed'}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-zinc-500 font-mono text-[11px]">
                    {t.openTime ? new Date(t.openTime).toLocaleString() : '—'}
                  </td>
                  <td className="py-3.5 px-5 text-zinc-300">{t.authorTag || t.author || 'Unknown'}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="5" className="py-10 text-center text-zinc-500 text-xs">
                    No tickets recorded yet.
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
