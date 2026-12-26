import React, { useState, useEffect } from 'react';
import {
  Lock,
  QrCode,
  ShieldCheck,
  Copy,
  Check,
  Plus,
  X,
  Save,
  Terminal,
  Wallet,
  CreditCard,
  LayoutGrid
} from 'lucide-react';

function DiscordMsgFrame({ title, badge, children }) {
  return (
    <div className="xa-card overflow-hidden">
      <div className="h-10 px-4 bg-white/[0.02] border-b border-white/[0.06] flex items-center justify-between">
        <span className="text-[11px] font-mono text-zinc-400">{title}</span>
        <span className="font-mono uppercase tracking-wider text-[9.5px] px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-400 border border-white/[0.08]">
          {badge}
        </span>
      </div>
      <div className="bg-[#1e1f22] p-5 discord-font">
        <div className="flex items-start gap-3">
          <img
            src="/adam-logo.svg?v=2"
            alt="ADAM Ticket"
            className="w-9 h-9 rounded-full object-cover shrink-0 bg-black ring-1 ring-white/10"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1.5">
              <span className="text-[13.5px] font-semibold text-[#f2f3f5] leading-none">
                ADAM Ticket
              </span>
              <span className="inline-flex items-center gap-0.5 bg-[#5865F2] text-white text-[9px] font-semibold px-1.5 py-[2px] rounded-[4px] uppercase leading-none">
                <Check className="w-2.5 h-2.5 stroke-[3]" /> APP
              </span>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

const isHttpUrl = (val) => {
  if (!val || typeof val !== 'string') return false;
  const t = val.trim();
  return t.startsWith('http://') || t.startsWith('https://');
};

export default function Payment() {
  const [activeOption, setActiveOption] = useState('upi'); // 'upi' | 'binance' | 'paypal' | 'all'

  const [config, setConfig] = useState({
    upiId: 'susilmadhesh@okaxis',
    payeeName: 'ADAM CORPORATION',
    currency: 'INR',
    commandName: '/upi_qr',
    embedTitle: 'Payment QR',
    embedColor: '#eab308',
    footerText: 'Send payment screenshot here after paying',
    locked: true,
    allowedRoleIds: [],
  });

  const [binance, setBinance] = useState({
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

  const [paypal, setPaypal] = useState({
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

  const [allowedRoleIds, setAllowedRoleIds] = useState([]);
  const [newRoleId, setNewRoleId] = useState('');
  const [savingRoles, setSavingRoles] = useState(false);
  const [roleMsg, setRoleMsg] = useState(null);

  const [savingMethod, setSavingMethod] = useState(false);
  const [methodMsg, setMethodMsg] = useState(null);

  const [copiedKey, setCopiedKey] = useState('');
  const [previewAmount, setPreviewAmount] = useState('200');
  const [previewNote, setPreviewNote] = useState('');
  const [testCryptoAmount, setTestCryptoAmount] = useState('10 USDT');
  const [testPaypalAmount, setTestPaypalAmount] = useState('$10.00');

  useEffect(() => {
    fetch('/api/payment')
      .then((r) => r.json())
      .then((data) => {
        setConfig(data);
        setAllowedRoleIds(Array.isArray(data.allowedRoleIds) ? data.allowedRoleIds : []);
        if (data.binance) setBinance((prev) => ({ ...prev, ...data.binance }));
        if (data.paypal) setPaypal((prev) => ({ ...prev, ...data.paypal }));
      })
      .catch((err) => console.error('Failed to load payment config:', err));
  }, []);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('adam_admin_token') || sessionStorage.getItem('adam_admin_token');
    return {
      'Content-Type': 'application/json',
      'x-adam-admin-auth': 'authenticated',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const handleCopy = (value, key) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleAddRoleId = () => {
    const clean = newRoleId.replace(/[^\d]/g, '');
    if (!clean || !/^\d{15,22}$/.test(clean)) {
      setRoleMsg({ error: true, text: 'Enter a valid Discord Role ID (15–22 digits).' });
      return;
    }
    if (!allowedRoleIds.includes(clean)) {
      setAllowedRoleIds((prev) => [...prev, clean]);
    }
    setNewRoleId('');
    setRoleMsg(null);
  };

  const handleRemoveRoleId = (id) => {
    setAllowedRoleIds((prev) => prev.filter((r) => r !== id));
    setRoleMsg(null);
  };

  const handleSaveRoles = async () => {
    setSavingRoles(true);
    setRoleMsg(null);
    try {
      const res = await fetch('/api/payment/roles', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ allowedRoleIds }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to save allowed role IDs.');
      setAllowedRoleIds(data.allowedRoleIds || []);
      setRoleMsg({ error: false, text: 'Authorized Role IDs saved.' });
      setTimeout(() => setRoleMsg(null), 3000);
    } catch (err) {
      setRoleMsg({ error: true, text: err.message });
    } finally {
      setSavingRoles(false);
    }
  };

  const handleSaveMethod = async (payload, label) => {
    setSavingMethod(true);
    setMethodMsg(null);
    try {
      const res = await fetch('/api/payment/methods', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `Failed to save ${label}.`);
      if (data.embedColor) setConfig((prev) => ({ ...prev, embedColor: data.embedColor }));
      if (data.binance) setBinance(data.binance);
      if (data.paypal) setPaypal(data.paypal);
      setMethodMsg({ error: false, text: `${label} embed saved.` });
      setTimeout(() => setMethodMsg(null), 3000);
    } catch (err) {
      setMethodMsg({ error: true, text: err.message });
    } finally {
      setSavingMethod(false);
    }
  };

  const numericPreview = Number(previewAmount);
  const validPreviewAmount = Number.isFinite(numericPreview) && numericPreview > 0 ? numericPreview.toFixed(2) : null;
  const previewSrc = validPreviewAmount
    ? `/api/payment/qr-preview?amount=${encodeURIComponent(validPreviewAmount)}${previewNote.trim() ? `&note=${encodeURIComponent(previewNote.trim())}` : ''}`
    : null;

  const renderUpiPreviewEmbed = () => (
    <div
      className="bg-[#2b2d31] rounded-[4px] border-l-4 p-3.5 space-y-2.5"
      style={{ borderLeftColor: config.embedColor || '#eab308' }}
    >
      <div className="text-[15px] font-semibold text-[#f2f3f5]">{config.embedTitle}</div>
      <div className="text-[13px] text-[#dbdee1] leading-snug space-y-1">
        <div>
          Amount should be paid -{' '}
          <strong className="font-semibold text-white">₹{validPreviewAmount || '0.00'}</strong>
        </div>
        {previewNote.trim() && (
          <div className="text-[12px] text-[#b5bac1]">Note - {previewNote.trim()}</div>
        )}
      </div>
      {previewSrc ? (
        <div className="rounded-[6px] overflow-hidden bg-white max-w-[240px]">
          <img key={previewSrc} src={previewSrc} alt="UPI QR" className="w-full h-auto block" />
        </div>
      ) : (
        <div className="rounded-[6px] bg-white/10 text-zinc-400 text-[11px] p-5 text-center">
          Enter an amount &gt; 0
        </div>
      )}
      <div className="text-[11px] font-medium text-[#b5bac1] pt-0.5">{config.footerText}</div>
    </div>
  );

  const renderBinancePreviewEmbed = () => (
    <div
      className="bg-[#2b2d31] rounded-[4px] border-l-4 p-3.5 space-y-2.5"
      style={{ borderLeftColor: binance.embedColor || '#f0b90b' }}
    >
      <div className="text-[15px] font-semibold text-[#f2f3f5]">{binance.embedTitle || 'Binance Pay'}</div>
      <div className="text-[13px] text-[#dbdee1] leading-snug space-y-1.5">
        {testCryptoAmount.trim() && (
          <div>Amount to pay - <strong className="font-semibold text-white">{testCryptoAmount.trim()}</strong></div>
        )}
        {binance.description && <div className="text-[12.5px] text-[#dbdee1]">{binance.description}</div>}
      </div>
      {(binance.payId || binance.network || binance.walletAddress) && (
        <div className="grid grid-cols-2 gap-2.5 pt-1 text-[12px]">
          {binance.payId && (
            <div>
              <div className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5">Binance Pay ID</div>
              <code className="bg-[#1e1f22] text-[#dbdee1] px-1.5 py-0.5 rounded text-[11px] font-mono break-all">
                {binance.payId}
              </code>
            </div>
          )}
          {binance.network && (
            <div>
              <div className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5">Network / Asset</div>
              <div className="text-[#dbdee1]">{binance.network}</div>
            </div>
          )}
          {binance.walletAddress && (
            <div className="col-span-2">
              <div className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5">Wallet Address</div>
              <code className="bg-[#1e1f22] text-[#dbdee1] px-1.5 py-0.5 rounded text-[11px] font-mono break-all inline-block">
                {binance.walletAddress}
              </code>
            </div>
          )}
        </div>
      )}
      {isHttpUrl(binance.imageUrl) && (
        <div className="rounded-[4px] overflow-hidden max-h-48">
          <img src={binance.imageUrl.trim()} alt="Binance QR" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
      )}
      {binance.footerText && (
        <div className="text-[11px] font-medium text-[#b5bac1] pt-0.5">{binance.footerText}</div>
      )}
    </div>
  );

  const renderPaypalPreviewEmbed = () => (
    <div
      className="bg-[#2b2d31] rounded-[4px] border-l-4 p-3.5 space-y-2.5"
      style={{ borderLeftColor: paypal.embedColor || '#0070ba' }}
    >
      <div className="text-[15px] font-semibold text-[#f2f3f5]">{paypal.embedTitle || 'PayPal Payment'}</div>
      <div className="text-[13px] text-[#dbdee1] leading-snug space-y-1.5">
        {testPaypalAmount.trim() && (
          <div>Amount to pay - <strong className="font-semibold text-white">{testPaypalAmount.trim()}</strong></div>
        )}
        {paypal.description && <div className="text-[12.5px] text-[#dbdee1]">{paypal.description}</div>}
      </div>
      {(paypal.email || paypal.noteHint || paypal.paypalMeUrl) && (
        <div className="grid grid-cols-2 gap-2.5 pt-1 text-[12px]">
          {paypal.email && (
            <div>
              <div className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5">PayPal Email</div>
              <code className="bg-[#1e1f22] text-[#dbdee1] px-1.5 py-0.5 rounded text-[11px] font-mono break-all">
                {paypal.email}
              </code>
            </div>
          )}
          {paypal.noteHint && (
            <div>
              <div className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5">Payment Type</div>
              <div className="text-[#dbdee1]">{paypal.noteHint}</div>
            </div>
          )}
          {paypal.paypalMeUrl && (
            <div className="col-span-2">
              <div className="text-[11px] font-semibold text-[#f2f3f5] mb-0.5">PayPal.Me Link</div>
              <span className="text-[#00a8fc] break-all text-[12px]">{paypal.paypalMeUrl}</span>
            </div>
          )}
        </div>
      )}
      {isHttpUrl(paypal.imageUrl) && (
        <div className="rounded-[4px] overflow-hidden max-h-48">
          <img src={paypal.imageUrl.trim()} alt="PayPal Banner" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
      )}
      {paypal.footerText && (
        <div className="text-[11px] font-medium text-[#b5bac1] pt-0.5">{paypal.footerText}</div>
      )}
    </div>
  );

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <span className="xa-eyebrow">Payments</span>
          <h1 className="text-[28px] font-display font-bold text-white leading-tight">
            Payment Embed Options
          </h1>
          <p className="text-[13px] text-zinc-400">
            Manage <code className="font-mono text-zinc-200">/upi_qr</code> (locked), <code className="font-mono text-zinc-200">/binance</code>, and <code className="font-mono text-zinc-200">/paypal</code> payment embeds.
          </p>
        </div>

        {/* Option Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-[11px] bg-white/[0.03] border border-white/[0.08] flex-wrap self-start md:self-auto">
          {[
            { id: 'upi', label: 'UPI QR', icon: QrCode },
            { id: 'binance', label: 'Binance', icon: Wallet },
            { id: 'paypal', label: 'PayPal', icon: CreditCard },
            { id: 'all', label: 'All Previews', icon: LayoutGrid },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { setActiveOption(id); setMethodMsg(null); }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                activeOption === id ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ALL PREVIEWS MODE */}
      {activeOption === 'all' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <DiscordMsgFrame title="/upi_qr" badge="Locked">
            {renderUpiPreviewEmbed()}
          </DiscordMsgFrame>
          <DiscordMsgFrame title="/binance" badge={binance.enabled ? 'Active' : 'Disabled'}>
            {renderBinancePreviewEmbed()}
          </DiscordMsgFrame>
          <DiscordMsgFrame title="/paypal" badge={paypal.enabled ? 'Active' : 'Disabled'}>
            {renderPaypalPreviewEmbed()}
          </DiscordMsgFrame>
        </div>
      )}

      {/* UPI QR OPTION (LOCKED) */}
      {activeOption === 'upi' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xa-card p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-white">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-display font-bold text-white">Locked UPI Configuration</h2>
                  <p className="text-[11px] text-zinc-500">Permanently locked and non-editable from the dashboard.</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider bg-white/[0.06] border border-white/[0.1] text-zinc-400 inline-flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> Read-Only
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">UPI ID (Non-Editable)</label>
                <div className="flex items-center gap-2">
                  <input type="text" readOnly disabled value={config.upiId} className="flex-1 xa-input px-3.5 py-2.5 text-xs font-mono text-zinc-200 opacity-85 cursor-not-allowed select-all" />
                  <button type="button" onClick={() => handleCopy(config.upiId, 'upi')} className="xa-btn px-3 py-2.5 text-xs shrink-0">
                    {copiedKey === 'upi' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'upi' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Payee Name</label>
                <input type="text" readOnly disabled value={config.payeeName} className="w-full xa-input px-3.5 py-2.5 text-xs text-zinc-200 opacity-85 cursor-not-allowed" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Currency & Limits</label>
                <input type="text" readOnly disabled value="INR (₹) · No min/max limit" className="w-full xa-input px-3.5 py-2.5 text-xs font-mono text-zinc-300 opacity-85 cursor-not-allowed" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Footer Message</label>
                <input type="text" readOnly disabled value={config.footerText} className="w-full xa-input px-3.5 py-2.5 text-xs text-zinc-300 opacity-85 cursor-not-allowed" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Accent Color</label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2.5 xa-input px-3 py-1.5">
                    <input
                      type="color"
                      value={config.embedColor || '#eab308'}
                      onChange={(e) => setConfig((prev) => ({ ...prev, embedColor: e.target.value }))}
                      className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                    />
                    <span className="font-mono text-xs text-zinc-200 uppercase">
                      {config.embedColor || '#eab308'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveMethod({ upiEmbedColor: config.embedColor || '#eab308' }, 'UPI QR Accent Color')}
                    disabled={savingMethod}
                    className="xa-btn-primary px-4 py-2 text-xs shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingMethod ? 'Saving...' : 'Save Color'}</span>
                  </button>
                </div>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                  <Terminal className="w-3 h-3" /> Slash Command
                </label>
                <code className="block xa-input px-3.5 py-2.5 text-xs font-mono text-zinc-200">
                  /upi_qr amount:&lt;number&gt; [note:&lt;text&gt;]
                </code>
              </div>
            </div>
            {methodMsg && (
              <div className={`px-3 py-2 rounded-lg text-[11.5px] font-medium border ${methodMsg.error ? 'bg-rose-500/10 border-rose-500/25 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'}`}>
                {methodMsg.text}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="xa-card p-4 grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Test Amount (₹)</label>
                <input type="number" step="0.01" min="0.01" value={previewAmount} onChange={(e) => setPreviewAmount(e.target.value)} className="w-full xa-input px-2.5 py-1.5 text-xs font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Test Note</label>
                <input type="text" value={previewNote} onChange={(e) => setPreviewNote(e.target.value)} placeholder="Optional" maxLength={80} className="w-full xa-input px-2.5 py-1.5 text-xs" />
              </div>
            </div>
            <DiscordMsgFrame title="/upi_qr Preview" badge="Live QR">
              {renderUpiPreviewEmbed()}
            </DiscordMsgFrame>
          </div>
        </div>
      )}

      {/* BINANCE OPTION */}
      {activeOption === 'binance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xa-card p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#f0b90b]/15 border border-[#f0b90b]/30 flex items-center justify-center text-[#f0b90b]">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-display font-bold text-white">Binance Pay Embed</h2>
                  <p className="text-[11px] text-zinc-500">Slash command: <code className="font-mono text-zinc-300">/binance [amount] [note]</code></p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBinance((prev) => ({ ...prev, enabled: !prev.enabled }))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <span className={`text-[10px] font-mono uppercase ${binance.enabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  {binance.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <div className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${binance.enabled ? 'bg-white justify-end' : 'bg-white/15 justify-start'}`}>
                  <div className={`w-4 h-4 rounded-full shadow ${binance.enabled ? 'bg-black' : 'bg-zinc-400'}`} />
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Embed Title</label>
                <input type="text" value={binance.embedTitle} onChange={(e) => setBinance((p) => ({ ...p, embedTitle: e.target.value }))} className="w-full xa-input px-3 py-2 text-xs" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Accent Color</label>
                <div className="flex items-center gap-2.5 xa-input px-3 py-1.5">
                  <input type="color" value={binance.embedColor} onChange={(e) => setBinance((p) => ({ ...p, embedColor: e.target.value }))} className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer" />
                  <span className="font-mono text-xs text-zinc-300 uppercase">{binance.embedColor}</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Binance Pay ID</label>
                <input type="text" value={binance.payId} onChange={(e) => setBinance((p) => ({ ...p, payId: e.target.value }))} placeholder="Enter Binance Pay ID" className="w-full xa-input px-3 py-2 text-xs font-mono" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Network / Asset</label>
                <input type="text" value={binance.network} onChange={(e) => setBinance((p) => ({ ...p, network: e.target.value }))} placeholder="USDT (TRC20 / BEP20)" className="w-full xa-input px-3 py-2 text-xs" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">Wallet Address (Optional)</label>
                <input type="text" value={binance.walletAddress} onChange={(e) => setBinance((p) => ({ ...p, walletAddress: e.target.value }))} placeholder="Enter crypto deposit address" className="w-full xa-input px-3 py-2 text-xs font-mono" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">Description / Instructions</label>
                <textarea rows={2} value={binance.description} onChange={(e) => setBinance((p) => ({ ...p, description: e.target.value }))} className="w-full xa-input px-3 py-2 text-xs" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">QR / Banner Image URL (Optional)</label>
                <input type="text" value={binance.imageUrl} onChange={(e) => setBinance((p) => ({ ...p, imageUrl: e.target.value }))} placeholder="https://.../binance-qr.png" className="w-full xa-input px-3 py-2 text-xs font-mono" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">Footer Text</label>
                <input type="text" value={binance.footerText} onChange={(e) => setBinance((p) => ({ ...p, footerText: e.target.value }))} className="w-full xa-input px-3 py-2 text-xs" />
              </div>
            </div>

            {methodMsg && (
              <div className={`px-3 py-2 rounded-lg text-[11.5px] font-medium border ${methodMsg.error ? 'bg-rose-500/10 border-rose-500/25 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'}`}>
                {methodMsg.text}
              </div>
            )}

            <div className="flex justify-end">
              <button onClick={() => handleSaveMethod({ binance }, 'Binance Pay')} disabled={savingMethod} className="xa-btn-primary px-5 py-2 text-xs">
                <Save className="w-3.5 h-3.5" />
                <span>{savingMethod ? 'Saving...' : 'Save Binance Option'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="xa-card p-4 space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Test Amount</label>
              <input type="text" value={testCryptoAmount} onChange={(e) => setTestCryptoAmount(e.target.value)} placeholder="10 USDT" className="w-full xa-input px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <DiscordMsgFrame title="/binance Preview" badge={binance.enabled ? 'Active' : 'Disabled'}>
              {renderBinancePreviewEmbed()}
            </DiscordMsgFrame>
          </div>
        </div>
      )}

      {/* PAYPAL OPTION */}
      {activeOption === 'paypal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xa-card p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#0070ba]/20 border border-[#0070ba]/40 flex items-center justify-center text-[#38bdf8]">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-display font-bold text-white">PayPal Embed</h2>
                  <p className="text-[11px] text-zinc-500">Slash command: <code className="font-mono text-zinc-300">/paypal [amount] [note]</code></p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPaypal((prev) => ({ ...prev, enabled: !prev.enabled }))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <span className={`text-[10px] font-mono uppercase ${paypal.enabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  {paypal.enabled ? 'Enabled' : 'Disabled'}
                </span>
                <div className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${paypal.enabled ? 'bg-white justify-end' : 'bg-white/15 justify-start'}`}>
                  <div className={`w-4 h-4 rounded-full shadow ${paypal.enabled ? 'bg-black' : 'bg-zinc-400'}`} />
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Embed Title</label>
                <input type="text" value={paypal.embedTitle} onChange={(e) => setPaypal((p) => ({ ...p, embedTitle: e.target.value }))} className="w-full xa-input px-3 py-2 text-xs" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Accent Color</label>
                <div className="flex items-center gap-2.5 xa-input px-3 py-1.5">
                  <input type="color" value={paypal.embedColor} onChange={(e) => setPaypal((p) => ({ ...p, embedColor: e.target.value }))} className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer" />
                  <span className="font-mono text-xs text-zinc-300 uppercase">{paypal.embedColor}</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">PayPal Email</label>
                <input type="email" value={paypal.email} onChange={(e) => setPaypal((p) => ({ ...p, email: e.target.value }))} placeholder="you@example.com" className="w-full xa-input px-3 py-2 text-xs font-mono" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300">Payment Type</label>
                <input type="text" value={paypal.noteHint} onChange={(e) => setPaypal((p) => ({ ...p, noteHint: e.target.value }))} placeholder="Friends & Family (No Note)" className="w-full xa-input px-3 py-2 text-xs" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">PayPal.Me Link (Optional)</label>
                <input type="text" value={paypal.paypalMeUrl} onChange={(e) => setPaypal((p) => ({ ...p, paypalMeUrl: e.target.value }))} placeholder="https://paypal.me/yourusername" className="w-full xa-input px-3 py-2 text-xs font-mono" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">Description / Instructions</label>
                <textarea rows={2} value={paypal.description} onChange={(e) => setPaypal((p) => ({ ...p, description: e.target.value }))} className="w-full xa-input px-3 py-2 text-xs" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">Banner / QR Image URL (Optional)</label>
                <input type="text" value={paypal.imageUrl} onChange={(e) => setPaypal((p) => ({ ...p, imageUrl: e.target.value }))} placeholder="https://.../paypal.png" className="w-full xa-input px-3 py-2 text-xs font-mono" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-zinc-300">Footer Text</label>
                <input type="text" value={paypal.footerText} onChange={(e) => setPaypal((p) => ({ ...p, footerText: e.target.value }))} className="w-full xa-input px-3 py-2 text-xs" />
              </div>
            </div>

            {methodMsg && (
              <div className={`px-3 py-2 rounded-lg text-[11.5px] font-medium border ${methodMsg.error ? 'bg-rose-500/10 border-rose-500/25 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'}`}>
                {methodMsg.text}
              </div>
            )}

            <div className="flex justify-end">
              <button onClick={() => handleSaveMethod({ paypal }, 'PayPal')} disabled={savingMethod} className="xa-btn-primary px-5 py-2 text-xs">
                <Save className="w-3.5 h-3.5" />
                <span>{savingMethod ? 'Saving...' : 'Save PayPal Option'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="xa-card p-4 space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Test Amount</label>
              <input type="text" value={testPaypalAmount} onChange={(e) => setTestPaypalAmount(e.target.value)} placeholder="$10.00" className="w-full xa-input px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <DiscordMsgFrame title="/paypal Preview" badge={paypal.enabled ? 'Active' : 'Disabled'}>
              {renderPaypalPreviewEmbed()}
            </DiscordMsgFrame>
          </div>
        </div>
      )}

      {/* Shared Authorized Role IDs Card (Applies to /upi_qr, /binance, and /paypal) */}
      <div className="xa-card p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-display font-bold text-white">Authorized Role IDs</h2>
              <p className="text-[11px] text-zinc-500">
                Shared access list for <code className="font-mono text-zinc-300">/upi_qr</code>, <code className="font-mono text-zinc-300">/binance</code>, and <code className="font-mono text-zinc-300">/paypal</code>.
              </p>
            </div>
          </div>
          <span className="font-mono text-[10.5px] text-zinc-400">{allowedRoleIds.length} active</span>
        </div>

        <div className="xa-input p-2.5 flex flex-wrap items-center gap-2 min-h-[46px]">
          {allowedRoleIds.map((roleId) => (
            <span key={roleId} className="px-2.5 py-1 rounded-md bg-white/[0.07] border border-white/[0.12] text-[11px] font-mono text-zinc-200 inline-flex items-center gap-1.5">
              <span>{roleId}</span>
              <button type="button" onClick={() => handleRemoveRoleId(roleId)} className="text-zinc-500 hover:text-rose-400 cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <input
              type="text"
              inputMode="numeric"
              value={newRoleId}
              onChange={(e) => setNewRoleId(e.target.value.replace(/[^\d]/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddRoleId();
                }
              }}
              placeholder="Enter Discord Role ID..."
              className="flex-1 bg-transparent border-none text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none min-w-[140px]"
            />
            <button type="button" onClick={handleAddRoleId} className="xa-btn px-2.5 py-1 text-[11px] shrink-0">
              <Plus className="w-3 h-3" /> Add ID
            </button>
          </div>
        </div>

        {roleMsg && (
          <div className={`px-3 py-2 rounded-lg text-[11.5px] font-medium border ${roleMsg.error ? 'bg-rose-500/10 border-rose-500/25 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'}`}>
            {roleMsg.text}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <p className="text-[11px] text-zinc-500">
            If empty, all payment commands are blocked until you add at least one Role ID.
          </p>
          <button type="button" onClick={handleSaveRoles} disabled={savingRoles} className="xa-btn-primary px-4 py-2 text-xs shrink-0">
            <Save className="w-3.5 h-3.5" />
            <span>{savingRoles ? 'Saving...' : 'Save Role IDs'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
