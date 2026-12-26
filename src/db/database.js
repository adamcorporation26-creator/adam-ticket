import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { 
  isSupabaseConfigured,
  fetchPanelsFromSupabase,
  upsertPanelToSupabase,
  fetchTicketsFromSupabase,
  upsertTicketToSupabase,
  upsertAllTicketsToSupabase,
  fetchSettingsFromSupabase,
  upsertSettingToSupabase,
  fetchAuditLogsFromSupabase,
  upsertAuditLogToSupabase
} from './supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../../data');

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('[Database] Failed to create data directory:', err.message);
  }
}

function getCollectionFile(collectionType) {
  if (!collectionType) return null;
  return path.join(DATA_DIR, `${collectionType}.json`);
}

function readLocalJson(collectionType) {
  const filePath = getCollectionFile(collectionType);
  if (!filePath || !fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (err) {
    console.warn(`[Database] Could not read ${collectionType}.json:`, err.message);
    return null;
  }
}

function writeLocalJson(collectionType, data) {
  const filePath = getCollectionFile(collectionType);
  if (!filePath) return;
  try {
    ensureDataDir();
    const json = JSON.stringify(data, null, 2);
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, json, 'utf8');
    try {
      fs.renameSync(tmpPath, filePath);
    } catch {
      fs.writeFileSync(filePath, json, 'utf8');
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    }
  } catch (err) {
    console.error(`[Database] Failed saving ${collectionType}.json:`, err.message);
  }
}

class SupabaseDatabase {
  constructor(initialData = {}, collectionType = null) {
    this.collectionType = collectionType; // 'panels' | 'tickets' | 'settings' | 'audit_logs'
    const persisted = readLocalJson(collectionType);
    if (persisted) {
      this.data = collectionType === 'tickets' || collectionType === 'audit_logs'
        ? { ...initialData, ...persisted }
        : { ...initialData, ...persisted };
    } else {
      this.data = initialData;
    }
  }

  persistLocal() {
    writeLocalJson(this.collectionType, this.data);
  }

  get(key, defaultValue = null) {
    return this.data[key] !== undefined ? this.data[key] : defaultValue;
  }

  set(key, value) {
    this.data[key] = value;
    this.persistLocal();

    // Asynchronously persist to Supabase in the background
    if (isSupabaseConfigured()) {
      if (this.collectionType === 'panels') {
        upsertPanelToSupabase(key, value).catch(e => console.error('[Supabase Sync Panel Error]', e));
      } else if (this.collectionType === 'tickets' && key === 'tickets') {
        upsertAllTicketsToSupabase(value).catch(e => console.error('[Supabase Sync Tickets Error]', e));
      } else if (this.collectionType === 'settings') {
        upsertSettingToSupabase(key, value).catch(e => console.error('[Supabase Sync Setting Error]', e));
      } else if (this.collectionType === 'audit_logs' && key === 'logs') {
        if (Array.isArray(value) && value.length > 0) {
          upsertAuditLogToSupabase(value[0]).catch(e => console.error('[Supabase Sync Log Error]', e));
        }
      }
    }

    return value;
  }

  // Efficient single-ticket operations to avoid bulk-upserting all tickets on every event
  addTicket(ticket) {
    if (!ticket || !ticket.id) return ticket;
    if (!Array.isArray(this.data.tickets)) {
      this.data.tickets = [];
    }
    const idx = this.data.tickets.findIndex(t => t.id === ticket.id);
    if (idx !== -1) {
      this.data.tickets[idx] = ticket;
    } else {
      this.data.tickets.push(ticket);
    }
    this.persistLocal();

    if (isSupabaseConfigured()) {
      upsertTicketToSupabase(ticket).catch(e => console.error(`[Supabase Ticket Add Error ${ticket.id}]`, e));
    }
    return ticket;
  }

  updateTicket(ticket) {
    if (!ticket || !ticket.id) return ticket;
    if (!Array.isArray(this.data.tickets)) {
      this.data.tickets = [];
    }
    const idx = this.data.tickets.findIndex(t => t.id === ticket.id || (ticket.channelId && t.channelId === ticket.channelId));
    if (idx !== -1) {
      this.data.tickets[idx] = { ...this.data.tickets[idx], ...ticket };
      ticket = this.data.tickets[idx];
    } else {
      this.data.tickets.push(ticket);
    }
    this.persistLocal();

    if (isSupabaseConfigured()) {
      upsertTicketToSupabase(ticket).catch(e => console.error(`[Supabase Ticket Update Error ${ticket.id}]`, e));
    }
    return ticket;
  }

  // Directly log an audit entry
  addAuditLog(action, details, user = 'System') {
    const logItem = {
      id: Date.now(),
      action,
      details,
      user,
      timestamp: new Date().toISOString()
    };
    if (!Array.isArray(this.data.logs)) {
      this.data.logs = [];
    }
    this.data.logs = [logItem, ...this.data.logs.slice(0, 49)];
    this.persistLocal();

    if (isSupabaseConfigured()) {
      upsertAuditLogToSupabase(logItem).catch(e => console.error('[Supabase Log Add Error]', e));
    }
    return logItem;
  }

  all() {
    return this.data;
  }

  // Called during startup to synchronize in-memory cache with Supabase
  syncData(newData) {
    if (newData && typeof newData === 'object') {
      this.data = newData;
      this.persistLocal();
    }
  }
}

// Initial fallback settings and sample panel
export const dbPanels = new SupabaseDatabase({
  'default-purchase-panel': {
    id: 'default-purchase-panel',
    name: 'Purchase Ticket Panel',
    channelType: 'text',
    category: '',
    claimedCategoryId: '',
    showClaimButton: true,
    showCloseButton: true,
    authorCanClaim: false,
    authorCanClose: true,
    supportRoles: [],
    blockedRoles: [],
    customTicketName: 'buy-{USER_NAME}',
    openLogChannel: '',
    closeLogChannel: '',
    embed: {
      authorName: '𝐀𝐃𝐀𝐌 𝐂𝐎𝐑𝐏𝐎𝐑𝐀𝐓𝐈𝐎𝐍 𝐓𝐢𝐜𝐤𝐞𝐭𝐬',
      authorUrl: '',
      authorIconUrl: '',
      title: '',
      titleUrl: '',
      description: '<:140268information:1559615872409272419> Rules\n• Tickets Are For **Purchases** Only.\n• Any Other Requests = **Instant Ban**.\n• Stay **Respectful** Or Risk **Removal**.\n',
      color: '#ff0037',
      thumbnailUrl: '',
      imageUrl: 'https://cdn.discordapp.com/attachments/1469382427985186829/1560177770300973136/image.png',
      footerIconUrl: '',
      footerText: ''
    },
    welcomeMessage: {
      content: '{USER}\n\n**Thank you for choosing ADAM CORPORATION.**\nThis is your **private purchase channel**. Staff who were pinged will assist with **payment** and **access** shortly.\n\n**Please share**\n🔹 The **product or package** you want\n🔹 **Country / currency** if it changes how we invoice\n🔹 Any **prior order or ticket** reference\n\n**House rules**\n🔸 Keep the thread focused — avoid unnecessary pings.\n🔸 Serious buyers only; abuse may lead to **restriction**.',
      embedTitle: 'ADAM CORPORATION • Purchase ticket',
      promptMessage: '**What would you like to purchase?** Reply here with any special instructions for staff.',
      color: '#e11d48'
    },
    buttons: [
      {
        id: 'buy_btn',
        label: 'Buy',
        style: 'Danger',
        emoji: '🛒',
        customId: 'ticket_create_buy'
      }
    ],
    selectionMode: 'buttons',
    permissions: {
      addReactions: true,
      attachFiles: true,
      embedLinks: false,
      sendVoiceMessages: true,
      useExternalEmojis: true,
      useExternalStickers: true,
      useAppCommands: false
    }
  },
  'default-support-panel': {
    id: 'default-support-panel',
    name: 'Support Ticket Panel',
    channelType: 'text',
    category: '',
    claimedCategoryId: '',
    showClaimButton: true,
    showCloseButton: true,
    authorCanClaim: false,
    authorCanClose: true,
    supportRoles: [],
    blockedRoles: [],
    customTicketName: 'support-{USER_NAME}',
    openLogChannel: '',
    closeLogChannel: '',
    embed: {
      authorName: 'ADAM Corporation Support',
      authorUrl: '',
      authorIconUrl: '',
      title: '',
      titleUrl: '',
      description: '<:140268information:1559615872409272419> Rules\n• Tickets Are For **Support** Only.\n• Any Other Requests = **Instant Ban**.\n• Stay **Respectful** Or Risk **Removal**.\n',
      color: '#ff0037',
      thumbnailUrl: '',
      imageUrl: 'https://cdn.discordapp.com/attachments/1469382427985186829/1560177770300973136/image.png',
      footerIconUrl: '',
      footerText: ''
    },
    welcomeMessage: {
      content: '{USER}\n\n**Thank you for reaching out to ADAM CORPORATION.**\nThis is your **private support channel**. Staff who were pinged will assist you shortly.\n\n**Please share**\n🔹 A clear description of your **issue or request**\n🔹 Any **error messages** or screenshots if relevant\n🔹 Any **prior order or ticket** reference\n\n**House rules**\n🔸 Keep the thread focused — avoid unnecessary pings.\n🔸 Stay respectful; abuse may lead to **restriction**.',
      embedTitle: 'ADAM CORPORATION • Support ticket',
      promptMessage: '**How can we help you?** Reply here with extra details or screenshots and staff will assist you shortly.',
      color: '#e11d48'
    },
    buttons: [
      {
        id: 'support_btn',
        label: 'Get Support',
        style: 'Danger',
        emoji: '🎫',
        customId: 'ticket_create_support'
      }
    ],
    selectionMode: 'buttons',
    permissions: {
      addReactions: true,
      attachFiles: true,
      embedLinks: false,
      sendVoiceMessages: true,
      useExternalEmojis: true,
      useExternalStickers: true,
      useAppCommands: false
    }
  }
}, 'panels');

export const dbTickets = new SupabaseDatabase({
  'tickets': []
}, 'tickets');

export const dbSettings = new SupabaseDatabase({
  guildName: 'ADAM CORPORATION',
  memberCount: 0,
  channelsCount: 118,
  rolesCount: 39,
  botsCount: 13,
  emojisCount: 16,
  stickersCount: 4,
  supportRoles: [],
  blockedRoles: [],
  upiAllowedRoleIds: [],
  defaultCategory: '',
  logChannel: ''
}, 'settings');

export const dbAuditLogs = new SupabaseDatabase({
  logs: []
}, 'audit_logs');

// ============================================================================
// DATABASE INITIALIZATION & SUPABASE SYNC
// ============================================================================
export async function initDatabase() {
  ensureDataDir();
  // Ensure initial local snapshot exists so every category is backed on disk
  for (const store of [dbPanels, dbTickets, dbSettings, dbAuditLogs]) {
    const fp = getCollectionFile(store.collectionType);
    if (fp && !fs.existsSync(fp)) {
      store.persistLocal();
    }
  }

  if (!isSupabaseConfigured()) {
    console.log(`[Database] 💾 Local persistent storage active (${DATA_DIR}).`);
    return;
  }

  console.log('[Database] 🔄 Loading all data from Supabase...');
  try {
    // 1. Fetch Panels from Supabase
    const remotePanels = await fetchPanelsFromSupabase();
    if (remotePanels && Object.keys(remotePanels).length > 0) {
      dbPanels.syncData(remotePanels);
      console.log(`[Database]  ✓ Loaded ${Object.keys(remotePanels).length} panel(s) from Supabase.`);
    }

    // 2. Fetch Tickets from Supabase
    const remoteTickets = await fetchTicketsFromSupabase();
    if (remoteTickets && remoteTickets.length > 0) {
      dbTickets.syncData({ tickets: remoteTickets });
      console.log(`[Database]  ✓ Loaded ${remoteTickets.length} ticket(s) from Supabase.`);
    }

    // 3. Fetch Settings from Supabase
    const remoteSettings = await fetchSettingsFromSupabase();
    if (remoteSettings && Object.keys(remoteSettings).length > 0) {
      dbSettings.syncData(remoteSettings);
      console.log(`[Database]  ✓ Loaded settings from Supabase.`);
    }

    // 4. Fetch Audit Logs from Supabase
    const remoteLogs = await fetchAuditLogsFromSupabase();
    if (remoteLogs && remoteLogs.length > 0) {
      dbAuditLogs.syncData({ logs: remoteLogs });
      console.log(`[Database]  ✓ Loaded ${remoteLogs.length} audit log(s) from Supabase.`);
    }

    console.log('[Database] 🚀 Supabase fully loaded and ready!');
  } catch (err) {
    console.error('[Database] ⚠️ Supabase load warning:', err.message);
  }
}
