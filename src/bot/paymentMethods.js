import { EmbedBuilder, MessageFlags } from 'discord.js';
import { dbSettings, dbAuditLogs } from '../db/database.js';
import { getAllowedUpiRoleIds } from './upiQr.js';

export const DEFAULT_BINANCE_CONFIG = Object.freeze({
  enabled: true,
  commandName: '/binance',
  embedTitle: 'Binance Pay',
  embedColor: '#f0b90b',
  payId: '',
  walletAddress: '',
  network: 'USDT (TRC20 / BEP20)',
  description: 'Send your payment using the Binance Pay ID or wallet address below.',
  imageUrl: '',
  footerText: 'Send payment screenshot here after paying',
});

export const DEFAULT_PAYPAL_CONFIG = Object.freeze({
  enabled: true,
  commandName: '/paypal',
  embedTitle: 'PayPal Payment',
  embedColor: '#0070ba',
  email: '',
  paypalMeUrl: '',
  noteHint: 'Friends & Family (No Note)',
  description: 'Send your payment using the PayPal details below.',
  imageUrl: '',
  footerText: 'Send payment screenshot here after paying',
});

export function getBinanceConfig() {
  const saved = dbSettings.get('paymentBinance', {}) || {};
  return {
    ...DEFAULT_BINANCE_CONFIG,
    ...saved,
    enabled: saved.enabled !== undefined ? Boolean(saved.enabled) : true,
    embedColor: /^#[0-9a-f]{6}$/i.test(saved.embedColor || '') ? saved.embedColor : DEFAULT_BINANCE_CONFIG.embedColor,
  };
}

export function getPaypalConfig() {
  const saved = dbSettings.get('paymentPaypal', {}) || {};
  return {
    ...DEFAULT_PAYPAL_CONFIG,
    ...saved,
    enabled: saved.enabled !== undefined ? Boolean(saved.enabled) : true,
    embedColor: /^#[0-9a-f]{6}$/i.test(saved.embedColor || '') ? saved.embedColor : DEFAULT_PAYPAL_CONFIG.embedColor,
  };
}

function isValidHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('http://') || trimmed.startsWith('https://');
}

function checkAuthorized(interaction) {
  const allowedRoleIds = getAllowedUpiRoleIds();
  const hasAllowedRole =
    allowedRoleIds.length > 0 &&
    interaction.member?.roles?.cache?.some((role) => allowedRoleIds.includes(role.id));

  if (!hasAllowedRole) {
    const msg =
      allowedRoleIds.length === 0
        ? '🚫 **Access Restricted**: No roles are authorized for payment commands yet. Configure allowed Role IDs in the **Payment** section of the dashboard.'
        : '🚫 **Access Denied**: Only authorized roles configured in the **Payment** section can use this command.';
    return { ok: false, msg };
  }
  return { ok: true };
}

export async function handleBinanceCommand(interaction) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply({ content: 'This command can only be used inside a Discord server.', flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  const auth = checkAuthorized(interaction);
  if (!auth.ok) {
    return interaction.reply({ content: auth.msg, flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  const cfg = getBinanceConfig();
  if (!cfg.enabled) {
    return interaction.reply({ content: '⚠️ Binance Pay option is currently disabled in the Payment dashboard.', flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  if (!cfg.payId && !cfg.walletAddress) {
    return interaction.reply({ content: '⚠️ Binance Pay ID or wallet address has not been configured yet in the **Payment** dashboard.', flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  const amount = (interaction.options.getString('amount') || '').trim();
  const note = (interaction.options.getString('note') || '').trim();

  const descParts = [];
  if (amount) descParts.push(`Amount to pay - **${amount}**`);
  if (note) descParts.push(`Note - ${note}`);
  if (cfg.description) descParts.push(cfg.description);

  const embed = new EmbedBuilder()
    .setTitle(cfg.embedTitle || 'Binance Pay')
    .setColor(cfg.embedColor || '#f0b90b')
    .setDescription(descParts.join('\n\n') || 'Send your payment via Binance.');

  const fields = [];
  if (cfg.payId) fields.push({ name: 'Binance Pay ID', value: `\`${cfg.payId}\``, inline: true });
  if (cfg.network) fields.push({ name: 'Network / Asset', value: cfg.network, inline: true });
  if (cfg.walletAddress) fields.push({ name: 'Wallet Address', value: `\`${cfg.walletAddress}\``, inline: false });
  if (fields.length > 0) embed.addFields(fields);

  if (isValidHttpUrl(cfg.imageUrl)) {
    embed.setImage(cfg.imageUrl.trim());
  }
  if (cfg.footerText) {
    embed.setFooter({ text: cfg.footerText });
  }

  dbAuditLogs.addAuditLog(
    'PAYMENT_BINANCE_SENT',
    `Sent Binance Pay embed in #${interaction.channel?.name || interaction.channelId}${amount ? ` (${amount})` : ''}`,
    interaction.user.tag
  );

  return interaction.reply({ embeds: [embed] }).catch(() => {});
}

export async function handlePaypalCommand(interaction) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply({ content: 'This command can only be used inside a Discord server.', flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  const auth = checkAuthorized(interaction);
  if (!auth.ok) {
    return interaction.reply({ content: auth.msg, flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  const cfg = getPaypalConfig();
  if (!cfg.enabled) {
    return interaction.reply({ content: '⚠️ PayPal option is currently disabled in the Payment dashboard.', flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  if (!cfg.email && !cfg.paypalMeUrl) {
    return interaction.reply({ content: '⚠️ PayPal email or PayPal.Me link has not been configured yet in the **Payment** dashboard.', flags: MessageFlags.Ephemeral }).catch(() => {});
  }

  const amount = (interaction.options.getString('amount') || '').trim();
  const note = (interaction.options.getString('note') || '').trim();

  const descParts = [];
  if (amount) descParts.push(`Amount to pay - **${amount}**`);
  if (note) descParts.push(`Note - ${note}`);
  if (cfg.description) descParts.push(cfg.description);

  const embed = new EmbedBuilder()
    .setTitle(cfg.embedTitle || 'PayPal Payment')
    .setColor(cfg.embedColor || '#0070ba')
    .setDescription(descParts.join('\n\n') || 'Send your payment via PayPal.');

  const fields = [];
  if (cfg.email) fields.push({ name: 'PayPal Email', value: `\`${cfg.email}\``, inline: true });
  if (cfg.noteHint) fields.push({ name: 'Payment Type', value: cfg.noteHint, inline: true });
  if (cfg.paypalMeUrl) fields.push({ name: 'PayPal.Me Link', value: cfg.paypalMeUrl, inline: false });
  if (fields.length > 0) embed.addFields(fields);

  if (isValidHttpUrl(cfg.imageUrl)) {
    embed.setImage(cfg.imageUrl.trim());
  }
  if (cfg.footerText) {
    embed.setFooter({ text: cfg.footerText });
  }

  dbAuditLogs.addAuditLog(
    'PAYMENT_PAYPAL_SENT',
    `Sent PayPal embed in #${interaction.channel?.name || interaction.channelId}${amount ? ` (${amount})` : ''}`,
    interaction.user.tag
  );

  return interaction.reply({ embeds: [embed] }).catch(() => {});
}
