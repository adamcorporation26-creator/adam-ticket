import React from 'react';
import { Circle, Layers, Hash, MessageSquare, ExternalLink, LogOut, Bot } from 'lucide-react';

export default function Header({ botStatus, currentTabTitle, activeServer, onLogout }) {
  const serverName = activeServer?.name || 'ADAM CORPORATION';
  const cats = activeServer?.categoriesCount ?? 6;
  const textChans = activeServer?.textChannelsCount ?? 28;
  const totalChans = activeServer?.channelsCount ?? 39;
  const botInviteUrl = 'https://discord.com/oauth2/authorize?client_id=1553095078460002454&permissions=8&scope=bot%20applications.commands';

  const activeUser = localStorage.getItem('adam_admin_user') || sessionStorage.getItem('adam_admin_user') || 'ADAM CORP ADMIN';
  const userInitial = activeUser.trim().charAt(0).toUpperCase() || 'A';

  return (
    <header className="h-14 border-b border-white/[0.08] bg-[#08080a]/80 backdrop-blur-xl px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Breadcrumb & Metrics */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2 text-[12.5px] whitespace-nowrap">
          <span className="text-zinc-500 font-normal">{serverName}</span>
          <span className="text-zinc-700">/</span>
          <span className="text-white font-medium">{currentTabTitle}</span>
        </div>

        <div className="hidden xl:flex items-center gap-2.5 bg-white/[0.03] border border-white/[0.08] px-3 py-1 rounded-full text-[11px] font-mono text-zinc-400">
          <span className="flex items-center gap-1">
            <Layers className="w-3 h-3 text-zinc-500" />
            <span className="text-zinc-200">{cats}</span> cat
          </span>
          <span className="text-zinc-700">•</span>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3 text-zinc-500" />
            <span className="text-zinc-200">{textChans}</span> txt
          </span>
          <span className="text-zinc-700">•</span>
          <span className="flex items-center gap-1">
            <Hash className="w-3 h-3 text-zinc-500" />
            <span className="text-zinc-200">{totalChans}</span> ch
          </span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* System Status */}
        <div
          className={`hidden sm:flex items-center gap-2 border px-3 py-1.5 rounded-full text-[11px] font-mono ${
            botStatus?.online && botStatus?.primaryGuildJoined === false
              ? 'bg-rose-500/15 border-rose-500/40'
              : 'bg-white/[0.03] border-white/[0.08]'
          }`}
          title={
            botStatus?.online && botStatus?.primaryGuildJoined === false
              ? 'Bot is online on Render, but missing from ADAM CORPORATION server'
              : undefined
          }
        >
          <Circle
            className={`w-1.5 h-1.5 fill-current ${
              botStatus?.online
                ? botStatus?.primaryGuildJoined === false
                  ? 'text-rose-400 animate-pulse'
                  : 'text-emerald-400 animate-pulse'
                : 'text-amber-400'
            }`}
          />
          <span className={botStatus?.online && botStatus?.primaryGuildJoined === false ? 'text-rose-300' : 'text-zinc-300'}>
            {botStatus?.online
              ? botStatus?.primaryGuildJoined === false
                ? 'Not in Server'
                : botStatus?.username
              : 'Offline Mode'}
          </span>
        </div>

        {/* Invite link */}
        <a
          href={botInviteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:inline-flex xa-btn px-3 py-1.5 text-[11.5px] rounded-full"
          title="Invite Bot to Discord"
        >
          <Bot className="w-3.5 h-3.5 text-zinc-400" />
          <span>Invite</span>
          <ExternalLink className="w-3 h-3 text-zinc-500" />
        </a>

        {/* Admin profile & Logout */}
        <div className="flex items-center gap-2 bg-white/[0.04] border border-white/[0.09] pl-1.5 pr-1.5 py-1 rounded-full">
          <div className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center font-display font-bold text-[11px]">
            {userInitial}
          </div>
          <span className="text-[11.5px] font-medium text-zinc-200 pr-1 max-w-[140px] truncate">
            {activeUser}
          </span>
          {onLogout && (
            <button
              onClick={onLogout}
              className="text-zinc-500 hover:text-rose-400 transition-colors p-1 rounded-full hover:bg-white/[0.06] cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
