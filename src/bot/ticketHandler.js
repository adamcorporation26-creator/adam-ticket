import { 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ChannelType, 
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  AttachmentBuilder,
  MessageFlags,
  StringSelectMenuBuilder
} from 'discord.js';
import { dbPanels, dbTickets, dbSettings, dbAuditLogs } from '../db/database.js';
import { generateDiscordHtmlTranscript } from './transcriptGenerator.js';

export const DEFAULT_CLOSE_DM_CONFIG = Object.freeze({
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
  modalPlaceholder: "Share a short reason so we can improve...",
  thankYouMessage: '• **Thank you.** We appreciate your rating.',
  feedbackLogChannelId: '',
});

const BUTTON_STYLE_MAP = {
  Primary: ButtonStyle.Primary,
  Secondary: ButtonStyle.Secondary,
  Success: ButtonStyle.Success,
  Danger: ButtonStyle.Danger,
};

export function getCloseDmConfig() {
  const saved = dbSettings.get('closeDmConfig', {}) || {};
  const mergedButtons = Array.isArray(saved.ratingButtons) && saved.ratingButtons.length === 5
    ? saved.ratingButtons.map((b, i) => ({
        rating: i + 1,
        label: String(b?.label || DEFAULT_CLOSE_DM_CONFIG.ratingButtons[i].label).slice(0, 20),
        style: BUTTON_STYLE_MAP[b?.style] ? b.style : DEFAULT_CLOSE_DM_CONFIG.ratingButtons[i].style,
      }))
    : DEFAULT_CLOSE_DM_CONFIG.ratingButtons.map((b) => ({ ...b }));

  return {
    ...DEFAULT_CLOSE_DM_CONFIG,
    ...saved,
    enabled: saved.enabled !== undefined ? Boolean(saved.enabled) : true,
    includeTranscript: saved.includeTranscript !== undefined ? Boolean(saved.includeTranscript) : true,
    includeRatingButtons: saved.includeRatingButtons !== undefined ? Boolean(saved.includeRatingButtons) : true,
    showTimestamp: saved.showTimestamp !== undefined ? Boolean(saved.showTimestamp) : true,
    embedColor: /^#[0-9a-f]{6}$/i.test(saved.embedColor || '') ? saved.embedColor.toLowerCase() : DEFAULT_CLOSE_DM_CONFIG.embedColor,
    feedbackLogChannelId: String(saved.feedbackLogChannelId || '').replace(/[^\d]/g, ''),
    ratingButtons: mergedButtons,
  };
}

export function normalizeName(str) {
  if (!str) return '';
  return str.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}


// Serialized per-guild ticket channel delete queue so rapid mass ticket closes
// cannot trip Anti-Nuke channelDelete threshold (2/30s) or heatSystem (55/25 decay).
const guildDeleteQueues = new Map(); // guildId -> { lastDeleteAt: number, chain: Promise<void> }
const SAFE_DELETE_INITIAL_DELAY_MS = 10 * 1000;
const SAFE_DELETE_COOLDOWN_MS = 135 * 1000; // Ensures heat (55, decay 25/min) drops to 0 before next delete

function scheduleSafeChannelDelete(channel, reason = 'Ticket closed by user/staff') {
  const guildId = channel?.guild?.id || 'global';
  const entry = guildDeleteQueues.get(guildId) || { lastDeleteAt: 0, chain: Promise.resolve() };
  guildDeleteQueues.set(guildId, entry);

  const now = Date.now();
  const earliestNext = Math.max(now + SAFE_DELETE_INITIAL_DELAY_MS, entry.lastDeleteAt + SAFE_DELETE_COOLDOWN_MS);
  const isQueued = earliestNext > now + SAFE_DELETE_INITIAL_DELAY_MS;
  entry.lastDeleteAt = earliestNext;

  entry.chain = entry.chain.then(async () => {
    const waitMs = Math.max(0, earliestNext - Date.now());
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    await channel.delete(reason).catch((err) => {
      if (err?.code !== 10003) {
        console.warn(`[Ticket Close] Could not delete #${channel?.name || channel?.id}:`, err.message);
      }
    });
  }).catch(() => {});

  return { isQueued, deleteAtMs: earliestNext, waitSeconds: Math.round((earliestNext - now) / 1000) };
}

/**
 * Handles Button clicks to open a ticket (shows intake modal or creates ticket)
 */
export async function handleTicketButtonInteraction(interaction, broadcastWs) {
  if (!interaction.isButton()) return;

  const { customId, guild, user, member } = interaction;
  if (!customId.startsWith('ticket_create_') || !guild) return;

  try {
    // Acknowledge immediately so Discord never hits the 3-second interaction timeout
    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    }

    const panels = dbPanels.all();
    const panelKey = Object.keys(panels).find(k => 
      panels[k].buttons?.some(b => b.customId === customId)
    ) || (customId.includes('support') ? 'default-support-panel' : 'default-purchase-panel');

    const panel = panels[panelKey] || (customId.includes('support') ? panels['default-support-panel'] : panels['default-purchase-panel']) || Object.values(panels)[0];
    if (!panel) {
      return interaction.editReply({ content: '❌ Ticket panel configuration not found.' });
    }

    // Check blocked roles immediately
    if (panel.blockedRoles && panel.blockedRoles.length > 0) {
      const hasBlockedRole = member.roles.cache.some(r => {
        const rNorm = normalizeName(r.name);
        return panel.blockedRoles.some(b => normalizeName(b) === rNorm || b === r.id);
      });
      if (hasBlockedRole) {
        return interaction.editReply({ content: '🚫 You are blocked from creating tickets.' });
      }
    }

    // Check if the user already has an active open ticket in this server
    const tickets = dbTickets.get('tickets', []);
    const existingOpenTicket = tickets.find(t => 
      t.authorId === user.id && 
      t.guildId === guild.id && 
      (t.status === 'open' || t.status === 'in_progress')
    );

    if (existingOpenTicket) {
      let existingChannel = guild.channels.cache.get(existingOpenTicket.channelId);
      if (!existingChannel) {
        try {
          existingChannel = await guild.channels.fetch(existingOpenTicket.channelId).catch(() => null);
        } catch (e) {
          existingChannel = null;
        }
      }

      if (existingChannel) {
        return interaction.editReply({
          content: `❌ **Ticket Limit Reached**: You already have an open ticket in <#${existingOpenTicket.channelId}>!\n\nPlease resolve or close your existing ticket before opening a new one.`
        });
      } else {
        dbTickets.updateTicket({
          id: existingOpenTicket.id,
          status: 'closed',
          resolvedTime: new Date().toISOString()
        });
      }
    }

    // Determine category type from customId (e.g. ticket_create_support -> 'support')
    const categoryType = customId.replace('ticket_create_', '') || 'buy';

    // Directly create ticket without intake form
    return await createTicketChannelAndPost({ interaction, panel, categoryType, broadcastWs });
  } catch (err) {
    console.error('[Ticket Button] Error processing:', err);
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply({ content: `❌ Error opening ticket: ${err.message}` }).catch(() => {});
    }
    return interaction.reply({ content: `❌ Error opening ticket: ${err.message}`, flags: MessageFlags.Ephemeral }).catch(() => {});
  }
}

/**
 * Handles Dropdown Select Menu interactions on multi-category panels
 */
export async function handleTicketSelectMenuInteraction(interaction, broadcastWs) {
  if (!interaction.isStringSelectMenu()) return;

  const { customId, guild, user, member, values } = interaction;
  if (!customId.startsWith('ticket_select_menu_') || !guild) return;

  try {
    // Acknowledge immediately so Discord never hits the 3-second interaction timeout
    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    }

    const panelId = customId.replace('ticket_select_menu_', '');
    const panel = dbPanels.get(panelId) || Object.values(dbPanels.all())[0];
    if (!panel) {
      return interaction.editReply({ content: '❌ Ticket panel configuration not found.' });
    }

    // Check blocked roles immediately
    if (panel.blockedRoles && panel.blockedRoles.length > 0) {
      const hasBlockedRole = member.roles.cache.some(r => {
        const rNorm = normalizeName(r.name);
        return panel.blockedRoles.some(b => normalizeName(b) === rNorm || b === r.id);
      });
      if (hasBlockedRole) {
        return interaction.editReply({ content: '🚫 You are blocked from creating tickets.' });
      }
    }

    // Check if the user already has an active open ticket in this server
    const tickets = dbTickets.get('tickets', []);
    const existingOpenTicket = tickets.find(t => 
      t.authorId === user.id && 
      t.guildId === guild.id && 
      (t.status === 'open' || t.status === 'in_progress')
    );

    if (existingOpenTicket) {
      let existingChannel = guild.channels.cache.get(existingOpenTicket.channelId);
      if (!existingChannel) {
        try {
          existingChannel = await guild.channels.fetch(existingOpenTicket.channelId).catch(() => null);
        } catch (e) {
          existingChannel = null;
        }
      }

      if (existingChannel) {
        return interaction.editReply({
          content: `❌ **Ticket Limit Reached**: You already have an open ticket in <#${existingOpenTicket.channelId}>!\n\nPlease resolve or close your existing ticket before opening a new one.`
        });
      } else {
        dbTickets.updateTicket({
          id: existingOpenTicket.id,
          status: 'closed',
          resolvedTime: new Date().toISOString()
        });
      }
    }

    const selectedOption = values?.[0] || 'buy';
    const categoryType = selectedOption.replace('ticket_select_', '');

    // Directly create ticket without intake form
    return await createTicketChannelAndPost({ interaction, panel, categoryType, broadcastWs });
  } catch (err) {
    console.error('[Ticket Select Menu] Error processing:', err);
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply({ content: `❌ Error opening ticket: ${err.message}` }).catch(() => {});
    }
    return interaction.reply({ content: `❌ Error opening ticket: ${err.message}`, flags: MessageFlags.Ephemeral }).catch(() => {});
  }
}

export async function createTicketChannelAndPost({ interaction, panel, categoryType = 'buy', intakeData = null, broadcastWs }) {
  const { guild, user } = interaction;

  const safeReply = async (payload) => {
    try {
      if (interaction.deferred || interaction.replied) {
        return await interaction.editReply(payload);
      } else {
        const replyPayload = typeof payload === 'string' ? { content: payload } : { ...payload };
        return await interaction.reply({ ...replyPayload, flags: MessageFlags.Ephemeral });
      }
    } catch (e) {
      if (e.code !== 10062 && e.code !== 40060) {
        console.warn('[Ticket Creation] Reply error:', e.message);
      }
    }
  };

  try {
    const tickets = dbTickets.get('tickets', []);

    // Parse custom ticket channel name e.g. "buy-{USER_NAME}" or "support-{USER_NAME}"
    let ticketChannelName = panel.customTicketName || `${categoryType}-{USER_NAME}`;
    ticketChannelName = ticketChannelName
      .replace(/{USER_NAME}/g, user.username.toLowerCase())
      .replace(/{USERNAME}/g, user.username.toLowerCase())
      .replace(/{USER_ID}/g, user.id);

    // Get sequential ticket count for safe number assignment
    const maxTicketNum = tickets.reduce((max, t) => Math.max(max, Number(t.ticketNumber) || 0), 100);
    const ticketNumber = maxTicketNum + 1;

    let ticketChannel;
    let categoryChannel = null;

    if (panel.channelType === 'thread') {
      ticketChannel = await interaction.channel.threads.create({
        name: ticketChannelName,
        autoArchiveDuration: 1440,
        reason: `Ticket created by ${user.tag}`
      });
      await ticketChannel.members.add(user.id);
    } else {
      const targetCategoryNorm = normalizeName(panel.category || 'tickets');
      categoryChannel = guild.channels.cache.find(c => 
        c.type === ChannelType.GuildCategory && (
          c.id === panel.category || 
          normalizeName(c.name) === targetCategoryNorm ||
          normalizeName(c.name).includes(targetCategoryNorm)
        )
      );

      if (!categoryChannel && panel.category) {
        try {
          const fetchedChannels = await guild.channels.fetch().catch(() => null);
          if (fetchedChannels) {
            categoryChannel = fetchedChannels.find(c => 
              c.type === ChannelType.GuildCategory && (
                c.id === panel.category || 
                normalizeName(c.name) === targetCategoryNorm ||
                normalizeName(c.name).includes(targetCategoryNorm)
              )
            );
          }
        } catch (e) {}
      }

      if (!categoryChannel && panel.category && !/^\d{15,22}$/.test(panel.category)) {
        try {
          categoryChannel = await guild.channels.create({
            name: panel.category,
            type: ChannelType.GuildCategory
          });
        } catch (e) {
          console.log('Could not create category, placing channel in root:', e.message);
        }
      }

      const permissionOverwrites = [
        {
          id: guild.id, // @everyone
          deny: [PermissionFlagsBits.ViewChannel]
        },
        {
          id: user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles
          ]
        },
        {
          id: interaction.client.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageChannels
          ]
        }
      ];

      if (panel.supportRoles && panel.supportRoles.length > 0) {
        guild.roles.cache.forEach(role => {
          const roleNorm = normalizeName(role.name);
          if (panel.supportRoles.some(r => normalizeName(r) === roleNorm || r === role.id)) {
            permissionOverwrites.push({
              id: role.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.ManageMessages
              ]
            });
          }
        });
      }

      ticketChannel = await guild.channels.create({
        name: ticketChannelName,
        type: ChannelType.GuildText,
        parent: categoryChannel ? categoryChannel.id : null,
        permissionOverwrites
      });
    }

    // Support Roles ping text
    const supportRolesList = panel.supportRoles || ['Founder', 'Staff', 'Manager'];
    const pingMentions = [];

    if (guild.roles?.cache) {
      guild.roles.cache.forEach(role => {
        const roleNorm = normalizeName(role.name);
        if (supportRolesList.some(r => normalizeName(r) === roleNorm || r === role.id)) {
          pingMentions.push(`<@&${role.id}>`);
        }
      });
    }

    const rolePingsText = pingMentions.length > 0 ? pingMentions.join(' ') : '@Founder @Staff @Manager';
    const isSupport = categoryType.toLowerCase().includes('support') || (panel.id && panel.id.toLowerCase().includes('support'));
    const categoryName = categoryChannel?.name ||
      (panel.category && !/^\d{15,22}$/.test(panel.category) ? panel.category : (isSupport ? 'Support' : 'Purchase'));

    const thumbnailUrl = panel.embed?.thumbnailUrl && panel.embed.thumbnailUrl.trim() !== ''
      ? panel.embed.thumbnailUrl.trim()
      : (guild.iconURL({ extension: 'gif' }) || guild.iconURL({ extension: 'png' }) || undefined);

    const isBilling = categoryType.toLowerCase().includes('bill') || categoryType.toLowerCase().includes('invoice');

    const defaultEmbedDescription = isSupport
      ? `<@${user.id}>\n\n` +
        `**Thank you for reaching out to ADAM CORPORATION.**\n` +
        `This is your **private support channel**. Staff who were pinged will assist you shortly.\n\n` +
        `**Please share**\n` +
        `🔹 A clear description of your **issue or request**\n` +
        `🔹 Any **error messages** or screenshots if relevant\n` +
        `🔹 Any **prior order or ticket** reference\n\n` +
        `**House rules**\n` +
        `🔸 Keep the thread focused — avoid unnecessary pings.\n` +
        `🔸 Stay respectful; abuse may lead to **restriction**.`
      : isBilling
      ? `<@${user.id}>\n\n` +
        `**Thank you for contacting ADAM CORPORATION Billing Department.**\n` +
        `This is your **private billing channel**. Financial staff will review your inquiry shortly.\n\n` +
        `**Please have ready**\n` +
        `🔹 Your **Invoice Number** or Transaction ID\n` +
        `🔹 Proof of payment / screenshot if applicable\n\n` +
        `**House rules**\n` +
        `🔸 Never share full credit card numbers or account passwords.\n` +
        `🔸 Stay respectful to staff.`
      : `<@${user.id}>\n\n` +
        `**Thank you for choosing ADAM CORPORATION.**\n` +
        `This is your **private purchase channel**. Staff who were pinged will assist with **payment** and **access** shortly.\n\n` +
        `**Please share**\n` +
        `🔹 The **product or package** you want\n` +
        `🔹 **Country / currency** if it changes how we invoice\n` +
        `🔹 Any **prior order or ticket** reference\n\n` +
        `**House rules**\n` +
        `🔸 Keep the thread focused — avoid unnecessary pings.\n` +
        `🔸 Serious buyers only; abuse may lead to **restriction**.`;

    const customWelcome = panel.welcomeMessage?.content?.trim();
    const embedDescription = customWelcome
      ? customWelcome
          .replace(/\{USER\}/gi, `<@${user.id}>`)
          .replace(/\{GUILD_NAME\}/gi, guild.name || 'ADAM CORPORATION')
          .replace(/\{CATEGORY\}/gi, categoryName)
      : defaultEmbedDescription;

    const welcomeEmbed = new EmbedBuilder()
      .setAuthor({ 
        name: panel.welcomeMessage?.embedTitle || `ADAM CORPORATION • ${categoryName} ticket`, 
        iconURL: panel.embed?.authorIconUrl || guild.iconURL({ extension: 'png' }) || undefined 
      })
      .setDescription(embedDescription)
      .setColor(panel.welcomeMessage?.color || panel.embed?.color || '#e11d48');

    if (thumbnailUrl) {
      welcomeEmbed.setThumbnail(thumbnailUrl);
    }

    // Build welcome message action buttons according to separate on/off toggles
    const controlButtons = [];
    if (panel.showClaimButton !== false) {
      controlButtons.push(
        new ButtonBuilder()
          .setCustomId(`ticket_claim_${ticketChannel.id}`)
          .setLabel('Claim Ticket')
          .setStyle(ButtonStyle.Success)
      );
    }
    if (panel.showCloseButton !== false) {
      controlButtons.push(
        new ButtonBuilder()
          .setCustomId(`ticket_close_${ticketChannel.id}`)
          .setLabel('Close Ticket')
          .setStyle(ButtonStyle.Danger)
      );
    }

    const welcomePayload = {
      content: rolePingsText,
      embeds: [welcomeEmbed],
    };
    if (controlButtons.length > 0) {
      welcomePayload.components = [new ActionRowBuilder().addComponents(...controlButtons)];
    }

    // Send role pings + embed + optional buttons
    await ticketChannel.send(welcomePayload);

    // Prompt message below
    const defaultPrompt = isSupport
      ? '**How can we help you?** Reply here with extra details or screenshots and staff will assist you shortly.'
      : isBilling
      ? '**Billing support is ready.** Staff will verify your transaction details shortly.'
      : '**What would you like to purchase?** Reply here with any special instructions for staff.';
    const promptMessage = panel.welcomeMessage?.promptMessage?.trim() || defaultPrompt;
    await ticketChannel.send({ content: promptMessage });

    // Save ticket to DB
    const newTicket = {
      id: `ticket-${ticketNumber}`,
      ticketNumber,
      ticketName: ticketChannelName,
      topic: categoryType ? categoryType.charAt(0).toUpperCase() + categoryType.slice(1) : (panel.category || 'Purchase'),
      status: 'open',
      channelId: ticketChannel.id,
      guildId: guild.id,
      authorId: user.id,
      authorTag: user.tag,
      authorAvatar: user.displayAvatarURL(),
      openTime: new Date().toISOString(),
      resolvedTime: null,
      panelId: panel.id,
      intakeData: intakeData || null,
      messages: [
        { author: 'System', content: `Ticket created by ${user.tag}`, timestamp: new Date().toISOString() }
      ]
    };

    dbTickets.addTicket(newTicket);

    if (broadcastWs) {
      broadcastWs('ticket_created', newTicket);
    }

    // Log to log channel
    const targetLogName = normalizeName((panel.openLogChannel || 'ticket-logs').replace('#', ''));
    let logChannel = guild.channels.cache.find(c => 
      c.isTextBased() && (c.id === panel.openLogChannel || normalizeName(c.name) === targetLogName)
    );
    if (!logChannel) {
      try {
        const fetched = await guild.channels.fetch().catch(() => null);
        if (fetched) {
          logChannel = fetched.find(c => 
            c.isTextBased() && (c.id === panel.openLogChannel || normalizeName(c.name) === targetLogName)
          );
        }
      } catch (e) {}
    }
    if (!logChannel) {
      logChannel = guild.channels.cache.find(c => 
        c.isTextBased() && (normalizeName(c.name).includes('ticket-log') || normalizeName(c.name).includes('log'))
      );
    }

    if (logChannel && logChannel.isTextBased()) {
      const logEmbed = new EmbedBuilder()
        .setTitle('🎟️ Ticket Opened')
        .setColor('#22c55e')
        .addFields(
          { name: '🎫 Ticket', value: `<#${ticketChannel.id}>`, inline: true },
          { name: '👤 Opened By', value: `<@${user.id}> (${user.tag})`, inline: true },
          { name: '📁 Category', value: newTicket.topic, inline: true },
          { name: '📋 Panel Option', value: panel.name || panel.id, inline: true }
        )
        .setTimestamp();

      await logChannel.send({ embeds: [logEmbed] }).catch((e) => console.log('Error sending open log:', e.message));
    }

    return safeReply({
      content: `✅ Your ticket has been created! Go to <#${ticketChannel.id}>`
    });

  } catch (err) {
    console.error('Error handling ticket creation:', err);
    return safeReply({
      content: `❌ Failed to create ticket: ${err.message}`
    });
  }
}

// Handle Close and Claim Ticket buttons inside ticket channel
export async function handleTicketControlButtons(interaction, broadcastWs) {
  if (!interaction.isButton()) return;
  const { customId, channel, user, guild } = interaction;
  if (!guild) return;

  const safeReply = async (payload, ephemeral = false) => {
    try {
      if (interaction.deferred || interaction.replied) {
        return await interaction.editReply(payload);
      } else {
        const replyPayload = typeof payload === 'string' ? { content: payload } : { ...payload };
        if (ephemeral) replyPayload.flags = MessageFlags.Ephemeral;
        return await interaction.reply(replyPayload);
      }
    } catch (e) {
      if (e.code !== 10062 && e.code !== 40060) {
        console.warn('[Control Button] Reply error:', e.message);
      }
    }
  };

  // 1. Initial click on Close Ticket button: verify permission & prompt confirmation
  if (customId.startsWith('ticket_close_') && !customId.startsWith('ticket_close_confirm_') && !customId.startsWith('ticket_close_cancel_')) {
    const tickets = dbTickets.get('tickets', []);
    const targetTicket = tickets.find(t => t.channelId === channel.id);
    const panel = (targetTicket?.panelId && dbPanels.get(targetTicket.panelId)) || dbPanels.get('default-purchase-panel');
    const supportRolesList = panel?.supportRoles || ['Founder', 'Staff', 'Manager'];

    const isAuthor = targetTicket && targetTicket.authorId === user.id;
    const authorCanClose = panel?.authorCanClose !== false;
    const isStaff = interaction.member?.permissions?.has(PermissionFlagsBits.ManageChannels) ||
                    interaction.member?.permissions?.has(PermissionFlagsBits.Administrator) ||
                    interaction.member?.roles?.cache?.some(r => supportRolesList.some(sr => normalizeName(sr) === normalizeName(r.name) || sr === r.id));

    if (!isStaff && !(isAuthor && authorCanClose)) {
      return safeReply({
        content: isAuthor
          ? '🚫 **Access Denied**: Ticket creators are not allowed to close this ticket. Please wait for staff.'
          : '🚫 **Access Denied**: Only the ticket author or support staff can close this ticket.'
      }, true);
    }

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`ticket_close_confirm_${channel.id}`)
        .setLabel('Yes, Close Ticket')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('🔒'),
      new ButtonBuilder()
        .setCustomId(`ticket_close_cancel_${channel.id}`)
        .setLabel('Cancel')
        .setStyle(ButtonStyle.Secondary)
    );

    return safeReply({
      content: '⚠️ **Are you sure you want to close this ticket?**\nA transcript will be generated and saved, and this channel will be closed.',
      components: [confirmRow]
    });
  }

  // 2. Cancellation of ticket close
  if (customId.startsWith('ticket_close_cancel_')) {
    try {
      await interaction.update({
        content: '✅ Ticket closure cancelled.',
        components: []
      });
    } catch (e) {}
    return;
  }

  // 3. Confirmed ticket close
  if (customId.startsWith('ticket_close_confirm_')) {
    try {
      if (!interaction.deferred && !interaction.replied) {
        await interaction.update({
          content: '🔒 **Closing ticket**... Locking channel, archiving messages, and generating transcript...',
          components: []
        }).catch(() => {});
      }
    } catch (e) {}

    const tickets = dbTickets.get('tickets', []);
    const ticketIndex = tickets.findIndex(t => t.channelId === channel.id);
    let targetTicket = ticketIndex !== -1 ? tickets[ticketIndex] : null;

    if (targetTicket) {
      targetTicket.status = 'resolved';
      targetTicket.resolvedTime = new Date().toISOString();
      targetTicket.closedBy = user.tag;
      dbTickets.updateTicket(targetTicket);

      if (broadcastWs) {
        broadcastWs('ticket_closed', targetTicket);
      }

      // Lock channel immediately: hide & revoke send permission from ticket author
      if (targetTicket.authorId) {
        await channel.permissionOverwrites.edit(targetTicket.authorId, {
          ViewChannel: false,
          SendMessages: false
        }).catch(() => {});
      }
    }

    const rawBaseUrl = process.env.APP_URL || process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 3001}`;
    const serverBaseUrl = rawBaseUrl.trim().replace(/\/+$/, '');
    const webTranscriptUrl = targetTicket ? `${serverBaseUrl}/transcripts/${targetTicket.id}` : `${serverBaseUrl}/transcripts/${channel.id}`;

    // Generate complete transcript using multi-page pagination loop (up to 500 messages)
    let messageList = [];
    try {
      let lastId = null;
      while (messageList.length < 500) {
        const fetchOptions = { limit: 100 };
        if (lastId) fetchOptions.before = lastId;
        const fetched = await channel.messages.fetch(fetchOptions).catch(() => null);
        if (!fetched || fetched.size === 0) break;
        const arr = Array.from(fetched.values());
        messageList.push(...arr);
        lastId = arr[arr.length - 1].id;
        if (fetched.size < 100) break;
      }
      messageList.reverse();
    } catch (e) {
      console.log('Error fetching channel messages for transcript:', e.message);
    }

    // Save messages in DB ticket record for dashboard transcript viewer
    if (targetTicket && messageList.length > 0) {
      targetTicket.messages = messageList.map(m => {
        const content = m.cleanContent || m.content || '';
        const attachments = m.attachments ? Array.from(m.attachments.values()).map(a => ({ name: a.name, url: a.url })) : [];
        return {
          author: m.author ? m.author.tag : 'System',
          authorAvatar: m.author ? m.author.displayAvatarURL() : undefined,
          content: content || '',
          attachments,
          timestamp: new Date(m.createdTimestamp).toISOString()
        };
      });
    }

    // Generate HTML Transcript (sent as .html file to both user DM and close log channel)
    let htmlContent = '';
    try {
      htmlContent = generateDiscordHtmlTranscript({
        ticket: targetTicket,
        messages: targetTicket?.messages || [],
        guild,
        closedBy: user.tag
      });
      if (targetTicket) {
        targetTicket.transcriptHtml = htmlContent;
        dbTickets.updateTicket(targetTicket);
      }
    } catch (transcriptErr) {
      console.error('[Ticket Transcript] Error generating HTML transcript:', transcriptErr);
    }

    const htmlBuffer = Buffer.from(htmlContent || 'Transcript generation error', 'utf-8');
    const transcriptFileName = `transcript-${channel.name}.html`;

    // Send DM Receipt + .html transcript file + 1-5 Star Feedback buttons to Ticket Author
    const closeDmCfg = getCloseDmConfig();
    if (closeDmCfg.enabled && targetTicket && targetTicket.authorId) {
      try {
        const ticketAuthor = await interaction.client.users.fetch(targetTicket.authorId).catch(() => null);
        if (ticketAuthor) {
          const topicLabel = targetTicket.topic || 'Support';
          const guildLabel = guild.name || 'ADAM CORPORATION';
          let description = String(closeDmCfg.descriptionTemplate || DEFAULT_CLOSE_DM_CONFIG.descriptionTemplate)
            .replace(/\{topic\}/gi, topicLabel)
            .replace(/\{channelName\}/gi, channel.name)
            .replace(/\{guildName\}/gi, guildLabel)
            .replace(/\{transcriptUrl\}/gi, webTranscriptUrl);

          if (!closeDmCfg.includeTranscript) {
            description = description
              .split('\n')
              .filter((line) => !line.toLowerCase().includes('transcript'))
              .join('\n')
              .replace(/\n{3,}/g, '\n\n')
              .trim();
          }

          const footerText = String(closeDmCfg.footerText || '')
            .replace(/\{guildName\}/gi, guildLabel)
            .replace(/\{topic\}/gi, topicLabel)
            .replace(/\{channelName\}/gi, channel.name)
            .trim();

          const receiptEmbed = new EmbedBuilder()
            .setTitle(closeDmCfg.embedTitle || DEFAULT_CLOSE_DM_CONFIG.embedTitle)
            .setDescription(description || `Your ticket \`${channel.name}\` was closed.`)
            .setColor(closeDmCfg.embedColor || '#e11d48');

          if (footerText) {
            receiptEmbed.setFooter({ text: footerText });
          }
          if (closeDmCfg.showTimestamp) {
            receiptEmbed.setTimestamp();
          }

          const components = [];
          if (closeDmCfg.includeRatingButtons) {
            const ratingRow = new ActionRowBuilder().addComponents(
              closeDmCfg.ratingButtons.map((btn, idx) =>
                new ButtonBuilder()
                  .setCustomId(`ticket_rate_${idx + 1}_${targetTicket.id}`)
                  .setLabel(btn.label || String(idx + 1))
                  .setStyle(BUTTON_STYLE_MAP[btn.style] || ButtonStyle.Secondary)
              )
            );
            components.push(ratingRow);
          }

          const dmFiles = closeDmCfg.includeTranscript
            ? [new AttachmentBuilder(htmlBuffer, { name: transcriptFileName })]
            : [];

          await ticketAuthor.send({
            embeds: [receiptEmbed],
            components,
            files: dmFiles
          }).catch(() => {
            console.log(`Could not send DM receipt to user ${targetTicket.authorId} (user has DMs closed).`);
          });
        }
      } catch (e) {
        console.error('Error sending DM receipt:', e.message);
      }
    }

    const htmlAttachment = new AttachmentBuilder(htmlBuffer, { name: transcriptFileName });

    // Send transcript log embed + .html file to closeLogChannel
    const panel = (targetTicket?.panelId && dbPanels.get(targetTicket.panelId)) || dbPanels.get('default-purchase-panel');
    const targetCloseLogName = normalizeName((panel?.closeLogChannel || 'ticket-logs').replace('#', ''));
    let logChannel = guild.channels.cache.find(c => 
      c.isTextBased() && (c.id === panel?.closeLogChannel || normalizeName(c.name) === targetCloseLogName)
    );
    if (!logChannel) {
      try {
        const fetched = await guild.channels.fetch().catch(() => null);
        if (fetched) {
          logChannel = fetched.find(c => 
            c.isTextBased() && (c.id === panel?.closeLogChannel || normalizeName(c.name) === targetCloseLogName)
          );
        }
      } catch (e) {}
    }
    if (!logChannel) {
      logChannel = guild.channels.cache.find(c => 
        c.isTextBased() && (normalizeName(c.name).includes('ticket-log') || normalizeName(c.name).includes('log'))
      );
    }

    if (logChannel && logChannel.isTextBased()) {
      const logEmbed = new EmbedBuilder()
        .setTitle('🔒 Ticket Closed — Transcript')
        .setColor('#e11d48')
        .addFields(
          { name: '🎫 Ticket Name', value: `#${channel.name}`, inline: true },
          { name: '👤 Opened By', value: targetTicket ? `<@${targetTicket.authorId}>` : 'Unknown', inline: true },
          { name: '🔒 Closed By', value: `<@${user.id}> (${user.tag})`, inline: true },
          { name: '📁 Category', value: targetTicket?.topic || panel?.category || 'Purchase', inline: true },
          { name: '📋 Panel Option', value: panel?.name || panel?.id || 'Purchase Ticket', inline: true },
          { name: '💬 Total Messages', value: `${messageList.length}`, inline: true },
          { name: '📅 Date & Time', value: new Date().toLocaleString(), inline: true },
          { name: '🌐 Web Transcript', value: `[View Full Interactive Transcript Online](${webTranscriptUrl})`, inline: false }
        )
        .setFooter({ text: 'ADAM CORPORATION • Ticket Logs' })
        .setTimestamp();

      await logChannel.send({
        embeds: [logEmbed],
        files: [htmlAttachment]
      }).catch(e => console.error('Error sending log transcript to channel:', e));
    }

    // Notify channel and schedule safe serialized delete (prevents Anti-Nuke mass channel-delete bans)
    const delPlan = scheduleSafeChannelDelete(channel, 'Ticket closed by user/staff');
    const countdownMsg = delPlan.isQueued
      ? `🔒 **Ticket Closed**: Transcript saved and user removed. Safe auto-delete queued (~${delPlan.waitSeconds}s) to prevent Anti-Nuke rate triggers.`
      : '🔒 **Ticket Closed**: Transcript saved. This channel will be permanently deleted in 10 seconds...';

    await channel.send({
      content: countdownMsg
    }).catch(() => {});
  }

  // 4. Handle Claim Button
  if (customId.startsWith('ticket_claim_')) {
    const tickets = dbTickets.get('tickets', []);
    const ticketIndex = tickets.findIndex(t => t.channelId === channel.id);
    const targetTicket = ticketIndex !== -1 ? tickets[ticketIndex] : null;
    const panel = (targetTicket?.panelId && dbPanels.get(targetTicket.panelId)) || dbPanels.get('default-purchase-panel');

    // Enforce creator claim restriction (default: ticket creator cannot claim their own ticket)
    const authorCanClaim = Boolean(panel?.authorCanClaim);
    if (targetTicket && targetTicket.authorId === user.id && !authorCanClaim) {
      return safeReply({
        content: '🚫 **Claim Restricted**: The ticket creator cannot claim their own ticket. Only staff members can claim tickets.'
      }, true);
    }

    try {
      if (!interaction.deferred && !interaction.replied) {
        await interaction.deferReply().catch(() => {});
      }
    } catch (e) {}

    const movedCatName = await moveTicketToClaimedCategory({ guild, channel, panel });
    await safeReply({
      content: movedCatName
        ? `✅ Ticket claimed by <@${user.id}> and moved to **${movedCatName}**.`
        : `✅ Ticket claimed by <@${user.id}>!`
    });

    if (targetTicket) {
      targetTicket.status = 'in_progress';
      targetTicket.claimedBy = user.tag;
      dbTickets.updateTicket(targetTicket);
      if (broadcastWs) broadcastWs('ticket_updated', targetTicket);
    }
  }
}

async function moveTicketToClaimedCategory({ guild, channel, panel }) {
  const claimedCatId = String(panel?.claimedCategoryId || '').trim();
  if (!claimedCatId || !channel?.setParent || !guild) return null;

  let categoryChannel = guild.channels.cache.find(
    (c) => c.type === ChannelType.GuildCategory && c.id === claimedCatId
  );

  if (!categoryChannel) {
    try {
      const fetched = await guild.channels.fetch(claimedCatId).catch(() => null);
      if (fetched && fetched.type === ChannelType.GuildCategory) {
        categoryChannel = fetched;
      }
    } catch (e) {}
  }

  if (!categoryChannel) {
    console.warn(`[Ticket Claim] Claimed Category ID "${claimedCatId}" not found in guild ${guild.id}.`);
    return null;
  }

  if (channel.parentId !== categoryChannel.id) {
    await channel.setParent(categoryChannel.id, { lockPermissions: false }).catch((err) => {
      console.error('Error moving channel to claimed category:', err.message);
    });
  }
  return categoryChannel.name;
}

// Handle star rating button clicks (1-5 stars) and feedback modal submission
export async function handleTicketRatingInteraction(interaction, broadcastWs) {
  const safeReply = async (payload, ephemeral = true) => {
    try {
      if (interaction.deferred || interaction.replied) {
        return await interaction.editReply(payload);
      } else {
        const replyPayload = typeof payload === 'string' ? { content: payload } : { ...payload };
        if (ephemeral && interaction.guild) replyPayload.flags = MessageFlags.Ephemeral;
        return await interaction.reply(replyPayload);
      }
    } catch (e) {
      if (e.code !== 10062 && e.code !== 40060) {
        console.warn('[Rating Button] Reply error:', e.message);
      }
    }
  };

  // 1. Star Rating Button Click
  const closeDmCfg = getCloseDmConfig();
  if (interaction.isButton() && interaction.customId.startsWith('ticket_rate_')) {
    const parts = interaction.customId.split('_');
    const stars = parseInt(parts[2]);
    const ticketId = parts.slice(3).join('_');

    if (stars <= 3) {
      // 1-3 stars: Show modal asking for a reason
      const modal = new ModalBuilder()
        .setCustomId(`ticket_feedback_modal_${stars}_${ticketId}`)
        .setTitle((closeDmCfg.modalTitle || 'Feedback Reason').slice(0, 45));

      const feedbackInput = new TextInputBuilder()
        .setCustomId('feedback_reason')
        .setLabel((closeDmCfg.modalLabel || 'Why did you give this rating?').slice(0, 45))
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder((closeDmCfg.modalPlaceholder || 'Share a short reason so we can improve...').slice(0, 100))
        .setRequired(false)
        .setMaxLength(500);

      const firstRow = new ActionRowBuilder().addComponents(feedbackInput);
      modal.addComponents(firstRow);

      try {
        await interaction.showModal(modal);
      } catch (err) {
        console.warn('[Discord Bot] Error showing feedback modal:', err.message);
      }
      return;
    } else {
      // 4-5 stars: Log rating immediately and reply
      const tickets = dbTickets.get('tickets', []);
      const ticketIndex = tickets.findIndex(t => t.id === ticketId || t.ticketName === ticketId);
      let updatedTicket = null;

      if (ticketIndex !== -1) {
        tickets[ticketIndex].rating = stars;
        tickets[ticketIndex].feedback = 'Logged for team (4-5 stars)';
        tickets[ticketIndex].feedbackTime = new Date().toISOString();
        updatedTicket = dbTickets.updateTicket(tickets[ticketIndex]);
        if (broadcastWs) broadcastWs('ticket_updated', updatedTicket);
      }

      await safeReply({
        content: closeDmCfg.thankYouMessage || '• **Thank you.** We appreciate your rating.'
      }, true);

      // Post Feedback Log to Guild Log Channel
      sendFeedbackLogToGuild(interaction, updatedTicket, stars, 'Logged for team (4-5 stars)');
      return;
    }
  }

  // 2. Feedback Modal Submission (1-3 stars reason)
  if (interaction.isModalSubmit() && interaction.customId.startsWith('ticket_feedback_modal_')) {
    const parts = interaction.customId.split('_');
    const stars = parseInt(parts[3]);
    const ticketId = parts.slice(4).join('_');
    const userMessage = interaction.fields.getTextInputValue('feedback_reason') || 'No additional details provided';

    // Update DB record
    const tickets = dbTickets.get('tickets', []);
    const ticketIndex = tickets.findIndex(t => t.id === ticketId || t.ticketName === ticketId);
    let updatedTicket = null;

    if (ticketIndex !== -1) {
      tickets[ticketIndex].rating = stars;
      tickets[ticketIndex].feedback = userMessage;
      tickets[ticketIndex].feedbackTime = new Date().toISOString();
      updatedTicket = dbTickets.updateTicket(tickets[ticketIndex]);
      if (broadcastWs) broadcastWs('ticket_updated', updatedTicket);
    }

    await safeReply({
      content: closeDmCfg.thankYouMessage || '• **Thank you.** We appreciate your rating.'
    }, true);

    // Post Feedback Log to Guild Log Channel
    sendFeedbackLogToGuild(interaction, updatedTicket, stars, userMessage);
  }
}

async function sendFeedbackLogToGuild(interaction, ticket, stars, feedbackText) {
  const client = interaction.client;
  const targetGuildId = ticket?.guildId || process.env.GUILD_ID || '1521227404335513610';
  const guild = (targetGuildId && client.guilds.cache.get(targetGuildId)) 
    || client.guilds.cache.find(g => normalizeName(g.name).includes('adam'))
    || client.guilds.cache.first();
  if (!guild) return;

  const closeDmCfg = getCloseDmConfig();
  const panel = (ticket?.panelId && dbPanels.get(ticket.panelId)) || dbPanels.get('default-purchase-panel');
  const preferredChannel = closeDmCfg.feedbackLogChannelId || panel?.closeLogChannel || 'ticket-logs';
  const targetCloseLogName = normalizeName(preferredChannel.replace('#', ''));
  let logChannel = guild.channels.cache.find(c => 
    c.isTextBased() && (c.id === preferredChannel || normalizeName(c.name) === targetCloseLogName)
  );
  if (!logChannel) {
    try {
      const fetched = await guild.channels.fetch().catch(() => null);
      if (fetched) {
        logChannel = fetched.find(c => 
          c.isTextBased() && (c.id === preferredChannel || normalizeName(c.name) === targetCloseLogName)
        );
      }
    } catch (e) {}
  }

  if (logChannel && logChannel.isTextBased()) {
    const starString = '⭐'.repeat(stars);
    const feedbackEmbed = new EmbedBuilder()
      .setTitle('🌟 Ticket Rating & Feedback Received')
      .setColor('#facc15')
      .addFields(
        { name: '🎫 Ticket', value: `#${ticket?.ticketName || 'ticket'}`, inline: true },
        { name: '👤 User', value: `<@${interaction.user.id}> (${interaction.user.tag})`, inline: true },
        { name: '⭐ Rating', value: `${starString} (${stars}/5 Stars)`, inline: true },
        { name: '💬 Feedback Reason', value: `"${feedbackText}"`, inline: false }
      )
      .setTimestamp();

    await logChannel.send({ embeds: [feedbackEmbed] }).catch(() => {});
  }
}

export async function rearrangeGuildTickets(guild) {
  if (!guild || !guild.channels) return;
  try {
    const ticketsInDb = dbTickets.get('tickets', []);

    // Filter text channels that are tickets (e.g. starting with buy- or registered in dbTickets)
    const ticketChannels = guild.channels.cache.filter(c => 
      c.isTextBased() && (c.name.startsWith('buy-') || ticketsInDb.some(t => t.channelId === c.id))
    );

    if (ticketChannels.size <= 1) return;

    // Sort ticket channels descending by creationTimestamp (newest ticket first)
    const sorted = Array.from(ticketChannels.values()).sort((a, b) => {
      return (b.createdTimestamp || 0) - (a.createdTimestamp || 0);
    });

    // Bulk reposition using guild.channels.setPositions to avoid rate limits
    const positionsPayload = sorted.map((ch, index) => ({
      channel: ch.id,
      position: index
    }));
    await guild.channels.setPositions(positionsPayload).catch(() => {});
  } catch (err) {
    console.error('Error rearranging guild tickets:', err.message);
  }
}

// Handler for slash command actions (/ticket close, /ticket add, /ticket remove, /ticket rename, /ticket claim)
export async function handleTicketSlashCommand(interaction, broadcastWs) {
  const { options, channel, guild, user, member } = interaction;
  if (!guild) return;

  const subcommand = options.getSubcommand();
  const tickets = dbTickets.get('tickets', []);
  const targetTicket = tickets.find(t => t.channelId === channel.id);

  if (subcommand === 'close') {
    const panel = (targetTicket?.panelId && dbPanels.get(targetTicket.panelId)) || dbPanels.get('default-purchase-panel');
    const supportRolesList = panel?.supportRoles || ['Founder', 'Staff', 'Manager'];
    const isAuthor = targetTicket && targetTicket.authorId === user.id;
    const authorCanClose = panel?.authorCanClose !== false;
    const isStaff = member.permissions.has(PermissionFlagsBits.ManageChannels) ||
                    member.permissions.has(PermissionFlagsBits.Administrator) ||
                    member.roles.cache.some(r => supportRolesList.some(sr => normalizeName(sr) === normalizeName(r.name) || sr === r.id));

    if (!isStaff && !(isAuthor && authorCanClose)) {
      return interaction.reply({
        content: isAuthor
          ? '🚫 **Access Denied**: Ticket creators are not allowed to close this ticket. Please wait for staff.'
          : '🚫 **Access Denied**: Only the ticket author or staff can close this ticket.',
        flags: MessageFlags.Ephemeral
      });
    }

    const reason = options.getString('reason');
    if (reason && targetTicket) {
      targetTicket.closeReason = reason;
      dbTickets.updateTicket(targetTicket);
    }

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`ticket_close_confirm_${channel.id}`)
        .setLabel('Yes, Close Ticket')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('🔒'),
      new ButtonBuilder()
        .setCustomId(`ticket_close_cancel_${channel.id}`)
        .setLabel('Cancel')
        .setStyle(ButtonStyle.Secondary)
    );

    return interaction.reply({
      content: `⚠️ **Are you sure you want to close this ticket?**${reason ? `\n**Reason:** ${reason}` : ''}`,
      components: [confirmRow]
    });
  }

  if (subcommand === 'add') {
    const targetUser = options.getUser('target_user');
    if (!targetUser) return interaction.reply({ content: '❌ Target user not specified.', flags: MessageFlags.Ephemeral });

    await interaction.deferReply();
    try {
      await channel.permissionOverwrites.edit(targetUser.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
        AttachFiles: true
      });
      return interaction.editReply({ content: `✅ Added <@${targetUser.id}> to this ticket channel.` });
    } catch (err) {
      return interaction.editReply({ content: `❌ Failed to add user: ${err.message}` });
    }
  }

  if (subcommand === 'remove') {
    const targetUser = options.getUser('target_user');
    if (!targetUser) return interaction.reply({ content: '❌ Target user not specified.', flags: MessageFlags.Ephemeral });

    await interaction.deferReply();
    try {
      await channel.permissionOverwrites.delete(targetUser.id);
      return interaction.editReply({ content: `✅ Removed <@${targetUser.id}> from this ticket channel.` });
    } catch (err) {
      return interaction.editReply({ content: `❌ Failed to remove user: ${err.message}` });
    }
  }

  if (subcommand === 'rename') {
    const newName = options.getString('new_name');
    if (!newName) return interaction.reply({ content: '❌ New name required.', flags: MessageFlags.Ephemeral });

    const safeName = newName.toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 32);
    await interaction.deferReply();
    try {
      await channel.setName(safeName);
      if (targetTicket) {
        targetTicket.ticketName = safeName;
        dbTickets.updateTicket(targetTicket);
      }
      return interaction.editReply({ content: `✅ Channel renamed to \`${safeName}\`.` });
    } catch (err) {
      return interaction.editReply({ content: `❌ Failed to rename channel: ${err.message}` });
    }
  }

  if (subcommand === 'claim') {
    const panel = (targetTicket?.panelId && dbPanels.get(targetTicket.panelId)) || dbPanels.get('default-purchase-panel');
    const authorCanClaim = Boolean(panel?.authorCanClaim);
    if (targetTicket && targetTicket.authorId === user.id && !authorCanClaim) {
      return interaction.reply({
        content: '🚫 **Claim Restricted**: The ticket creator cannot claim their own ticket.',
        flags: MessageFlags.Ephemeral
      });
    }

    const movedCatName = await moveTicketToClaimedCategory({ guild, channel, panel });

    if (targetTicket) {
      targetTicket.status = 'in_progress';
      targetTicket.claimedBy = user.tag;
      dbTickets.updateTicket(targetTicket);
      if (broadcastWs) broadcastWs('ticket_updated', targetTicket);
    }

    return interaction.reply({
      content: movedCatName
        ? `✅ Ticket claimed by <@${user.id}> and moved to **${movedCatName}**.`
        : `✅ Ticket claimed by <@${user.id}>!`
    });
  }
}
