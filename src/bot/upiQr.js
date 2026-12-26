import QRCode from 'qrcode';
import sharp from 'sharp';
import { EmbedBuilder, AttachmentBuilder, MessageFlags } from 'discord.js';
import { dbSettings, dbAuditLogs } from '../db/database.js';

// Locked, non-editable UPI configuration (single UPI ID enforced server-side)
export const UPI_CONFIG = Object.freeze({
  upiId: 'susilmadhesh@okaxis',
  payeeName: 'ADAM CORPORATION',
  currency: 'INR',
  commandName: '/upi_qr',
  embedTitle: 'Payment QR',
  embedColor: '#eab308',
  footerText: 'Send payment screenshot here after paying',
  hasLimits: false,
});

export function formatAmount(rawAmount) {
  const num = Number(rawAmount);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Please enter a valid amount greater than 0.');
  }
  return num.toFixed(2);
}

export function buildUpiUri({ amount, note = '' }) {
  const formatted = formatAmount(amount);
  const params = new URLSearchParams({
    pa: UPI_CONFIG.upiId,
    pn: UPI_CONFIG.payeeName,
    am: formatted,
    cu: UPI_CONFIG.currency,
  });

  const cleanNote = String(note || '').trim().slice(0, 80);
  if (cleanNote) {
    params.set('tn', cleanNote);
  }

  return `upi://pay?${params.toString()}`;
}

/**
 * Generates a crisp white rounded PNG card containing the scannable UPI QR code
 * and the caption "Amount should be paid - ₹{amount}" at the bottom.
 */
export async function generateUpiQrPngBuffer({ amount, note = '' }) {
  const formatted = formatAmount(amount);
  const upiUri = buildUpiUri({ amount: formatted, note });

  const qrSize = 440;
  const qrBuffer = await QRCode.toBuffer(upiUri, {
    type: 'png',
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });

  const cardWidth = 540;
  const cardHeight = 580;
  const qrLeft = Math.round((cardWidth - qrSize) / 2);
  const qrTop = 44;

  const captionText = `Amount should be paid - ₹${formatted}`;
  const cardSvg = Buffer.from(`
    <svg width="${cardWidth}" height="${cardHeight}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${cardWidth}" height="${cardHeight}" rx="18" ry="18" fill="#ffffff" />
      <text
        x="${cardWidth / 2}"
        y="${cardHeight - 40}"
        text-anchor="middle"
        font-family="Noto Sans, DejaVu Sans, Liberation Sans, Segoe UI, Arial, Helvetica, sans-serif"
        font-size="16"
        font-weight="500"
        fill="#52525b"
      >${captionText}</text>
    </svg>
  `);

  return await sharp(cardSvg)
    .composite([{ input: qrBuffer, left: qrLeft, top: qrTop }])
    .png()
    .toBuffer();
}

export function getUpiEmbedColor() {
  const saved = dbSettings.get('upiEmbedColor', UPI_CONFIG.embedColor);
  return /^#[0-9a-f]{6}$/i.test(saved || '') ? saved.toLowerCase() : UPI_CONFIG.embedColor;
}

export function getAllowedUpiRoleIds() {
  const raw = dbSettings.get('upiAllowedRoleIds', []);
  if (!Array.isArray(raw)) return [];
  return raw.map((id) => String(id).trim()).filter((id) => /^\d{15,22}$/.test(id));
}

export async function handleUpiQrCommand(interaction) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply({
      content: 'This command can only be used inside a Discord server.',
      flags: MessageFlags.Ephemeral,
    }).catch(() => {});
  }

  const allowedRoleIds = getAllowedUpiRoleIds();
  const hasAllowedRole =
    allowedRoleIds.length > 0 &&
    interaction.member.roles?.cache?.some((role) => allowedRoleIds.includes(role.id));

  if (!hasAllowedRole) {
    const msg =
      allowedRoleIds.length === 0
        ? '🚫 **Access Restricted**: No roles are authorized to use `/upi_qr` yet. Configure allowed Role IDs in the **Payment** section of the dashboard.'
        : '🚫 **Access Denied**: Only authorized roles configured in the **Payment** section can use `/upi_qr`.';
    return interaction.reply({
      content: msg,
      flags: MessageFlags.Ephemeral,
    }).catch(() => {});
  }

  const rawAmount = interaction.options.getNumber('amount');
  const note = (interaction.options.getString('note') || '').trim();

  let formatted;
  try {
    formatted = formatAmount(rawAmount);
  } catch (err) {
    return interaction.reply({
      content: `❌ ${err.message}`,
      flags: MessageFlags.Ephemeral,
    }).catch(() => {});
  }

  await interaction.deferReply().catch(() => {});

  try {
    const pngBuffer = await generateUpiQrPngBuffer({ amount: formatted, note });
    const attachment = new AttachmentBuilder(pngBuffer, { name: 'upi-qr.png' });

    const lines = [`Amount should be paid - **₹${formatted}**`];
    if (note) {
      lines.push(`Note - ${note}`);
    }

    const embed = new EmbedBuilder()
      .setTitle(UPI_CONFIG.embedTitle)
      .setColor(getUpiEmbedColor())
      .setDescription(lines.join('\n'))
      .setImage('attachment://upi-qr.png')
      .setFooter({ text: UPI_CONFIG.footerText });

    dbAuditLogs.addAuditLog(
      'UPI_QR_GENERATED',
      `Generated ₹${formatted} UPI QR in #${interaction.channel?.name || interaction.channelId}${note ? ` (Note: ${note})` : ''}`,
      interaction.user.tag
    );

    return await interaction.editReply({
      embeds: [embed],
      files: [attachment],
    });
  } catch (err) {
    console.error('[UPI QR] Failed to generate QR:', err);
    return await interaction.editReply({
      content: `❌ Failed to generate UPI QR code: ${err.message}`,
    }).catch(() => {});
  }
}
