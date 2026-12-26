import React, { useState, useEffect } from 'react';
import { Bot, Key, Save, Check, Lock, UserCheck, Hash } from 'lucide-react';

export default function Settings({ settings = {}, onSaveSettings }) {
  const [token, setToken] = useState('');
  const [clientId, setClientId] = useState(settings.clientId || '1553095078460002454');
  const [ownerId, setOwnerId] = useState(settings.ownerId || '842417480521089054');
  const [logChannel, setLogChannel] = useState(settings.logChannel || '');
  const [ownerOnly, setOwnerOnly] = useState(settings.ownerOnly !== false);
  const [privateBot, setPrivateBot] = useState(settings.privateBot !== false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings.clientId !== undefined) setClientId(settings.clientId);
    if (settings.ownerId !== undefined) setOwnerId(settings.ownerId);
    if (settings.logChannel !== undefined) setLogChannel(settings.logChannel);
    if (settings.ownerOnly !== undefined) setOwnerOnly(Boolean(settings.ownerOnly));
    if (settings.privateBot !== undefined) setPrivateBot(Boolean(settings.privateBot));
  }, [settings]);

  const handleSave = async () => {
    await onSaveSettings({
      ...settings,
      clientId,
      ownerId,
      ownerOnly,
      privateBot,
      logChannel,
      guildName: settings.guildName || 'ADAM CORPORATION'
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-4xl mx-auto">
      <div className="pb-5 border-b border-white/[0.08] space-y-1.5">
        <span className="xa-eyebrow">Configuration</span>
        <h1 className="text-[28px] font-display font-bold text-white leading-tight">Settings</h1>
        <p className="text-[13px] text-zinc-400">Manage bot access restrictions, credentials, and global log IDs.</p>
      </div>

      {/* Security Controls */}
      <div className="xa-card p-6 space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-white">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-display font-bold text-white">Access Control</h2>
              <p className="text-[11px] text-zinc-500">Restrict bot management and slash commands to the owner ID.</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
            Protected
          </span>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-zinc-500" />
              Bot Owner User ID (OWNER_ID)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Discord User ID"
              className="w-full xa-input px-3.5 py-2.5 text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { title: 'Private Bot Mode', desc: 'Keep the bot unlisted in Discord.', checked: privateBot, onChange: setPrivateBot },
              { title: 'Owner-Only Commands', desc: 'Restrict admin slash commands.', checked: ownerOnly, onChange: setOwnerOnly },
            ].map((opt) => (
              <div
                key={opt.title}
                onClick={() => opt.onChange(!opt.checked)}
                className="bg-white/[0.02] border border-white/[0.08] hover:border-white/20 rounded-xl p-4 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="space-y-0.5 pr-3">
                  <div className="text-xs font-semibold text-white">{opt.title}</div>
                  <p className="text-[11px] text-zinc-500">{opt.desc}</p>
                </div>
                <div className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                  opt.checked ? 'bg-white justify-end' : 'bg-white/15 justify-start'
                }`}>
                  <div className={`w-4 h-4 rounded-full shadow ${opt.checked ? 'bg-black' : 'bg-zinc-400'}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Credentials */}
      <div className="xa-card p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-white/[0.06]">
          <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-white">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-display font-bold text-white">Bot Credentials</h2>
            <p className="text-[11px] text-zinc-500">Environment-backed tokens and global log routing.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-zinc-500" />
              Bot Token (DISCORD_TOKEN)
            </label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Configured via .env file"
              className="w-full xa-input px-3.5 py-2.5 text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Client Application ID</label>
              <input
                type="text"
                inputMode="numeric"
                value={clientId}
                onChange={(e) => setClientId(e.target.value.replace(/[^\d]/g, ''))}
                placeholder="Application ID"
                className="w-full xa-input px-3.5 py-2.5 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Global Log Channel ID</label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={logChannel}
                  onChange={(e) => setLogChannel(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Enter Log Channel ID"
                  className="w-full xa-input pl-8 pr-3.5 py-2.5 text-xs font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} className="xa-btn-primary px-6 py-2.5 text-xs">
          {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          <span>{saved ? 'Saved Successfully' : 'Save Settings'}</span>
        </button>
      </div>
    </div>
  );
}
