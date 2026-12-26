import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Check, Hash, MailCheck } from 'lucide-react';

const BTN_STYLES = {
  Primary: 'bg-[#5865F2] hover:bg-[#4752C4] text-white',
  Secondary: 'bg-[#4E5058] hover:bg-[#6D6F78] text-white',
  Success: 'bg-[#248046] hover:bg-[#1A6334] text-white',
  Danger: 'bg-[#DA373C] hover:bg-[#A12828] text-white',
};

const DEFAULT_CFG = {
  enabled: true,
  includeTranscript: true,
  includeRatingButtons: true,
  showTimestamp: true,
  embedTitle: 'How was your experience?',
  embedColor: '#e11d48',
  descriptionTemplate:
    "Your **{topic}** ticket `{channelName}` was closed.\n\n" +
    "🌐 **Transcript**: [Click here to view your transcript online]({transcriptUrl})\n\n" +
    "⭐ Tap **1–5** below to rate your experience.\n" +
    "⭐ **1–3 stars**: we'll ask for a short reason so we can improve.\n" +
    "⭐ **4–5 stars**: thank you — your rating is logged for the team.",
  footerText: '{guildName} • Your feedback helps us improve',
  ratingButtons: [
    { rating: 1, label: '1', style: 'Secondary' },
    { rating: 2, label: '2', style: 'Secondary' },
    { rating: 3, label: '3', style: 'Secondary' },
    { rating: 4, label: '⭐ 4', style: 'Primary' },
    { rating: 5, label: '⭐ 5', style: 'Success' },
  ],
  modalTitle: 'Feedback Reason',
  modalLabel: 'Why did you give this rating?',
  modalPlaceholder: 'Share a short reason so we can improve...',
  thankYouMessage: '• **Thank you.** We appreciate your rating.',
  feedbackLogChannelId: '',
};

function renderPreviewLines(text) {
  let content = String(text || '')
    .replace(/\{topic\}/gi, 'Support')
    .replace(/\{channelName\}/gi, 'support-susilxtreme')
    .replace(/\{guildName\}/gi, 'ADAM CORPORATION')
    .replace(/\{transcriptUrl\}/gi, 'http://localhost:3001/transcripts/ticket-101');

  return content.split('\n').map((line, idx) => {
    let html = line
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-white">$1</strong>');
    html = html.replace(/`([^`]+)`/g, '<code class="bg-[#1e1f22] text-[#dbdee1] px-1.5 py-[1px] rounded-[4px] font-mono text-[11.5px]">$1</code>');
    html = html.replace(
      /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
      '<span class="text-[#00a8fc] hover:underline cursor-pointer">$1</span>'
    );
    return (
      <div
        key={idx}
        className={line.trim() === '' ? 'h-2.5' : 'leading-[1.45]'}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });
}

export default function CloseDm() {
  const [cfg, setCfg] = useState(DEFAULT_CFG);
  const [defaults, setDefaults] = useState(DEFAULT_CFG);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  useEffect(() => {
    fetch('/api/close-dm')
      .then((r) => r.json())
      .then((data) => {
        if (data.config) setCfg(data.config);
        if (data.defaultConfig) setDefaults(data.defaultConfig);
      })
      .catch((err) => console.error('Failed to load Close DM config:', err));
  }, []);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('adam_admin_token') || sessionStorage.getItem('adam_admin_token');
    return {
      'Content-Type': 'application/json',
      'x-adam-admin-auth': 'authenticated',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/close-dm', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(cfg),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to save Close DM settings.');
      setCfg(data.config);
      setSaveMsg({ error: false, text: 'Close DM settings saved.' });
      setTimeout(() => setSaveMsg(null), 3000);
    } catch (err) {
      setSaveMsg({ error: true, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const updateButton = (idx, field, value) => {
    setCfg((prev) => ({
      ...prev,
      ratingButtons: prev.ratingButtons.map((b, i) => (i === idx ? { ...b, [field]: value } : b)),
    }));
  };

  const insertVar = (token) => {
    setCfg((prev) => ({
      ...prev,
      descriptionTemplate: `${prev.descriptionTemplate || ''}${token}`,
    }));
  };

  const filteredPreviewText = cfg.includeTranscript
    ? cfg.descriptionTemplate
    : String(cfg.descriptionTemplate || '')
        .split('\n')
        .filter((line) => !line.toLowerCase().includes('transcript'))
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

  const renderedFooter = String(cfg.footerText || '')
    .replace(/\{guildName\}/gi, 'ADAM CORPORATION')
    .replace(/\{topic\}/gi, 'Support')
    .replace(/\{channelName\}/gi, 'support-susilxtreme');

  const ToggleRow = ({ label, desc, checked, onToggle }) => (
    <div
      onClick={onToggle}
      className="bg-white/[0.02] border border-white/[0.08] hover:border-white/20 rounded-xl p-3.5 flex items-center justify-between cursor-pointer transition-colors"
    >
      <div className="space-y-0.5 pr-3">
        <div className="text-xs font-semibold text-white">{label}</div>
        {desc && <p className="text-[11px] text-zinc-500">{desc}</p>}
      </div>
      <div
        className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
          checked ? 'bg-white justify-end' : 'bg-white/15 justify-start'
        }`}
      >
        <div className={`w-4 h-4 rounded-full shadow ${checked ? 'bg-black' : 'bg-zinc-400'}`} />
      </div>
    </div>
  );

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <span className="xa-eyebrow">Post-Ticket Automation</span>
          <h1 className="text-[28px] font-display font-bold text-white leading-tight">
            Close Ticket DM
          </h1>
          <p className="text-[13px] text-zinc-400">
            Customize the DM receipt, transcript link, and 1–5 star rating buttons sent when a ticket closes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCfg(defaults)}
            className="xa-btn px-3.5 py-2 text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
            Reset Default
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="xa-btn-primary px-4 py-2 text-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Config Form */}
        <div className="lg:col-span-7 space-y-5">
          {/* Toggles */}
          <div className="xa-card p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-white/[0.06]">
              <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-white">
                <MailCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-display font-bold text-white">DM Behavior</h2>
                <p className="text-[11px] text-zinc-500">Control what gets included in the closed ticket DM.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ToggleRow
                label="Send Close DM"
                desc="DM the ticket opener after close."
                checked={cfg.enabled}
                onToggle={() => setCfg((p) => ({ ...p, enabled: !p.enabled }))}
              />
              <ToggleRow
                label="Include Transcript Link"
                desc="Show online web transcript URL."
                checked={cfg.includeTranscript}
                onToggle={() => setCfg((p) => ({ ...p, includeTranscript: !p.includeTranscript }))}
              />
              <ToggleRow
                label="1–5 Rating Buttons"
                desc="Attach feedback buttons row."
                checked={cfg.includeRatingButtons}
                onToggle={() => setCfg((p) => ({ ...p, includeRatingButtons: !p.includeRatingButtons }))}
              />
              <ToggleRow
                label="Show Timestamp"
                desc="Display close time in footer."
                checked={cfg.showTimestamp}
                onToggle={() => setCfg((p) => ({ ...p, showTimestamp: !p.showTimestamp }))}
              />
            </div>
          </div>

          {/* Embed Editor */}
          <div className="xa-card p-6 space-y-4">
            <h2 className="text-sm font-display font-bold text-white pb-3 border-b border-white/[0.06]">
              Embed Content
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Embed Title</label>
                <input
                  type="text"
                  value={cfg.embedTitle}
                  onChange={(e) => setCfg((p) => ({ ...p, embedTitle: e.target.value }))}
                  className="w-full xa-input px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Accent Color</label>
                <div className="flex items-center gap-2.5 xa-input px-3 py-1.5">
                  <input
                    type="color"
                    value={cfg.embedColor}
                    onChange={(e) => setCfg((p) => ({ ...p, embedColor: e.target.value }))}
                    className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-zinc-200 uppercase">{cfg.embedColor}</span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-zinc-300">Description Template</label>
                <div className="flex items-center gap-1 flex-wrap">
                  {['{topic}', '{channelName}', '{transcriptUrl}', '{guildName}'].map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() => insertVar(tok)}
                      className="px-2 py-0.5 rounded bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] font-mono text-[10px] text-zinc-300 cursor-pointer"
                    >
                      {tok}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={7}
                value={cfg.descriptionTemplate}
                onChange={(e) => setCfg((p) => ({ ...p, descriptionTemplate: e.target.value }))}
                className="w-full xa-input p-3 text-xs font-mono leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Footer Text</label>
                <input
                  type="text"
                  value={cfg.footerText}
                  onChange={(e) => setCfg((p) => ({ ...p, footerText: e.target.value }))}
                  className="w-full xa-input px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Feedback Log Channel ID (Optional)</label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cfg.feedbackLogChannelId}
                    onChange={(e) => setCfg((p) => ({ ...p, feedbackLogChannelId: e.target.value.replace(/[^\d]/g, '') }))}
                    placeholder="Defaults to panel Close Log ID"
                    className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Rating Buttons */}
          <div className="xa-card p-6 space-y-4">
            <h2 className="text-sm font-display font-bold text-white pb-3 border-b border-white/[0.06]">
              Rating Buttons (1–5) & Feedback Modal
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {cfg.ratingButtons.map((btn, idx) => (
                <div key={idx} className="bg-white/[0.02] border border-white/[0.08] rounded-xl p-2.5 space-y-2">
                  <div className="text-[10px] font-mono uppercase text-zinc-500">Star {idx + 1}</div>
                  <input
                    type="text"
                    maxLength={20}
                    value={btn.label}
                    onChange={(e) => updateButton(idx, 'label', e.target.value)}
                    className="w-full xa-input px-2 py-1 text-xs text-center"
                  />
                  <select
                    value={btn.style}
                    onChange={(e) => updateButton(idx, 'style', e.target.value)}
                    className="w-full xa-input px-1.5 py-1 text-[10.5px] cursor-pointer"
                  >
                    <option value="Secondary">Grey</option>
                    <option value="Primary">Blue</option>
                    <option value="Success">Green</option>
                    <option value="Danger">Red</option>
                  </select>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Low-Rating Modal Title (1–3★)</label>
                <input
                  type="text"
                  maxLength={45}
                  value={cfg.modalTitle}
                  onChange={(e) => setCfg((p) => ({ ...p, modalTitle: e.target.value }))}
                  className="w-full xa-input px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Modal Question Label</label>
                <input
                  type="text"
                  maxLength={45}
                  value={cfg.modalLabel}
                  onChange={(e) => setCfg((p) => ({ ...p, modalLabel: e.target.value }))}
                  className="w-full xa-input px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">Thank-You Reply Message</label>
                <input
                  type="text"
                  maxLength={300}
                  value={cfg.thankYouMessage}
                  onChange={(e) => setCfg((p) => ({ ...p, thankYouMessage: e.target.value }))}
                  className="w-full xa-input px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            {saveMsg && (
              <div className={`px-3 py-2 rounded-lg text-[11.5px] font-medium border ${saveMsg.error ? 'bg-rose-500/10 border-rose-500/25 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'}`}>
                {saveMsg.text}
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Discord DM Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-[76px]">
          <div className="xa-card overflow-hidden">
            <div className="h-10 px-4 bg-white/[0.02] border-b border-white/[0.06] flex items-center justify-between">
              <span className="text-[11px] font-mono text-zinc-400">Live DM Preview</span>
              <span className="font-mono uppercase tracking-wider text-[9.5px] px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-400 border border-white/[0.08]">
                {cfg.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>

            <div className={`bg-[#1e1f22] p-5 discord-font transition-opacity ${cfg.enabled ? 'opacity-100' : 'opacity-40'}`}>
              <div className="flex items-start gap-3">
                <img
                  src="/adam_corp_logo.jpg"
                  alt="ADAM CORP"
                  className="w-9 h-9 rounded-full object-cover shrink-0 bg-black ring-1 ring-white/10"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                    <span className="text-[13.5px] font-semibold text-[#f2f3f5] leading-none">
                      ADAM CORPORATION TICKET
                    </span>
                    <span className="inline-flex items-center gap-0.5 bg-[#5865F2] text-white text-[9px] font-semibold px-1.5 py-[2px] rounded-[4px] uppercase leading-none">
                      <Check className="w-2.5 h-2.5 stroke-[3]" /> APP
                    </span>
                    <span className="text-[11px] text-[#949ba4] leading-none">
                      12/26/2026 12:10 PM
                    </span>
                  </div>

                  {/* Embed */}
                  <div
                    className="bg-[#2b2d31] rounded-[4px] border-l-4 p-3.5 space-y-2.5"
                    style={{ borderLeftColor: cfg.embedColor || '#e11d48' }}
                  >
                    <div className="text-[15px] font-semibold text-[#f2f3f5]">
                      {cfg.embedTitle || 'How was your experience?'}
                    </div>

                    <div className="text-[13px] text-[#dbdee1]">
                      {renderPreviewLines(filteredPreviewText)}
                    </div>

                    {(renderedFooter || cfg.showTimestamp) && (
                      <div className="text-[11px] font-medium text-[#b5bac1] pt-1">
                        {renderedFooter}
                        {renderedFooter && cfg.showTimestamp ? ' • ' : ''}
                        {cfg.showTimestamp ? '12/26/2026 12:10 PM' : ''}
                      </div>
                    )}
                  </div>

                  {/* Rating Buttons */}
                  {cfg.includeRatingButtons && (
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      {cfg.ratingButtons.map((btn, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`h-8 px-3.5 rounded-[4px] text-[12.5px] font-medium inline-flex items-center gap-1 cursor-default ${BTN_STYLES[btn.style] || BTN_STYLES.Secondary}`}
                        >
                          {btn.label || idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
