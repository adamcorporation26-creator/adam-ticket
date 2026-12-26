import { ActivityType } from 'discord.js';
import { dbSettings, dbAuditLogs } from '../db/database.js';

export const DISPLAY_NAME_FONTS = Object.freeze([
  { id: 1, name: 'Bangers (Comic)' },
  { id: 2, name: 'BioRhyme (Serif)' },
  { id: 3, name: 'Cherry Bomb (Bubble)' },
  { id: 4, name: 'Chicle (Rounded)' },
  { id: 5, name: 'Compagnon (Mono)' },
  { id: 6, name: 'Museo Moderno' },
  { id: 7, name: 'Neo-Castel (Gothic)' },
  { id: 8, name: 'Pixelify Sans (Pixel)' },
  { id: 9, name: 'Ribes (Decorative)' },
  { id: 10, name: 'Sinistre (Vampyre)' },
  { id: 11, name: 'Default (GG Sans)' },
  { id: 12, name: 'Zilla Slab (Tempo)' },
]);

export const DISPLAY_NAME_EFFECTS = Object.freeze([
  { id: 1, name: 'Solid' },
  { id: 2, name: 'Gradient' },
  { id: 3, name: 'Neon (Glowing Outline)' },
  { id: 4, name: 'Toon' },
  { id: 5, name: 'Pop' },
  { id: 6, name: 'Glow' },
]);

export const DEFAULT_BOT_PROFILE = Object.freeze({
  displayName: 'Adam Corp',
  rawName: 'Adam Corp',
  applyNickname: true,
  fontId: 10,         // Sinistre / "Vampyre"
  effectId: 3,        // Neon (glowing outline)
  colorHex: '#ff0000', // Red (16711680)
  presenceStatus: 'online',
  statusTemplate: '{members} Members',
  bio: 'Discord - https://discord.gg/adamcorp',
});

let statusInterval = null;
let cachedInviteCounts = {
  memberCount: 0,
  onlineCount: 0,
  fetchedAt: 0,
};

export async function getLiveAdamCorpCounts(force = false) {
  const now = Date.now();
  if (!force && cachedInviteCounts.memberCount > 0 && now - cachedInviteCounts.fetchedAt < 60 * 1000) {
    return cachedInviteCounts;
  }

  try {
    const res = await fetch('https://discord.com/api/v10/invites/adamcorp?with_counts=true', {
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      const memberCount = Number(data?.approximate_member_count) || 0;
      const onlineCount = Number(data?.approximate_presence_count) || 0;
      if (memberCount > 0) {
        cachedInviteCounts = { memberCount, onlineCount, fetchedAt: now };
      }
    }
  } catch (err) {
    // Keep last known live value if Discord invite endpoint times out temporarily
  }
  return cachedInviteCounts;
}

export function toBoldSerif(text) {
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

export function hexToColorInt(hex) {
  const clean = String(hex || '#ff0000').replace('#', '').trim();
  const parsed = parseInt(clean, 16);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 0xffffff ? parsed : 16711680;
}

export function getBotProfile() {
  const saved = dbSettings.get('botProfile', {}) || {};
  return {
    ...DEFAULT_BOT_PROFILE,
    ...saved,
    fontId: Number(saved.fontId ?? DEFAULT_BOT_PROFILE.fontId) || 10,
    effectId: Number(saved.effectId ?? DEFAULT_BOT_PROFILE.effectId) || 3,
    colorHex: /^#[0-9a-f]{6}$/i.test(saved.colorHex || '') ? saved.colorHex.toLowerCase() : DEFAULT_BOT_PROFILE.colorHex,
    presenceStatus: ['online', 'idle', 'dnd'].includes(saved.presenceStatus) ? saved.presenceStatus : 'online',
    applyNickname: saved.applyNickname !== undefined ? Boolean(saved.applyNickname) : DEFAULT_BOT_PROFILE.applyNickname,
  };
}

function getTargetGuild(client) {
  if (!client || !client.isReady()) return null;
  const envGuild = process.env.GUILD_ID;
  if (envGuild && client.guilds.cache.has(envGuild)) {
    return client.guilds.cache.get(envGuild);
  }
  return (
    client.guilds.cache.find((g) => g.id === '1521227404335513610' || g.name.normalize('NFKD').toLowerCase().includes('adam')) ||
    client.guilds.cache.first() ||
    null
  );
}

export async function updateLiveMemberStatus(client) {
  if (!client || !client.isReady()) return { ok: false, error: 'Bot is not connected.' };
  const profile = getBotProfile();
  let memberCount = 0;

  try {
    const guild = getTargetGuild(client);
    if (guild) {
      const fetched = await guild.fetch().catch(() => guild);
      memberCount = fetched?.approximateMemberCount || fetched?.memberCount || guild.memberCount || 0;
    } else {
      const liveCounts = await getLiveAdamCorpCounts();
      memberCount = liveCounts.memberCount || client.guilds.cache.reduce((sum, g) => sum + (g.memberCount || 0), 0);
    }

    const template = String(profile.statusTemplate || '{members} Members').trim();
    const statusText = template.replace(/\{members\}/gi, memberCount.toLocaleString('en-US'));

    client.user.setPresence({
      status: profile.presenceStatus,
      activities: [
        {
          name: statusText,
          state: statusText,
          type: ActivityType.Custom,
        },
      ],
    });

    return { ok: true, memberCount, statusText };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function applyDisplayNameStyle(client, profileOverride = null) {
  if (!client || !client.isReady()) return { ok: false, error: 'Bot is not connected.' };
  const profile = profileOverride || getBotProfile();
  const guildIds = client.guilds.cache.map((g) => g.id);
  if (!guildIds.length) return { ok: true, guildsUpdated: 0 };

  const colorInt = hexToColorInt(profile.colorHex);
  const body = {
    display_name_font_id: profile.fontId,
    display_name_effect_id: profile.effectId,
    display_name_colors: [colorInt],
  };

  let updated = 0;
  const warnings = [];
  for (const guildId of guildIds) {
    try {
      await client.rest.patch(`/guilds/${guildId}/members/@me`, { body });
      updated++;
      console.log(`[Bot Profile] Applied display name style (font=${profile.fontId}, effect=${profile.effectId}, color=${profile.colorHex}) in guild ${guildId}`);
    } catch (err) {
      warnings.push(`DisplayNameStyle (${guildId}): ${err.message}`);
    }
  }
  return { ok: warnings.length === 0, guildsUpdated: updated, warnings };
}

export async function applyBotProfile(client) {
  if (!client || !client.isReady()) {
    return { ok: false, error: 'Bot is not connected yet.' };
  }

  const profile = getBotProfile();
  const results = { status: false, bio: false, nickname: false, style: false, warnings: [] };

  // 1. Live server members status
  const statusRes = await updateLiveMemberStatus(client);
  results.status = statusRes.ok;
  results.memberCount = statusRes.memberCount || 0;
  results.statusText = statusRes.statusText || '';
  if (!statusRes.ok && statusRes.error) results.warnings.push(`Status: ${statusRes.error}`);

  // 2. Bio / Application Description
  const bio = String(profile.bio ?? 'Discord - https://discord.gg/adamcorp').slice(0, 400);
  if (client.application) {
    try {
      await client.application.edit({ description: bio });
      results.bio = true;
    } catch (err) {
      results.warnings.push(`Bio: ${err.message}`);
    }
  }

  // 3. Server Nickname (plain ASCII so Discord's native Sinistre/Vampyre font renders properly!)
  const displayName = String(profile.displayName || profile.rawName || '').trim().slice(0, 32);
  if (profile.applyNickname && displayName) {
    for (const guild of client.guilds.cache.values()) {
      try {
        const me = guild.members.me || (await guild.members.fetchMe());
        if (me && me.nickname !== displayName) {
          await me.setNickname(displayName, 'ADAM Ticket Bot Profile Display Name');
        }
        results.nickname = true;
      } catch (err) {
        results.warnings.push(`Nickname (${guild.name}): ${err.message}`);
      }
    }
  }

    // 4. Native Discord Display Name Font & Neon Effect (Sinistre/Vampyre + Neon Red)
    const styleRes = await applyDisplayNameStyle(client, profile);
  results.style = styleRes.ok;
  if (styleRes.warnings?.length) results.warnings.push(...styleRes.warnings);

  dbAuditLogs.addAuditLog(
    'BOT_PROFILE_APPLIED',
    `Applied bot profile "${displayName || 'Adam Corp'}" (font ${profile.fontId}, effect ${profile.effectId}, ${profile.colorHex})`,
    'Bot Profile Manager'
  );

  return { ok: true, ...results };
}

export function startLiveStatusLoop(client) {
  if (statusInterval) clearInterval(statusInterval);
  statusInterval = setInterval(() => {
    if (client && client.isReady()) {
      updateLiveMemberStatus(client).catch(() => {});
    }
  }, 60 * 1000);
}
