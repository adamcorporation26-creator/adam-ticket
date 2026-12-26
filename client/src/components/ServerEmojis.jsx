import React, { useState } from 'react';
import { Smile, Search, Copy, Check, ExternalLink } from 'lucide-react';

export default function ServerEmojis({ emojis = [] }) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [copiedId, setCopiedId] = useState(null);
  const [copiedFormat, setCopiedFormat] = useState(null);

  const handleCopy = (text, type, id) => {
    navigator.clipboard.writeText(text);
    if (type === 'format') {
      setCopiedFormat(id);
      setTimeout(() => setCopiedFormat(null), 2000);
    } else {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const filteredEmojis = emojis.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase());
    if (filterType === 'animated') return matchesSearch && e.animated;
    if (filterType === 'static') return matchesSearch && !e.animated;
    return matchesSearch;
  });

  const animatedCount = emojis.filter(e => e.animated).length;
  const staticCount = emojis.filter(e => !e.animated).length;

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <span className="xa-eyebrow">Assets</span>
          <h1 className="text-[28px] font-display font-bold text-white leading-tight">Server Emojis</h1>
          <p className="text-[13px] text-zinc-400">Copy custom emoji tags for embed descriptions and buttons.</p>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
          <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
            {emojis.length} Total
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
            {animatedCount} Animated
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
            {staticCount} Static
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emojis..."
            className="w-full xa-input pl-9 pr-3 py-2 text-xs"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-white/[0.03] border border-white/[0.08] self-start">
          {[
            { id: 'all', label: `All (${emojis.length})` },
            { id: 'animated', label: `GIF (${animatedCount})` },
            { id: 'static', label: `PNG (${staticCount})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                filterType === tab.id ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3">
        {filteredEmojis.map((emoji) => (
          <div
            key={emoji.id}
            className="group xa-card p-3.5 flex flex-col items-center gap-3 hover:border-white/25 transition-all"
          >
            <div className="w-full flex items-center justify-between text-[9.5px] font-mono">
              <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400 uppercase">
                {emoji.animated ? 'GIF' : 'PNG'}
              </span>
              <a
                href={emoji.url}
                target="_blank"
                rel="noreferrer"
                className="text-zinc-600 hover:text-zinc-200"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="w-14 h-14 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center p-2 group-hover:scale-105 transition-transform">
              <img src={emoji.url} alt={emoji.name} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </div>

            <div className="text-center w-full">
              <div className="font-medium text-xs text-white truncate">:{emoji.name}:</div>
              <div className="text-[10px] text-zinc-600 font-mono truncate">{emoji.id}</div>
            </div>

            <div className="w-full space-y-1">
              <button
                type="button"
                onClick={() => handleCopy(emoji.format, 'format', emoji.id)}
                className={`w-full py-1.5 rounded-lg text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-all ${
                  copiedFormat === emoji.id
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'xa-btn'
                }`}
              >
                {copiedFormat === emoji.id ? <><Check className="w-3 h-3" /> Copied</> : <><Copy className="w-3 h-3" /> Copy Tag</>}
              </button>
              <button
                type="button"
                onClick={() => handleCopy(emoji.name, 'name', emoji.id)}
                className="w-full py-1 text-[10px] text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                {copiedId === emoji.id ? 'Copied Name' : 'Copy Name'}
              </button>
            </div>
          </div>
        ))}

        {filteredEmojis.length === 0 && (
          <div className="col-span-full py-14 text-center text-zinc-500 space-y-2 xa-card">
            <Smile className="w-7 h-7 mx-auto text-zinc-600" />
            <p className="text-xs">No custom server emojis available.</p>
          </div>
        )}
      </div>
    </div>
  );
}
