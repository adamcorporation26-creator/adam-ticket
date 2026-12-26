import React from 'react';
import { Copy, Trash2, Plus, GripVertical, Hash, Check, Link as LinkIcon } from 'lucide-react';

const DISCORD_BTN_STYLES = {
  Primary: 'bg-[#5865F2] hover:bg-[#4752C4] text-white',
  Secondary: 'bg-[#4E5058] hover:bg-[#6D6F78] text-white',
  Success: 'bg-[#248046] hover:bg-[#1A6334] text-white',
  Danger: 'bg-[#DA373C] hover:bg-[#A12828] text-white',
};

export default function DiscordEmbedPreview({
  embedData = {},
  buttons = [],
  selectedButtonId = null,
  onSelectButton,
  onAddButton,
  onDeleteButton,
  embedTitle = 'Embed 1'
}) {
  const {
    authorName = 'ADAM CORPORATION',
    authorIconUrl = '',
    title = '',
    description = 'Welcome to the **ADAM CORPORATION** Store.',
    color = '#e11d48',
    thumbnailUrl = '',
    imageUrl = '',
    footerText = '',
    footerIconUrl = ''
  } = embedData;

  const formatMarkdown = (text) => {
    if (!text) return '';
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let formatted = line;

      formatted = formatted.replace(/&lt;a:([^:]+):(\d+)&gt;|<a:([^:]+):(\d+)>/g, (match, n1, id1, n2, id2) => {
        const id = id1 || id2;
        const name = n1 || n2;
        return `<img src="https://cdn.discordapp.com/emojis/${id}.gif" referrerPolicy="no-referrer" alt="${name}" title=":${name}:" class="w-[18px] h-[18px] inline-block align-text-bottom mx-0.5" />`;
      });

      formatted = formatted.replace(/&lt;:([^:]+):(\d+)&gt;|<:([^:]+):(\d+)>/g, (match, n1, id1, n2, id2) => {
        const id = id1 || id2;
        const name = n1 || n2;
        return `<img src="https://cdn.discordapp.com/emojis/${id}.png" referrerPolicy="no-referrer" alt="${name}" title=":${name}:" class="w-[18px] h-[18px] inline-block align-text-bottom mx-0.5" />`;
      });

      formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-[#f2f3f5]">$1</strong>');
      formatted = formatted.replace(/__(.*?)__/g, '<u class="underline underline-offset-2 decoration-1">$1</u>');
      formatted = formatted.replace(/~~(.*?)~~/g, '<del class="line-through text-[#949ba4]">$1</del>');
      formatted = formatted.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
      formatted = formatted.replace(/_(.*?)_/g, '<em class="italic">$1</em>');
      formatted = formatted.replace(
        /\|\|(.*?)\|\|/g,
        '<span class="bg-[#1e1f22] text-transparent hover:text-[#dbdee1] hover:bg-[#383a40] px-1 rounded-[3px] transition-colors cursor-pointer" title="Spoiler">$1</span>'
      );
      formatted = formatted.replace(
        /`([^`]+)`/g,
        '<code class="bg-[#1e1f22] text-[#dbdee1] px-1.5 py-[1px] rounded-[3px] font-mono text-[11.5px]">$1</code>'
      );

      if (line.trim().startsWith('-#')) {
        return (
          <div key={idx} className="text-[11px] text-[#949ba4] my-0.5">
            <span dangerouslySetInnerHTML={{ __html: formatted.replace('-#', '').trim() }} />
          </div>
        );
      }
      if (line.trim().startsWith('# ')) {
        return (
          <div key={idx} className="text-[17px] font-bold text-[#f2f3f5] mt-1.5 mb-1">
            <span dangerouslySetInnerHTML={{ __html: formatted.replace('# ', '').trim() }} />
          </div>
        );
      }
      if (line.trim().startsWith('## ')) {
        return (
          <div key={idx} className="text-[15px] font-bold text-[#f2f3f5] mt-1 mb-0.5">
            <span dangerouslySetInnerHTML={{ __html: formatted.replace('## ', '').trim() }} />
          </div>
        );
      }
      if (line.trim().startsWith('### ')) {
        return (
          <div key={idx} className="text-[13.5px] font-semibold text-[#f2f3f5] my-0.5">
            <span dangerouslySetInnerHTML={{ __html: formatted.replace('### ', '').trim() }} />
          </div>
        );
      }
      if (line.trim().startsWith('•')) {
        return (
          <div key={idx} className="flex items-start gap-2 my-[2px] pl-1 text-[#dbdee1]">
            <span className="text-[#dbdee1] leading-[1.35]">•</span>
            <span dangerouslySetInnerHTML={{ __html: formatted.replace('•', '').trim() }} />
          </div>
        );
      }
      return (
        <div key={idx} className="min-h-[1.15rem] text-[#dbdee1]" dangerouslySetInnerHTML={{ __html: formatted }} />
      );
    });
  };

  const isValidUrl = (url) => {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (trimmed.startsWith('/') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      if (trimmed.includes('example.com')) return false;
      return true;
    }
    return false;
  };

  const renderBtnEmoji = (emojiStr) => {
    if (!emojiStr) return null;
    const match = emojiStr.match(/<(a)?:([^:]+):(\d+)>/);
    if (match) {
      const isAnim = Boolean(match[1]);
      const name = match[2];
      const id = match[3];
      return (
        <img
          src={`https://cdn.discordapp.com/emojis/${id}.${isAnim ? 'gif' : 'png'}`}
          alt={name}
          className="w-[18px] h-[18px] inline-block object-contain"
          referrerPolicy="no-referrer"
        />
      );
    }
    return <span className="text-[15px] leading-none">{emojiStr}</span>;
  };

  return (
    <div className="xa-card overflow-hidden">
      {/* Studio Preview Top Bar */}
      <div className="h-10 px-4 bg-white/[0.02] border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-1">
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          </div>
          <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
            <Hash className="w-3 h-3 text-zinc-600" />
            {embedTitle}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-zinc-500">
          <span className="font-mono uppercase tracking-wider text-[9.5px] px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-400 border border-white/[0.08]">
            Live Preview
          </span>
        </div>
      </div>

      {/* Authentic Discord Message Canvas */}
      <div className="bg-[#1e1f22] px-5 py-5 discord-font">
        <div className="flex items-start gap-3.5">
          {/* Bot Avatar */}
          <img
            src="/adam-logo.svg?v=2"
            alt="ADAM Ticket"
            className="w-10 h-10 rounded-full object-cover shrink-0 mt-0.5 bg-black ring-1 ring-white/10"
          />

          <div className="flex-1 min-w-0">
            {/* Bot Username + APP badge + Timestamp */}
            <div className="flex items-center gap-1.5 mb-1.5">
              <span className="text-[14px] font-semibold text-[#f2f3f5] leading-none">
                ADAM Ticket
              </span>
              <span className="inline-flex items-center gap-0.5 bg-[#5865F2] text-white text-[9.5px] font-semibold px-1.5 py-[2px] rounded-[4px] leading-none uppercase tracking-wide">
                <Check className="w-2.5 h-2.5 stroke-[3]" />
                APP
              </span>
              <span className="text-[11px] text-[#949ba4] ml-1 leading-none">
                Today at 11:30 PM
              </span>
            </div>

            {/* Authentic Discord Embed Container */}
            <div
              className="bg-[#2b2d31] rounded-[4px] border-l-4 max-w-[520px] px-4 py-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.2)]"
              style={{ borderLeftColor: color || '#e11d48' }}
            >
              <div className="flex gap-4">
                <div className="flex-1 min-w-0 space-y-1.5">
                  {/* Author */}
                  {authorName && (
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-[#f2f3f5]">
                      {isValidUrl(authorIconUrl) && (
                        <img
                          src={authorIconUrl.trim()}
                          referrerPolicy="no-referrer"
                          alt="author"
                          className="w-5 h-5 rounded-full object-cover shrink-0"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      )}
                      <span className="truncate">{authorName}</span>
                    </div>
                  )}

                  {/* Title */}
                  {title && (
                    <div className="text-[15px] font-semibold text-[#f2f3f5] leading-snug">
                      {title}
                    </div>
                  )}

                  {/* Description */}
                  <div className="text-[13px] leading-[1.4] text-[#dbdee1] break-words">
                    {formatMarkdown(description)}
                  </div>
                </div>

                {/* Thumbnail */}
                {isValidUrl(thumbnailUrl) && (
                  <img
                    src={thumbnailUrl.trim()}
                    referrerPolicy="no-referrer"
                    alt="thumbnail"
                    className="w-[76px] h-[76px] rounded-[4px] object-cover shrink-0 self-start"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
              </div>

              {/* Banner Image */}
              {isValidUrl(imageUrl) && (
                <div className="mt-3 rounded-[4px] overflow-hidden max-h-[240px]">
                  <img
                    src={imageUrl.trim()}
                    referrerPolicy="no-referrer"
                    alt="embed banner"
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.parentElement.style.display = 'none'; }}
                  />
                </div>
              )}

              {/* Footer */}
              {footerText && footerText.trim() !== '' && (
                <div className="flex items-center gap-2 mt-2.5 text-[11px] font-medium text-[#b5bac1]">
                  {isValidUrl(footerIconUrl) && (
                    <img
                      src={footerIconUrl.trim()}
                      referrerPolicy="no-referrer"
                      alt="footer icon"
                      className="w-4 h-4 rounded-full object-cover shrink-0"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  )}
                  <span>{footerText}</span>
                </div>
              )}
            </div>

            {/* Authentic Discord Action Buttons Row */}
            {buttons.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                {buttons.map((btn, idx) => {
                  const isSelected = selectedButtonId === btn.id;
                  const styleCls = DISCORD_BTN_STYLES[btn.style] || DISCORD_BTN_STYLES.Danger;
                  return (
                    <button
                      key={btn.id || idx}
                      type="button"
                      onClick={() => onSelectButton && onSelectButton(btn.id)}
                      className={`h-8 px-4 rounded-[3px] text-[13px] font-medium inline-flex items-center gap-2 transition-all cursor-pointer select-none ${styleCls} ${
                        isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1e1f22]' : ''
                      }`}
                    >
                      {renderBtnEmoji(btn.emoji)}
                      <span>{btn.label || 'Open Ticket'}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Minimal Button Builder Bar */}
      <div className="px-4 py-3 bg-black/50 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mr-1">
            Buttons ({buttons.length})
          </span>
          {buttons.map((btn, idx) => {
            const isSelected = selectedButtonId === btn.id;
            return (
              <button
                key={btn.id || idx}
                type="button"
                onClick={() => onSelectButton && onSelectButton(btn.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white text-black border-white'
                    : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:border-white/[0.2] hover:text-white'
                }`}
              >
                <GripVertical className="w-3 h-3 opacity-50" />
                <span>{btn.label || 'Button'}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAddButton}
          className="xa-btn px-2.5 py-1 text-[11px] rounded-md"
        >
          <Plus className="w-3 h-3" />
          <span>Add Button</span>
        </button>
      </div>
    </div>
  );
}
