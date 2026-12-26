import React, { useState } from 'react';
import {
  ArrowLeft,
  Settings,
  MessageSquare,
  Sliders,
  RotateCcw,
  Trash2,
  Smile,
  X,
  Check
} from 'lucide-react';

export default function ButtonEditor({ button, onUpdate, onDelete, onBack, emojis = [] }) {
  const [activeTab, setActiveTab] = useState('general');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiTab, setEmojiTab] = useState('server');

  if (!button) {
    return (
      <div className="xa-card p-6 text-center text-zinc-500 text-xs">
        No button selected for editing.
      </div>
    );
  }

  const updateField = (field, value) => {
    onUpdate({
      ...button,
      [field]: value
    });
  };

  const handleReset = () => {
    const isSupport = button.id === 'support_btn' || (button.customId && button.customId.includes('support'));
    onUpdate({
      ...button,
      label: isSupport ? 'Get Support' : 'Buy',
      style: 'Danger',
      emoji: isSupport ? '🎫' : '🛒',
      customId: isSupport ? 'ticket_create_support' : 'ticket_create_buy'
    });
  };

  const colorStyles = [
    { name: 'Primary', value: 'Primary', hex: '#5865F2' },
    { name: 'Secondary', value: 'Secondary', hex: '#4E5058' },
    { name: 'Success', value: 'Success', hex: '#248046' },
    { name: 'Danger', value: 'Danger', hex: '#DA373C' },
  ];

  return (
    <div className="xa-card p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
        <div>
          <span className="xa-eyebrow mb-1">Component</span>
          <h2 className="text-base font-display font-bold text-white">
            Edit: {button.label || 'Button'}
          </h2>
        </div>
        <button
          onClick={onBack}
          className="xa-btn p-2 rounded-lg"
          title="Back to Embed Editor"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-white/[0.03] p-1 rounded-[10px] border border-white/[0.08] text-xs">
        {[
          { id: 'general', label: 'General', icon: Settings },
          { id: 'messages', label: 'Messages', icon: MessageSquare },
          { id: 'advanced', label: 'Advanced', icon: Sliders },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer font-medium ${
              activeTab === id
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* GENERAL */}
      {activeTab === 'general' && (
        <div className="space-y-5">
          {/* Style */}
          <div className="space-y-2.5">
            <div>
              <h3 className="text-xs font-semibold text-white">Discord Button Style</h3>
              <p className="text-[11px] text-zinc-500">Choose the visual color style shown in Discord.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {colorStyles.map((c) => {
                const active = (button.style || 'Danger') === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => updateField('style', c.value)}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-white/[0.1] border-white/40 text-white'
                        : 'bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.hex }} />
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Label */}
          <div className="space-y-2 pt-4 border-t border-white/[0.06]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-white">Button Label</label>
              <span className="text-[10px] font-mono text-zinc-500">{(button.label || '').length}/80</span>
            </div>
            <input
              type="text"
              maxLength={80}
              value={button.label || ''}
              onChange={(e) => updateField('label', e.target.value)}
              placeholder="Buy"
              className="w-full xa-input px-3 py-2 text-xs"
            />
          </div>

          {/* Emoji */}
          <div className="space-y-2.5 pt-4 border-t border-white/[0.06] relative">
            <div>
              <h3 className="text-xs font-semibold text-white">Button Emoji</h3>
              <p className="text-[11px] text-zinc-500">Optional Unicode or custom server emoji.</p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.1] flex items-center justify-center text-base overflow-hidden">
                {(() => {
                  if (!button.emoji) return '—';
                  const match = button.emoji.match(/<(a)?:([^:]+):(\d+)>/);
                  if (match) {
                    const isAnim = Boolean(match[1]);
                    const name = match[2];
                    const id = match[3];
                    return (
                      <img
                        src={`https://cdn.discordapp.com/emojis/${id}.${isAnim ? 'gif' : 'png'}`}
                        alt={name}
                        className="w-5 h-5 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    );
                  }
                  return button.emoji;
                })()}
              </div>

              <button
                type="button"
                onClick={() => setShowEmojiPicker(prev => !prev)}
                className="xa-btn px-3 py-2 text-xs"
              >
                <Smile className="w-3.5 h-3.5 text-zinc-400" />
                Change Emoji
              </button>
              {button.emoji && (
                <button
                  type="button"
                  onClick={() => updateField('emoji', '')}
                  className="text-xs text-rose-400 hover:text-rose-300 font-medium cursor-pointer px-2"
                >
                  Remove
                </button>
              )}
            </div>

            {showEmojiPicker && (
              <div className="absolute left-0 top-20 z-30 w-72 bg-[#0d0d10]/98 backdrop-blur-xl border border-white/[0.14] rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.8)] p-3 space-y-2">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <div className="flex items-center gap-1 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => setEmojiTab('server')}
                      className={`px-2 py-1 rounded-md cursor-pointer ${emojiTab === 'server' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'}`}
                    >
                      Server ({emojis.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmojiTab('unicode')}
                      className={`px-2 py-1 rounded-md cursor-pointer ${emojiTab === 'unicode' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'}`}
                    >
                      Unicode
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker(false)}
                    className="text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {emojiTab === 'server' && (
                  <div className="max-h-48 overflow-y-auto grid grid-cols-6 gap-1.5 pt-1">
                    {emojis.length > 0 ? (
                      emojis.map((emoji) => (
                        <button
                          key={emoji.id}
                          type="button"
                          onClick={() => {
                            updateField('emoji', emoji.format);
                            setShowEmojiPicker(false);
                          }}
                          title={`:${emoji.name}:`}
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.12] border border-white/[0.06] flex items-center justify-center transition-all cursor-pointer"
                        >
                          <img src={emoji.url} alt={emoji.name} className="w-5 h-5 object-contain" />
                        </button>
                      ))
                    ) : (
                      <div className="col-span-6 py-4 text-center text-[11px] text-zinc-500">
                        No custom server emojis loaded.
                      </div>
                    )}
                  </div>
                )}

                {emojiTab === 'unicode' && (
                  <div className="max-h-48 overflow-y-auto grid grid-cols-7 gap-1 pt-1 text-base">
                    {[
                      '🛒', '👑', '🔥', '⚡', '🎟️', '🔒', '📦',
                      '💬', '🚀', '💰', '📌', '✅', '❌', '⭐',
                      '💎', '🎯', '📣', '🔔', '🎉', '🎁', '🏆',
                      '💼', '🛡️', '⚙️', '🌐', '📊', '🙋‍♂️', '🤝'
                    ].map((em, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          updateField('emoji', em);
                          setShowEmojiPicker(false);
                        }}
                        className="p-1 rounded-md hover:bg-white/[0.1] flex items-center justify-center cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-4 border-t border-white/[0.06]">
            <button type="button" onClick={handleReset} className="xa-btn px-3 py-1.5 text-xs">
              <RotateCcw className="w-3.5 h-3.5 text-zinc-400" /> Reset
            </button>
            <button
              type="button"
              onClick={() => onDelete(button.id)}
              className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      )}

      {/* MESSAGES */}
      {activeTab === 'messages' && (
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-white">Custom Welcome Message</h3>
            <p className="text-[11px] text-zinc-500">Override the panel greeting for tickets created with this button.</p>
          </div>
          <textarea
            rows={4}
            value={button.welcomeMessage?.content || ''}
            onChange={(e) => updateField('welcomeMessage', { ...button.welcomeMessage, content: e.target.value })}
            placeholder="Leave blank to use default panel welcome message..."
            className="w-full xa-input p-3 text-xs font-mono leading-relaxed"
          />
        </div>
      )}

      {/* ADVANCED */}
      {activeTab === 'advanced' && (
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-white">Button Custom ID</h3>
            <p className="text-[11px] text-zinc-500">Unique Discord interaction identifier for this component.</p>
          </div>
          <input
            type="text"
            value={button.customId || `ticket_create_${button.id}`}
            onChange={(e) => updateField('customId', e.target.value)}
            className="w-full xa-input px-3 py-2 text-xs font-mono text-zinc-200"
          />
        </div>
      )}
    </div>
  );
}
