import { 
  Client, 
  GatewayIntentBits, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  StringSelectMenuBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
  Events,
  MessageFlags,
  PermissionFlagsBits
} from 'discord.js';
import dotenv from 'dotenv';
import { dbPanels, dbAuditLogs } from '../db/database.js';
import { 
  handleTicketButtonInteraction, 
  handleTicketSelectMenuInteraction,
  handleTicketControlButtons, 
  handleTicketRatingInteraction, 
  handleTicketSlashCommand,
  rearrangeGuildTickets 
} from './ticketHandler.js';
import { handleUpiQrCommand } from './upiQr.js';
import { handleBinanceCommand, handlePaypalCommand } from './paymentMethods.js';
import { applyBotProfile, startLiveStatusLoop } from './profileManager.js';

dotenv.config();

let clientInstance = null;
let wsBroadcastFn = null;
let watchdogInterval = null;
let consecutiveNotReady = 0;

export const PRIMARY_GUILD_ID = process.env.GUILD_ID || '1521227404335513610';

export function getBotClient() {
  return clientInstance;
}

function startGatewayWatchdog(broadcastWs) {
  if (watchdogInterval) clearInterval(watchdogInterval);
  watchdogInterval = setInterval(() => {
    const active = clientInstance;
    if (!active) return;

    if (active.isReady()) {
      consecutiveNotReady = 0;
      if (!active.guilds.cache.has(PRIMARY_GUILD_ID)) {
        console.warn(`[Discord Bot Watchdog] ⚠️ Bot is online (${active.user?.tag}) but NOT in primary guild ${PRIMARY_GUILD_ID}! Guilds count: ${active.guilds.cache.size}`);
      }
      return;
    }

    consecutiveNotReady++;
    console.warn(`[Discord Bot Watchdog] ⚠️ Client not ready (check ${consecutiveNotReady}, wsStatus=${active.ws?.status})`);
    if (consecutiveNotReady >= 2) {
      consecutiveNotReady = 0;
      console.warn('[Discord Bot Watchdog] 🔁 Rebuilding Discord Gateway client to recover from stuck disconnect...');
      active.destroy().catch(() => {});
      initBot(broadcastWs, 1).catch(() => {});
    }
  }, 5 * 60 * 1000);
  if (typeof watchdogInterval.unref === 'function') watchdogInterval.unref();
}

export async function initBot(broadcastWs, attempt = 1) {
  wsBroadcastFn = broadcastWs;
  const rawToken = process.env.DISCORD_TOKEN;
  const token = rawToken ? rawToken.trim().replace(/^["']|["']$/g, '') : null;

  if (attempt === 1) {
    console.log('[Discord Bot] 🔄 Initializing Discord Bot...');
    console.log(`[Discord Bot] 🔑 DISCORD_TOKEN is present: ${Boolean(token)} (length: ${token ? token.length : 0})`);
  }

  if (!token) {
    console.error('[Discord Bot] ❌ DISCORD_TOKEN is missing or empty in environment variables! Please configure DISCORD_TOKEN in Render Environment.');
    return null;
  }

  // Preflight check to expose Cloudflare 429 / invalid token immediately without hanging 60s
  try {
    const res = await fetch('https://discord.com/api/v10/gateway/bot', {
      headers: { Authorization: `Bot ${token}` },
      signal: AbortSignal.timeout(10000)
    });
    const retryAfter = res.headers.get('retry-after');
    const cfRay = res.headers.get('cf-ray');
    if (res.status === 429) {
      const bodyPreview = await res.text().catch(() => '');
      const waitMs = Math.min(120000, Math.max(10000, retryAfter ? Math.ceil(Number(retryAfter) * 1000) : 30000));
      console.error(`[Discord Bot Preflight] 🚫 HTTP 429 Rate Limited by Discord/Cloudflare on this Render IP! Retry-After: ${retryAfter || 'unknown'}s, CF-Ray: ${cfRay || 'n/a'}. Body: ${bodyPreview.slice(0, 160)}`);
      console.log(`[Discord Bot] ⏳ Waiting ${Math.round(waitMs / 1000)}s due to 429 before retrying (attempt ${attempt + 1})...`);
      setTimeout(() => {
        if (!clientInstance?.isReady()) {
          initBot(broadcastWs, attempt + 1).catch(() => {});
        }
      }, waitMs);
      return null;
    }
    if (res.status === 401) {
      console.error('[Discord Bot Preflight] ❌ HTTP 401 Unauthorized — DISCORD_TOKEN in Render is invalid or was reset!');
      return null;
    }
    console.log(`[Discord Bot Preflight] ✅ Discord REST /gateway/bot reachable (HTTP ${res.status})`);
  } catch (preflightErr) {
    console.warn('[Discord Bot Preflight] ⚠️ Preflight check warning:', preflightErr.message);
  }

  // Use standard non-privileged intents so the bot connects immediately without requiring privileged intent whitelisting
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages
    ]
  });

  clientInstance = client;

  // Debug logger to expose Cloudflare 429s, websocket state, or gateway handshake delays
  client.on('debug', (msg) => {
    if (!client.isReady() || msg.includes('429') || msg.includes('Ready') || msg.includes('Session') || msg.includes('Connecting') || msg.includes('Identif') || msg.includes('Shard') || msg.includes('WS =>')) {
      console.log('[Discord Bot Debug]', msg);
    }
  });

  client.rest.on('rateLimited', (info) => {
    console.warn(`[Discord Bot REST RateLimit] Route: ${info.route}, Limit: ${info.limit}, RetryAfter: ${info.retryAfter}ms, Global: ${info.global}`);
  });

  // Error listeners to prevent unhandled EventEmitter error crashes
  client.on('error', (err) => {
    console.error('[Discord Bot Client Error]', err);
  });

  client.on('warn', (warning) => {
    console.warn('[Discord Bot Client Warning]', warning);
  });

  client.on('shardDisconnect', (event, id) => {
    console.warn(`[Discord Bot] Shard ${id} disconnected (${event.code}). Gateway will attempt reconnect.`);
  });

  client.on('shardReconnecting', (id) => {
    console.log(`[Discord Bot] Shard ${id} reconnecting to Discord Gateway...`);
  });

  client.on('shardError', (error, id) => {
    console.error(`[Discord Bot] Shard ${id} encountered a WebSocket error:`, error.message);
  });

  // ClientReady replaces deprecated ready event in discord.js v14/v15
  client.once(Events.ClientReady, async () => {
    consecutiveNotReady = 0;
    console.log(`[Discord Bot] ✅ Logged in successfully as ${client.user.tag} (guilds: ${client.guilds.cache.size})`);
    if (!client.guilds.cache.has(PRIMARY_GUILD_ID)) {
      console.warn(`[Discord Bot] ⚠️ Primary guild ${PRIMARY_GUILD_ID} is MISSING from bot guilds! Re-invite URL: https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot%20applications.commands`);
      dbAuditLogs.addAuditLog(
        'GUILD_MISSING',
        `Bot started online but is missing from primary server ${PRIMARY_GUILD_ID} (currently in ${client.guilds.cache.size} server(s)).`,
        'System Watchdog'
      );
    }
    try {
      for (const [id, g] of client.guilds.cache) {
        try {
          await g.fetch().catch(() => {});
        } catch (e) {}
      }
      await registerSlashCommands(client);
      const profileRes = await applyBotProfile(client);
      if (profileRes.warnings?.length) {
        console.warn('[Discord Bot] Profile apply warnings:', profileRes.warnings.join(' | '));
      } else {
        console.log(`[Discord Bot] ✨ Applied profile "${profileRes.statusText || 'live members'}" with Vampyre Neon style.`);
      }
      startLiveStatusLoop(client);
      startGatewayWatchdog(broadcastWs);
    } catch (readyErr) {
      console.error('[Discord Bot] Error during ready cache/command registration:', readyErr.message);
    }
  });

  // Auto-apply commands + Vampyre Neon profile whenever the bot joins a server
  client.on(Events.GuildCreate, async (guild) => {
    try {
      await registerSlashCommands(client);
      await applyBotProfile(client);
      console.log(`[Discord Bot] Joined guild "${guild.name}" (${guild.id}) — registered commands & applied profile.`);
      dbAuditLogs.addAuditLog(
        'GUILD_JOINED',
        `Joined server "${guild.name}" (${guild.id}) — registered slash commands & applied profile.`,
        'Discord Gateway'
      );
    } catch (e) {
      console.warn(`[Discord Bot] GuildCreate setup warning:`, e.message);
    }
  });

  // Audit log when bot is kicked, banned, or removed from a guild
  client.on(Events.GuildDelete, async (guild) => {
    const guildName = guild?.name || 'Unknown Server';
    const guildId = guild?.id || 'unknown';
    console.warn(`[Discord Bot] 🚨 Removed/left guild "${guildName}" (${guildId})! Remaining guilds: ${client.guilds.cache.size}`);
    dbAuditLogs.addAuditLog(
      'GUILD_REMOVED',
      `Bot was removed/kicked/banned from server "${guildName}" (${guildId}). Check Server Audit Log and Anti-Nuke whitelist.`,
      'Discord Gateway'
    );
  });

  client.on('interactionCreate', async (interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        if (interaction.commandName === 'panel') {
          const ownerId = process.env.OWNER_ID;
          const isOwner = (ownerId && interaction.user.id === ownerId) || 
                          interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ||
                          interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild);

          if (!isOwner) {
            return interaction.reply({
              content: `🚫 **Access Denied**: You need Administrator or Server Management permissions to deploy panels.`,
              flags: MessageFlags.Ephemeral
            }).catch(() => {});
          }

          await interaction.deferReply({ flags: MessageFlags.Ephemeral }).catch(() => {});

          const channel = interaction.options.getChannel('target_channel') || interaction.channel;
          const panelData = dbPanels.get('default-purchase-panel') || Object.values(dbPanels.all())[0];
          if (!panelData) {
            return interaction.editReply({
              content: '❌ Panel configuration not found.'
            }).catch(() => {});
          }

          await deployPanelEmbed(panelData, channel.id);
          await interaction.editReply({
            content: `✅ Panel deployed to <#${channel.id}>!`
          }).catch(() => {});
        } else if (interaction.commandName === 'ticket') {
          await handleTicketSlashCommand(interaction, wsBroadcastFn);
        } else if (interaction.commandName === 'upi_qr') {
          await handleUpiQrCommand(interaction);
        } else if (interaction.commandName === 'binance') {
          await handleBinanceCommand(interaction);
        } else if (interaction.commandName === 'paypal') {
          await handlePaypalCommand(interaction);
        }
      } else if (interaction.isButton()) {
        if (interaction.customId.startsWith('ticket_create_')) {
          await handleTicketButtonInteraction(interaction, wsBroadcastFn);
        } else if (interaction.customId.startsWith('ticket_close_') || interaction.customId.startsWith('ticket_claim_')) {
          await handleTicketControlButtons(interaction, wsBroadcastFn);
        } else if (interaction.customId.startsWith('ticket_rate_')) {
          await handleTicketRatingInteraction(interaction, wsBroadcastFn);
        } else {
          await interaction.reply({
            content: '⚠️ This button action is no longer recognized. Please re-deploy the panel.',
            flags: MessageFlags.Ephemeral
          }).catch(() => {});
        }
      } else if (interaction.isStringSelectMenu()) {
        if (interaction.customId.startsWith('ticket_select_menu_')) {
          await handleTicketSelectMenuInteraction(interaction, wsBroadcastFn);
        }
      } else if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith('ticket_feedback_modal_')) {
          await handleTicketRatingInteraction(interaction, wsBroadcastFn);
        }
      }
    } catch (err) {
      console.error('[Discord Bot] Error processing interaction:', err);
      // If error is Unknown interaction (10062) or Already acknowledged (40060), don't attempt secondary response
      if (err.code === 10062 || err.code === 40060) return;
      try {
        if (interaction.isRepliable()) {
          if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ content: '❌ An error occurred processing this action.' }).catch(() => {});
          } else {
            await interaction.reply({ content: '❌ An error occurred processing this action.', flags: MessageFlags.Ephemeral }).catch(() => {});
          }
        }
      } catch (replyErr) {
        // Suppress secondary reply failure
      }
    }
  });

  // Real-time message streaming into database and WebSocket for stability and live sync
  client.on(Events.MessageCreate, async (message) => {
    try {
      if (!message.guild || (message.author.bot && message.author.id !== client.user.id)) return;
      
      const { dbTickets } = await import('../db/database.js');
      const tickets = dbTickets.get('tickets', []);
      const ticket = tickets.find(t => t.channelId === message.channel.id && (t.status === 'open' || t.status === 'in_progress'));
      if (!ticket) return;

      const attachments = message.attachments ? Array.from(message.attachments.values()).map(a => ({ name: a.name, url: a.url })) : [];
      const msgItem = {
        id: message.id,
        author: message.author.tag,
        authorAvatar: message.author.displayAvatarURL(),
        content: message.cleanContent || message.content || '',
        attachments,
        timestamp: new Date(message.createdTimestamp).toISOString()
      };

      if (!Array.isArray(ticket.messages)) {
        ticket.messages = [];
      }

      if (!ticket.messages.some(m => m.id === message.id)) {
        ticket.messages.push(msgItem);
        dbTickets.updateTicket(ticket);

        if (wsBroadcastFn) {
          wsBroadcastFn('ticket_message', { ticketId: ticket.id, message: msgItem });
        }
      }
    } catch (err) {
      console.warn('[Discord Bot] Error in real-time message sync:', err.message);
    }
  });

  let timer;
  let loginPromise;
  try {
    console.log(`[Discord Bot] ⏳ Connecting to Discord Gateway via client.login() (attempt ${attempt})...`);
    loginPromise = client.login(token);
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Gateway connection timed out after 60 seconds. Discord Gateway handshake took too long.')), 60000);
    });
    await Promise.race([loginPromise, timeoutPromise]);
    clearTimeout(timer);
    console.log('[Discord Bot] 📡 client.login() connected! Gateway handshake completed.');
    return client;
  } catch (err) {
    clearTimeout(timer);
    if (loginPromise) loginPromise.catch(() => {});
    await client.destroy().catch(() => {});
    console.error(`[Discord Bot] ❌ Login failed (attempt ${attempt}):`, err.message);
    if (err.code === 'TokenInvalid' || err.message?.includes('invalid token')) {
      return null;
    }
    const delayMs = Math.min(30000, 5000 * attempt);
    console.log(`[Discord Bot] 🔁 Retrying Discord Gateway connection with fresh client in ${delayMs / 1000}s...`);
    setTimeout(() => {
      initBot(broadcastWs, attempt + 1).catch(() => {});
    }, delayMs);
    return null;
  }
}

export async function registerSlashCommands(client) {
  try {
    const commands = [
      new SlashCommandBuilder()
        .setName('panel')
        .setDescription('Deploy ticket creation panel embed')
        .addChannelOption(opt => opt.setName('target_channel').setDescription('Channel to deploy panel into')),
      new SlashCommandBuilder()
        .setName('ticket')
        .setDescription('Ticket management commands')
        .addSubcommand(sub => 
          sub.setName('close')
            .setDescription('Close current ticket')
            .addStringOption(opt => opt.setName('reason').setDescription('Reason for closing the ticket'))
        )
        .addSubcommand(sub => 
          sub.setName('claim')
            .setDescription('Claim current ticket')
        )
        .addSubcommand(sub => 
          sub.setName('add')
            .setDescription('Add a user to this ticket')
            .addUserOption(opt => opt.setName('target_user').setDescription('User to add').setRequired(true))
        )
        .addSubcommand(sub => 
          sub.setName('remove')
            .setDescription('Remove a user from this ticket')
            .addUserOption(opt => opt.setName('target_user').setDescription('User to remove').setRequired(true))
        )
        .addSubcommand(sub => 
          sub.setName('rename')
            .setDescription('Rename this ticket channel')
            .addStringOption(opt => opt.setName('new_name').setDescription('New name for ticket channel').setRequired(true))
        ),
      new SlashCommandBuilder()
        .setName('upi_qr')
        .setDescription('Generate a UPI payment QR code for a specific amount')
        .addNumberOption(opt =>
          opt.setName('amount')
            .setDescription('Amount in INR (₹) to be paid')
            .setMinValue(0.01)
            .setRequired(true)
        )
        .addStringOption(opt =>
          opt.setName('note')
            .setDescription('Optional payment note / order reference')
            .setMaxLength(80)
            .setRequired(false)
        ),
      new SlashCommandBuilder()
        .setName('binance')
        .setDescription('Send the Binance Pay payment embed')
        .addStringOption(opt =>
          opt.setName('amount')
            .setDescription('Optional amount (e.g. 10 USDT)')
            .setMaxLength(40)
            .setRequired(false)
        )
        .addStringOption(opt =>
          opt.setName('note')
            .setDescription('Optional payment note / order reference')
            .setMaxLength(80)
            .setRequired(false)
        ),
      new SlashCommandBuilder()
        .setName('paypal')
        .setDescription('Send the PayPal payment embed')
        .addStringOption(opt =>
          opt.setName('amount')
            .setDescription('Optional amount (e.g. $10.00)')
            .setMaxLength(40)
            .setRequired(false)
        )
        .addStringOption(opt =>
          opt.setName('note')
            .setDescription('Optional payment note / order reference')
            .setMaxLength(80)
            .setRequired(false)
        )
    ].map(cmd => cmd.toJSON());

    const rawToken = process.env.DISCORD_TOKEN;
    const token = rawToken ? rawToken.trim().replace(/^["']|["']$/g, '') : '';
    const rest = new REST({ version: '10' }).setToken(token);
    const clientId = process.env.CLIENT_ID || client.user.id;
    const commandNames = commands.map(c => `/${c.name}`).join(', ');

    const targetGuildIds = new Set(client.guilds.cache.map(g => g.id));
    if (process.env.GUILD_ID) targetGuildIds.add(process.env.GUILD_ID);

    const registeredGuilds = [];
    const errors = [];

    if (targetGuildIds.size > 0) {
      for (const guildId of targetGuildIds) {
        try {
          await rest.put(
            Routes.applicationGuildCommands(clientId, guildId),
            { body: commands }
          );
          registeredGuilds.push(guildId);
          console.log(`[Discord Bot] Registered guild slash commands (${commandNames}) in guild ${guildId}`);
        } catch (gErr) {
          errors.push(`Guild ${guildId}: ${gErr.message}`);
          console.error(`[Discord Bot] Error registering commands in guild ${guildId}:`, gErr.message);
        }
      }
    } else {
      await rest.put(
        Routes.applicationCommands(clientId),
        { body: commands }
      );
      console.log(`[Discord Bot] Registered global slash commands (${commandNames})`);
    }
    return { ok: errors.length === 0, commands: commands.map(c => c.name), registeredGuilds, errors };
  } catch (err) {
    console.error('[Discord Bot] Error registering slash commands:', err.message);
    return { ok: false, error: err.message };
  }
}

// Function called by REST API or command to deploy embed to channel
export async function deployPanelEmbed(panelData, channelId) {
  if (!clientInstance || !clientInstance.isReady()) {
    throw new Error('Discord Bot is not connected or logged in yet.');
  }

  const channel = await clientInstance.channels.fetch(channelId);
  if (!channel || !channel.isTextBased()) {
    throw new Error('Target channel not found or is not a text channel.');
  }

  const embedConfig = panelData.embed || {};

  const embed = new EmbedBuilder()
    .setColor(embedConfig.color || '#e11d48');

  if (embedConfig.title && embedConfig.title.trim()) {
    embed.setTitle(embedConfig.title.trim());
  }

  if (embedConfig.description) {
    embed.setDescription(embedConfig.description);
  } else {
    embed.setDescription('Click button below to open a ticket.');
  }

  const isValidUrl = (url) => {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;
    if (trimmed.includes('example.com')) return false;
    return true;
  };

  if (embedConfig.authorName) {
    const authorOptions = { name: embedConfig.authorName };
    if (isValidUrl(embedConfig.authorIconUrl)) {
      authorOptions.iconURL = embedConfig.authorIconUrl.trim();
    }
    if (isValidUrl(embedConfig.authorUrl)) {
      authorOptions.url = embedConfig.authorUrl.trim();
    }
    embed.setAuthor(authorOptions);
  }

  if (isValidUrl(embedConfig.thumbnailUrl)) {
    embed.setThumbnail(embedConfig.thumbnailUrl.trim());
  }

  if (isValidUrl(embedConfig.imageUrl)) {
    embed.setImage(embedConfig.imageUrl.trim());
  }

  if (embedConfig.footerText && embedConfig.footerText.trim()) {
    const footerOptions = { text: embedConfig.footerText.trim() };
    if (isValidUrl(embedConfig.footerIconUrl)) {
      footerOptions.iconURL = embedConfig.footerIconUrl.trim();
    }
    embed.setFooter(footerOptions);
  }

  const components = [];
  const actionRow = new ActionRowBuilder();

  const isSupport = (panelData.id && panelData.id.toLowerCase().includes('support')) ||
                    (panelData.name && panelData.name.toLowerCase().includes('support')) ||
                    (panelData.customTicketName && panelData.customTicketName.toLowerCase().includes('support'));

  let buttons = panelData.buttons && panelData.buttons.length > 0 ? [...panelData.buttons] : [];

  if (buttons.length === 0) {
    if (isSupport) {
      buttons = [
        {
          id: 'support_btn',
          label: 'Get Support',
          style: 'Danger',
          emoji: '🎫',
          customId: 'ticket_create_support'
        }
      ];
    } else {
      buttons = [
        {
          id: 'buy_btn',
          label: 'Buy',
          style: 'Danger',
          emoji: '🛒',
          customId: 'ticket_create_buy'
        }
      ];
    }
  }

  // Ensure button labels match user requirements: "Buy in buy tickets and Get Support in support tickets"
  buttons.forEach(b => {
    let label = b.label || 'Open Ticket';
    let customId = b.customId || `ticket_create_${b.id || 'default'}`;

    if (isSupport) {
      if (!b.label || b.label === 'Open Ticket' || b.label === 'Support') {
        label = 'Get Support';
      }
      if (!b.customId || b.customId === 'ticket_create_default') {
        customId = 'ticket_create_support';
      }
    } else {
      if (!b.label || b.label === 'Open Ticket') {
        label = 'Buy';
      }
      if (!b.customId || b.customId === 'ticket_create_default') {
        customId = 'ticket_create_buy';
      }
    }

    let style = ButtonStyle.Danger;
    if (b.style === 'Primary') style = ButtonStyle.Primary;
    if (b.style === 'Secondary') style = ButtonStyle.Secondary;
    if (b.style === 'Success') style = ButtonStyle.Success;
    if (b.style === 'Danger') style = ButtonStyle.Danger;

    const btn = new ButtonBuilder()
      .setCustomId(customId)
      .setLabel(label)
      .setStyle(style);

    if (b.emoji) {
      btn.setEmoji(b.emoji);
    } else {
      btn.setEmoji(isSupport ? '🎫' : '🛒');
    }

    actionRow.addComponents(btn);
  });

  components.push(actionRow);

  // Check if we can edit an existing message sent by this bot in this channel!
  let existingMessage = null;

  // 1. Check if panelData has a stored messageId for this channel
  if (panelData.deployedMessageId && panelData.deployedChannelId === channelId) {
    try {
      existingMessage = await channel.messages.fetch(panelData.deployedMessageId);
    } catch (e) {
      console.log('[Discord Bot] Stored message not found, searching recent channel messages...');
    }
  }

  // 2. If no stored message found, search recent 50 channel messages for an existing bot message with ticket buttons or select menu
  if (!existingMessage) {
    try {
      const recentMessages = await channel.messages.fetch({ limit: 50 });
      existingMessage = recentMessages.find(msg => 
        msg.author.id === clientInstance.user.id && 
        msg.components?.some(row => row.components?.some(c => 
          c.customId?.startsWith('ticket_create_') || c.customId?.startsWith('ticket_select_menu_')
        ))
      );
    } catch (e) {
      console.log('[Discord Bot] Recent messages search error:', e.message);
    }
  }

  let resultMessage;
  let isEdit = false;

  if (existingMessage) {
    resultMessage = await existingMessage.edit({
      embeds: [embed],
      components
    });
    isEdit = true;
  } else {
    resultMessage = await channel.send({
      embeds: [embed],
      components
    });
  }

  // Update DB with stored messageId and channelId so future updates always edit!
  try {
    const { dbPanels } = await import('../db/database.js');
    const updatedPanel = {
      ...panelData,
      deployedMessageId: resultMessage.id,
      deployedChannelId: channelId
    };
    dbPanels.set(panelData.id, updatedPanel);
  } catch (e) {
    console.error('Error updating panel DB with deployedMessageId:', e);
  }

  return {
    success: true,
    isEdit,
    messageId: resultMessage.id,
    channelId,
    message: isEdit ? 'Updated existing embed message in Discord' : 'Created new embed message in Discord'
  };
}

