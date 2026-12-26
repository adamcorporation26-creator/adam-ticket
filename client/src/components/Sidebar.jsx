import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Layers,
  FileText,
  History,
  Inbox,
  Settings,
  ShieldCheck,
  ScrollText,
  Bot,
  ChevronDown,
  ChevronUp,
  Search,
  Check,
  Plus,
  Smile,
  ExternalLink,
  QrCode,
  MailCheck
} from 'lucide-react';

export default function Sidebar({ currentTab, setCurrentTab, serverInfo, selectedGuildId: propGuildId, onSelectGuild }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [guilds, setGuilds] = useState([
    { id: '1', name: 'ADAM CORPORATION', iconUrl: '/adam_corp_logo.jpg' },
    { id: '2', name: "ADAM's Area", iconUrl: '/adam_corp_logo.jpg' }
  ]);
  const [localGuildId, setLocalGuildId] = useState('1');
  const selectedGuildId = propGuildId || localGuildId;
  const [botInviteUrl, setBotInviteUrl] = useState('https://discord.com/oauth2/authorize');

  const dropdownRef = useRef(null);

  useEffect(() => {
    fetch('/api/discord/guilds')
      .then(r => r.json())
      .then(data => {
        if (data.guilds) setGuilds(data.guilds);
        if (data.botInviteUrl) setBotInviteUrl(data.botInviteUrl);
      })
      .catch(err => console.error('Error fetching guilds:', err));
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedGuild = guilds.find(g => g.id === selectedGuildId) || guilds[0] || {
    name: serverInfo?.guildName || 'ADAM CORPORATION',
    iconUrl: serverInfo?.iconUrl || '/adam_corp_logo.jpg'
  };

  const filteredGuilds = guilds.filter(g =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const coreNav = [
    { id: 'dashboard', label: 'Overview', icon: Home },
    { id: 'panels', label: 'Panels', icon: Layers },
    { id: 'payment', label: 'Payment', icon: QrCode },
    { id: 'history', label: 'Ticket History', icon: History },
    { id: 'close_dm', label: 'Close DM', icon: MailCheck },
    { id: 'emojis', label: 'Server Emojis', icon: Smile },
  ];

  const manageNav = [
    { id: 'templates', label: 'Templates', icon: FileText },
    { id: 'applications', label: 'Applications', icon: Inbox },
    { id: 'permissions', label: 'Permissions', icon: ShieldCheck },
    { id: 'audit_logs', label: 'Audit Logs', icon: ScrollText },
    { id: 'bot_info', label: 'Bot Info', icon: Bot },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderNavGroup = (label, items) => (
    <div className="space-y-0.5">
      <div className="px-3 pb-1.5 text-[10px] font-mono font-medium text-zinc-600 uppercase tracking-[0.14em]">
        {label}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setCurrentTab(item.id)}
            className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all cursor-pointer ${
              isActive
                ? 'bg-white/[0.08] text-white font-semibold'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] font-normal'
            }`}
          >
            {isActive && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-4 bg-white rounded-full" />
            )}
            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <aside className="w-[248px] shrink-0 bg-[#08080a]/90 backdrop-blur-xl border-r border-white/[0.08] flex flex-col justify-between h-screen sticky top-0 select-none z-20">
      <div className="flex flex-col min-h-0 flex-1">
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-white/[0.06]">
          <img
            src="/adam-logo.svg?v=2"
            alt="ADAM Ticket"
            className="w-7 h-7 rounded-[7px] object-contain shrink-0"
          />
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="font-display font-bold text-[15px] text-white tracking-[-0.03em] truncate">
              ADAM Ticket
            </span>
            <span className="text-[10px] font-mono text-zinc-600 uppercase">v2</span>
          </div>
        </div>

        {/* Server Selector Dropdown (Name & Icon Only) */}
        <div className="p-3 relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsOpen(prev => !prev)}
            className="w-full bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/[0.14] rounded-[10px] px-2.5 py-2 flex items-center justify-between cursor-pointer transition-all"
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <img
                src={selectedGuild?.iconUrl || '/adam_corp_logo.jpg'}
                alt="Server"
                className="w-7 h-7 rounded-md object-cover border border-white/10 shrink-0"
                onError={(e) => { e.target.src = '/adam_corp_logo.jpg'; }}
              />
              <span className="font-semibold text-[12.5px] text-zinc-100 truncate tracking-[-0.01em]">
                {selectedGuild?.name || 'ADAM CORPORATION'}
              </span>
            </div>
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            )}
          </button>

          {isOpen && (
            <div className="absolute left-3 right-3 top-[60px] z-50 bg-[#0d0d10]/98 backdrop-blur-xl border border-white/[0.12] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-2 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find a server..."
                  className="w-full xa-input pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              <div className="max-h-44 overflow-y-auto space-y-0.5 pr-0.5">
                {filteredGuilds.length > 0 ? (
                  filteredGuilds.map((g) => {
                    const isSelected = g.id === selectedGuildId;
                    return (
                      <div
                        key={g.id}
                        onClick={() => {
                          setLocalGuildId(g.id);
                          if (onSelectGuild) onSelectGuild(g.id);
                          setIsOpen(false);
                        }}
                        className={`flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-white/[0.09] text-white'
                            : 'hover:bg-white/[0.05] text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <img
                            src={g.iconUrl || '/adam_corp_logo.jpg'}
                            alt={g.name}
                            className="w-6 h-6 rounded-md object-cover border border-white/10 shrink-0"
                            onError={(e) => { e.target.src = '/adam_corp_logo.jpg'; }}
                          />
                          <span className="text-xs font-medium truncate">{g.name}</span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                      </div>
                    );
                  })
                ) : (
                  <div className="py-3 text-center text-xs text-zinc-500">No servers found.</div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  window.open(botInviteUrl, '_blank');
                  setIsOpen(false);
                }}
                className="w-full xa-btn py-1.5 px-3 text-[11.5px] font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Bot to Server</span>
              </button>
            </div>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
          {renderNavGroup('Core', coreNav)}
          {renderNavGroup('Manage', manageNav)}
        </nav>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-white/[0.06] space-y-2">
        <a
          href={botInviteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full xa-btn-primary py-2 px-3 text-xs justify-between"
        >
          <span className="flex items-center gap-2">
            <Bot className="w-3.5 h-3.5" />
            Invite Bot
          </span>
          <ExternalLink className="w-3 h-3 opacity-70" />
        </a>
        <div className="px-2 py-1 flex items-center justify-between text-[10px] font-mono text-zinc-600 uppercase tracking-wider">
          <span>ADAM CORPORATION</span>
          <span>Console</span>
        </div>
      </div>
    </aside>
  );
}
