/**
 * HTML Transcript Generator for ADAM CORPORATION Ticket Bot
 * Clean Discord-dark minimal transcript format with server/ticket metadata,
 * UTC timestamps, circular avatars, and dark attachment boxes.
 */

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatUtcTimestamp(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toUTCString();
  return date.toUTCString();
}

function makeAvatarFallbackDataUri(name) {
  const normalized = String(name || 'U').normalize('NFKD').replace(/[^\x20-\x7E]/g, '').trim();
  const safeChars = normalized
    ? Array.from(normalized).slice(0, 2).join('').toUpperCase()
    : 'U';
  const safe = safeChars
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#1e1f22"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#e5e7eb" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function generateDiscordHtmlTranscript({ ticket, messages = [], guild = null, closedBy = 'Staff' }) {
  const guildNameRaw = guild?.name || 'ADAM CORPORATION';
  const guildName = escapeHtml(guildNameRaw);
  const guildId = escapeHtml(guild?.id || ticket?.guildId || '1521227404335513610');
  const ticketName = escapeHtml((ticket?.ticketName || 'ticket').replace(/^#/, ''));
  const openedBy = escapeHtml(ticket?.authorTag || ticket?.author || 'Unknown');
  const claimedBy = escapeHtml(ticket?.claimedBy || 'Unclaimed');
  const closedBySafe = escapeHtml(closedBy || ticket?.closedBy || 'Staff');
  const generatedAt = formatUtcTimestamp(new Date());

  const messagesHtml = messages.length > 0
    ? messages.map((msg) => {
        const rawAuthor = msg.author || 'System';
        const author = escapeHtml(rawAuthor);
        const timestamp = formatUtcTimestamp(msg.timestamp);
        const fallbackUri = makeAvatarFallbackDataUri(rawAuthor);
        const avatarSrc = msg.authorAvatar ? escapeHtml(msg.authorAvatar) : fallbackUri;
        const content = msg.content ? escapeHtml(msg.content) : '';

        let attachmentsHtml = '';
        if (Array.isArray(msg.attachments) && msg.attachments.length > 0) {
          attachmentsHtml = msg.attachments.map((att) => {
            const name = escapeHtml(att?.name || 'file');
            const url = escapeHtml(att?.url || '#');
            return `<div class="attachment">Attachment: <a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></div>`;
          }).join('');
        }

        return `
      <div class="msg">
        <img class="avatar" src="${avatarSrc}" alt="${author}" onerror="this.onerror=null;this.src='${fallbackUri}'" />
        <div class="msg-body">
          <div class="msg-head">
            <span class="author">${author}</span>
            <span class="time">${timestamp}</span>
          </div>
          ${content ? `<div class="content">${content}</div>` : ''}
          ${attachmentsHtml}
        </div>
      </div>`;
      }).join('\n')
    : '<div class="empty">No messages logged in this ticket.</div>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${guildName} • Ticket Transcript: #${ticketName}</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      background: #313338;
      color: #dbdee1;
      font-family: "gg sans", "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif;
      font-size: 14px;
      line-height: 1.45;
      padding: 20px 24px 40px;
      min-height: 100vh;
    }

    .header {
      padding-bottom: 16px;
      border-bottom: 1px solid #3f4147;
      margin-bottom: 20px;
    }

    .header h1 {
      font-size: 22px;
      font-weight: 700;
      color: #f2f3f5;
      margin-bottom: 10px;
      letter-spacing: -0.01em;
    }

    .meta {
      font-size: 13px;
      color: #b5bac1;
      line-height: 1.55;
    }

    .meta strong {
      color: #f2f3f5;
      font-weight: 600;
    }

    .messages {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .msg {
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }

    .avatar {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      object-fit: cover;
      flex-shrink: 0;
      background: #1e1f22;
      margin-top: 1px;
    }

    .msg-body {
      min-width: 0;
      flex: 1;
    }

    .msg-head {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 2px;
    }

    .author {
      font-size: 14px;
      font-weight: 700;
      color: #f2f3f5;
    }

    .time {
      font-size: 11.5px;
      color: #949ba4;
    }

    .content {
      font-size: 13.5px;
      color: #dbdee1;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .attachment {
      margin-top: 6px;
      display: inline-block;
      background: #2b2d31;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 13px;
      color: #dbdee1;
    }

    .attachment a {
      color: #00a8fc;
      text-decoration: none;
      font-weight: 500;
    }

    .attachment a:hover {
      text-decoration: underline;
    }

    .empty {
      color: #949ba4;
      font-size: 13px;
      padding: 20px 0;
    }
  </style>
</head>
<body>
  <header class="header">
    <h1>${guildName} &bull; Ticket Transcript: #${ticketName}</h1>
    <div class="meta">
      <div>Server: <strong>${guildName}</strong> (${guildId})</div>
      <div>Opened By: <strong>${openedBy}</strong></div>
      <div>Claimed By: <strong>${claimedBy}</strong></div>
      <div>Closed By: <strong>${closedBySafe}</strong></div>
      <div>Generated At: ${generatedAt}</div>
    </div>
  </header>

  <main class="messages">
    ${messagesHtml}
  </main>
</body>
</html>`;
}
