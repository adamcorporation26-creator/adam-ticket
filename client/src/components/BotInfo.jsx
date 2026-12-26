import React, { useState, useEffect } from 'react';
import { Bot, Sparkles, Save, Check, Radio, Shield, Wifi } from 'lucide-react';

function toBoldSerif(text) {
  let out = '';
  for (const ch of String(text || '')) {
    const code = ch.codePointAt(0);
    if (code >= 0x41 && code <= 0x5a) {
      out += String.fromCodePoint(0x1d400 + (code - 0x41));
    } else if (code >= 0x61 && code <= 0x7a) {
      out += String.fromCodePoint(0x1d41a + (code - 0x61));
    } else if (code >= 0x30 && code <= 0x39) {
      out += String.fromCodePoint(0x1d7ce + (code - 0x30));
    } else {
      out += ch;
    }
  }
  return out;
}

const PRESENCE_META = {
  online: { label: 'Online', color: '#23a55a' },
  idle: { label: 'Idle', color: '#f0b232' },
  dnd: { label: 'Do Not Disturb', color: '#f23f43' },
};

export default function BotInfo() {
  const [profile, setProfile] = useState({
    displayName: '𝐀𝐝𝐚𝐦 𝐂𝐨𝐫𝐩',
    rawName: 'Adam Corp',
    applyNickname: true,
    fontId: 10,
    effectId: 3,
    colorHex: '#ff0000',
    presenceStatus: 'online',
    statusTemplate: '{members} Members',
    bio: 'Discord - https://discord.gg/adamcorp',
  });
  const [fonts, setFonts] = useState([
    { id: 10, name: 'Sinistre (Vampyre)' },
  ]);
  const [effects, setEffects] = useState([
    { id: 3, name: 'Neon (Glowing Outline)' },
  ]);
  const [meta, setMeta] = useState({
    online: false,
    botTag: null,
    botAvatar: '/adam_corp_logo.jpg',
    memberCount: 0,
    guildName: 'ADAM CORPORATION',
    guildsCount: 0,
    ping: 0,
    uptimeMs: 0,
  });

  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  useEffect(() => {
    fetch('/api/bot/profile')
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.fonts) && data.fonts.length) setFonts(data.fonts);
        if (Array.isArray(data.effects) && data.effects.length) setEffects(data.effects);
        setMeta({
          online: Boolean(data.online),
          botTag: data.botTag || null,
          botAvatar: data.botAvatar || '/adam_corp_logo.jpg',
          memberCount: data.memberCount || 0,
          guildName: data.guildName || 'ADAM CORPORATION',
          guildsCount: data.guildsCount || 0,
          ping: data.ping || 0,
          uptimeMs: data.uptimeMs || 0,
        });
      })
      .catch((err) => console.error('Failed to load bot profile:', err));
  }, []);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('adam_admin_token') || sessionStorage.getItem('adam_admin_token');
    return {
      'Content-Type': 'application/json',
      'x-adam-admin-auth': 'authenticated',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const handleApplyVampyreFont = () => {
    const source = profile.rawName || profile.displayName || 'Adam Corp';
    setProfile((prev) => ({
      ...prev,
      displayName: toBoldSerif(source.replace(/[\u{1D400}-\u{1D7FF}]/gu, '') || 'Adam Corp'),
      fontId: 10,
      effectId: 3,
      colorHex: '#ff0000',
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/bot/profile', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save bot profile.');
      }
      setProfile(data.profile);
      setSaveMsg({
        error: false,
        text: data.applyResult?.ok
          ? 'Profile saved and applied live to Discord.'
          : 'Profile saved. It will auto-apply when the Discord bot connects.',
      });
      setTimeout(() => setSaveMsg(null), 4000);
    } catch (err) {
      setSaveMsg({ error: true, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const presence = PRESENCE_META[profile.presenceStatus] || PRESENCE_META.online;
  const renderedStatus = (profile.statusTemplate || '{members} Members').replace(
    /\{members\}/gi,
    Number(meta.memberCount || 0).toLocaleString('en-US')
  );
  const selectedFont = fonts.find((f) => f.id === Number(profile.fontId))?.name || 'Sinistre (Vampyre)';
  const selectedEffect = effects.find((e) => e.id === Number(profile.effectId))?.name || 'Neon (Glowing Outline)';
  const neonGlow =
    Number(profile.effectId) === 3 || Number(profile.effectId) === 6
      ? `0 0 6px ${profile.colorHex}, 0 0 14px ${profile.colorHex}aa, 0 0 26px ${profile.colorHex}66`
      : 'none';

  const formatUptime = (ms) => {
    if (!ms || ms <= 0) return 'Offline';
    const mins = Math.floor(ms / 60000);
    const hrs = Math.floor(mins / 60);
    if (hrs > 0) return `${hrs}h ${mins % 60}m`;
    return `${mins}m`;
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <span className="xa-eyebrow">Bot Identity</span>
          <h1 className="text-[28px] font-display font-bold text-white leading-tight">Bot Info</h1>
          <p className="text-[13px] text-zinc-400">
            Configure the <span className="text-zinc-200">Adam Corp</span> Discord display name, Vampyre Neon effect, live member status, and bio.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[10.5px] font-mono uppercase tracking-wider self-start md:self-auto ${
            meta.online
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
              : 'bg-white/[0.04] border-white/[0.1] text-zinc-400'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${meta.online ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
          {meta.online ? `Online · ${meta.ping}ms` : 'Offline Preview'}
        </span>
      </div>

      {/* Quick Bot Stats Strip */}
      <div className="xa-card overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
          {[
            { label: 'Display Name', value: profile.rawName || 'Adam Corp', icon: Bot },
            { label: 'Live Members', value: Number(meta.memberCount || 0).toLocaleString('en-US'), icon: Radio },
            { label: 'Name Style', value: `Font ${profile.fontId} · Neon`, icon: Sparkles },
            { label: 'Uptime', value: formatUptime(meta.uptimeMs), icon: Wifi },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="p-4 flex items-start justify-between">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500">{label}</div>
                <div className="text-base font-display font-bold text-white truncate">{value}</div>
              </div>
              <Icon className="w-4 h-4 text-zinc-500 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Bot Profile Form */}
        <div className="lg:col-span-7 xa-card p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
            <div>
              <h2 className="text-sm font-display font-bold text-white">Bot Profile & Style</h2>
              <p className="text-[11px] text-zinc-500">Matched from your Security Bot (<code className="font-mono text-zinc-400">font_id: 10, effect_id: 3, #ff0000</code>).</p>
            </div>
            <button
              type="button"
              onClick={handleApplyVampyreFont}
              className="xa-btn px-3 py-1.5 text-[11px]"
            >
              <Sparkles className="w-3.5 h-3.5 text-zinc-300" />
              Apply Vampyre Neon
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Base Name</label>
              <input
                type="text"
                maxLength={32}
                value={profile.rawName}
                onChange={(e) => setProfile((prev) => ({ ...prev, rawName: e.target.value }))}
                placeholder="Adam Corp"
                className="w-full xa-input px-3.5 py-2 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Styled Nickname (Bold Serif)</label>
              <input
                type="text"
                maxLength={32}
                value={profile.displayName}
                onChange={(e) => setProfile((prev) => ({ ...prev, displayName: e.target.value }))}
                placeholder="𝐀𝐝𝐚𝐦 𝐂𝐨𝐫𝐩"
                className="w-full xa-input px-3.5 py-2 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Discord Display Font</label>
              <select
                value={profile.fontId}
                onChange={(e) => setProfile((prev) => ({ ...prev, fontId: Number(e.target.value) }))}
                className="w-full xa-input px-3 py-2 text-xs cursor-pointer"
              >
                {fonts.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id} — {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Display Effect</label>
              <select
                value={profile.effectId}
                onChange={(e) => setProfile((prev) => ({ ...prev, effectId: Number(e.target.value) }))}
                className="w-full xa-input px-3 py-2 text-xs cursor-pointer"
              >
                {effects.map((ef) => (
                  <option key={ef.id} value={ef.id}>
                    {ef.id} — {ef.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Neon Glow Color</label>
              <div className="flex items-center gap-2.5 xa-input px-3 py-1.5">
                <input
                  type="color"
                  value={profile.colorHex}
                  onChange={(e) => setProfile((prev) => ({ ...prev, colorHex: e.target.value }))}
                  className="w-6 h-6 rounded border-0 bg-transparent p-0 cursor-pointer"
                />
                <span className="font-mono text-xs text-zinc-200 uppercase">{profile.colorHex}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Presence Indicator</label>
              <select
                value={profile.presenceStatus}
                onChange={(e) => setProfile((prev) => ({ ...prev, presenceStatus: e.target.value }))}
                className="w-full xa-input px-3 py-2 text-xs cursor-pointer"
              >
                <option value="online">Online</option>
                <option value="idle">Idle</option>
                <option value="dnd">Do Not Disturb</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-zinc-300">
                Live Status Template <span className="text-zinc-500 font-mono text-[10.5px]">(uses {'{members}'})</span>
              </label>
              <input
                type="text"
                maxLength={128}
                value={profile.statusTemplate}
                onChange={(e) => setProfile((prev) => ({ ...prev, statusTemplate: e.target.value }))}
                placeholder="{members} Members"
                className="w-full xa-input px-3.5 py-2 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-zinc-300">Bot Bio / About Me</label>
              <textarea
                rows={2}
                maxLength={400}
                value={profile.bio}
                onChange={(e) => setProfile((prev) => ({ ...prev, bio: e.target.value }))}
                placeholder="Discord - https://discord.gg/adamcorp"
                className="w-full xa-input px-3.5 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div
            onClick={() => setProfile((prev) => ({ ...prev, applyNickname: !prev.applyNickname }))}
            className="bg-white/[0.02] border border-white/[0.08] hover:border-white/20 rounded-xl p-3.5 flex items-center justify-between cursor-pointer transition-colors"
          >
            <div className="space-y-0.5 pr-3">
              <div className="text-xs font-semibold text-white">Auto-apply styled nickname & Neon effect</div>
              <p className="text-[11px] text-zinc-500">Patches <code className="font-mono text-zinc-400">/guilds/:id/members/@me</code> automatically on connect.</p>
            </div>
            <div className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
              profile.applyNickname ? 'bg-white justify-end' : 'bg-white/15 justify-start'
            }`}>
              <div className={`w-4 h-4 rounded-full shadow ${profile.applyNickname ? 'bg-black' : 'bg-zinc-400'}`} />
            </div>
          </div>

          {saveMsg && (
            <div
              className={`px-3 py-2 rounded-lg text-[11.5px] font-medium border ${
                saveMsg.error
                  ? 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
              }`}
            >
              {saveMsg.text}
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button onClick={handleSave} disabled={saving} className="xa-btn-primary px-5 py-2 text-xs">
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Applying...' : 'Save & Apply Profile'}</span>
            </button>
          </div>
        </div>

        {/* Right: Live Discord Profile Card Preview */}
        <div className="lg:col-span-5 xa-card overflow-hidden">
          <div className="h-10 px-4 bg-white/[0.02] border-b border-white/[0.06] flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400">Discord Profile Preview</span>
            <span className="font-mono uppercase tracking-wider text-[9.5px] px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-400 border border-white/[0.08]">
              {selectedEffect.split(' ')[0]}
            </span>
          </div>

          <div className="p-5 bg-[#1e1f22] discord-font">
            <div className="rounded-xl overflow-hidden bg-[#111214] border border-white/[0.06] shadow-2xl">
              {/* Banner */}
              <div
                className="h-24 w-full"
                style={{
                  background: `radial-gradient(circle at 20% 50%, ${profile.colorHex}55, #0a0a0d 72%)`,
                }}
              />

              <div className="px-4 pb-5 relative">
                {/* Avatar + Status Dot */}
                <div className="relative w-[76px] h-[76px] -mt-10 mb-3">
                  <img
                    src={meta.botAvatar || '/adam_corp_logo.jpg'}
                    alt="Adam Corp"
                    className="w-[76px] h-[76px] rounded-full object-cover border-[5px] border-[#111214] bg-black"
                  />
                  <span
                    className="w-5 h-5 rounded-full border-[4px] border-[#111214] absolute bottom-0 right-0"
                    style={{ backgroundColor: presence.color }}
                    title={presence.label}
                  />
                </div>

                {/* Status Bubble */}
                <div className="mb-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#232428] border border-white/[0.08] text-[12px] text-zinc-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{renderedStatus}</span>
                </div>

                {/* Display Name with Neon Glow */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-[22px] font-bold tracking-wide text-white"
                    style={{ textShadow: neonGlow }}
                  >
                    {profile.displayName || profile.rawName || 'Adam Corp'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 bg-[#5865F2] text-white text-[9.5px] font-semibold px-1.5 py-[2px] rounded-[4px] uppercase leading-none">
                    <Check className="w-2.5 h-2.5 stroke-[3]" /> APP
                  </span>
                </div>

                <div className="text-[12px] text-zinc-400 font-mono mt-0.5">
                  {meta.botTag || 'adamcorp#0000'}
                </div>

                {/* Bio */}
                <div className="mt-4 pt-3.5 border-t border-white/[0.08] space-y-1.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    About Me
                  </div>
                  <div className="text-[13px] text-zinc-200 break-words leading-relaxed">
                    {profile.bio}
                  </div>
                </div>

                {/* Applied Style Tags */}
                <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex flex-wrap gap-1.5 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-zinc-300">
                    Font: {selectedFont}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-zinc-300">
                    Effect: {selectedEffect}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded border text-zinc-200"
                    style={{ borderColor: `${profile.colorHex}66`, backgroundColor: `${profile.colorHex}1a` }}
                  >
                    Color: {profile.colorHex.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-[11px] text-zinc-500">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Status automatically refreshes every 60s with live server member count.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
