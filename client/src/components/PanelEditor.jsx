import React, { useState, useEffect, useRef } from 'react';
import DiscordEmbedPreview from './DiscordEmbedPreview.jsx';
import ButtonEditor from './ButtonEditor.jsx';
import PanelSettingsModal from './PanelSettingsModal.jsx';
import {
  Edit3,
  Send,
  Plus,
  X,
  MessageSquare,
  Hash,
  Check,
  Smile,
  Settings,
  Layers,
  LayoutGrid,
  Save
} from 'lucide-react';

const defaultPurchasePanel = {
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
    authorName: 'ADAM Corporation Tickets',
    authorUrl: '',
    authorIconUrl: '',
    title: '',
    titleUrl: '',
    description: '<:140268information:1559615872409272419> Rules\n• Tickets Are For **Purchases** Only.\n• Any Other Requests = **Instant Ban**.\n• Stay **Respectful** Or Risk **Removal**.\n',
    color: '#e11d48',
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
  deployedMessageId: '',
  deployedChannelId: '',
  extraMessageContent: '',
  permissions: {
    addReactions: true,
    attachFiles: true,
    embedLinks: false,
    sendVoiceMessages: true,
    useExternalEmojis: true,
    useExternalStickers: true,
    useAppCommands: false
  }
};

const defaultSupportPanel = {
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
    color: '#e11d48',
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
  deployedMessageId: '',
  deployedChannelId: '',
  extraMessageContent: '',
  permissions: {
    addReactions: true,
    attachFiles: true,
    embedLinks: false,
    sendVoiceMessages: true,
    useExternalEmojis: true,
    useExternalStickers: true,
    useAppCommands: false
  }
};

export default function PanelEditor({
  panelData,
  panels = {},
  onSave,
  onDeploy,
  channels = [],
  roles = [],
  emojis = [],
  categories = []
}) {
  const [panel1, setPanel1] = useState(() => {
    const raw = panels['default-purchase-panel'] || panelData || defaultPurchasePanel;
    const btns = raw.buttons && raw.buttons.length > 0
      ? raw.buttons.map(b => b.id === 'buy_btn' || b.customId === 'ticket_create_buy' ? { ...b, label: 'Buy' } : b)
      : [{ id: 'buy_btn', label: 'Buy', style: 'Danger', emoji: '🛒', customId: 'ticket_create_buy' }];
    return { ...raw, buttons: btns, selectionMode: 'buttons' };
  });

  const [panel2, setPanel2] = useState(() => {
    const raw = panels['default-support-panel'] || defaultSupportPanel;
    const btns = raw.buttons && raw.buttons.length > 0
      ? raw.buttons.map(b => b.id === 'support_btn' || b.customId === 'ticket_create_support' ? { ...b, label: 'Get Support' } : b)
      : [{ id: 'support_btn', label: 'Get Support', style: 'Danger', emoji: '🎫', customId: 'ticket_create_support' }];
    return { ...raw, buttons: btns, selectionMode: 'buttons' };
  });

  const [activeTab, setActiveTab] = useState('panel1');
  const activePanel = activeTab === 'panel2' ? panel2 : panel1;
  const setActivePanelState = activeTab === 'panel2' ? setPanel2 : setPanel1;

  const [selectedButtonId, setSelectedButtonId] = useState(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [targetChannelId1, setTargetChannelId1] = useState(panel1.deployedChannelId || '');
  const [deploying1, setDeploying1] = useState(false);
  const [deployMsg1, setDeployMsg1] = useState(null);

  const [targetChannelId2, setTargetChannelId2] = useState(panel2.deployedChannelId || '');
  const [deploying2, setDeploying2] = useState(false);
  const [deployMsg2, setDeployMsg2] = useState(null);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [newRoleInput, setNewRoleInput] = useState('');

  const textareaRef = useRef(null);
  const welcomeTextareaRef = useRef(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiTab, setEmojiTab] = useState('server');
  const [showWelcomeEmojiPicker, setShowWelcomeEmojiPicker] = useState(false);
  const [welcomeEmojiTab, setWelcomeEmojiTab] = useState('server');

  useEffect(() => {
    if (panels['default-purchase-panel']) {
      const raw1 = panels['default-purchase-panel'];
      const btns1 = raw1.buttons && raw1.buttons.length > 0
        ? raw1.buttons.map(b => b.id === 'buy_btn' || b.customId === 'ticket_create_buy' ? { ...b, label: 'Buy' } : b)
        : [{ id: 'buy_btn', label: 'Buy', style: 'Danger', emoji: '🛒', customId: 'ticket_create_buy' }];
      const p1 = { ...raw1, buttons: btns1, selectionMode: 'buttons' };
      setPanel1(p1);
      if (p1.deployedChannelId) {
        setTargetChannelId1(p1.deployedChannelId);
      }
    } else if (panelData) {
      setPanel1(prev => ({ ...prev, ...panelData, selectionMode: 'buttons' }));
    }

    if (panels['default-support-panel']) {
      const raw2 = panels['default-support-panel'];
      const btns2 = raw2.buttons && raw2.buttons.length > 0
        ? raw2.buttons.map(b => b.id === 'support_btn' || b.customId === 'ticket_create_support' ? { ...b, label: 'Get Support' } : b)
        : [{ id: 'support_btn', label: 'Get Support', style: 'Danger', emoji: '🎫', customId: 'ticket_create_support' }];
      const p2 = { ...raw2, buttons: btns2, selectionMode: 'buttons' };
      setPanel2(p2);
      if (p2.deployedChannelId) {
        setTargetChannelId2(p2.deployedChannelId);
      }
    }
  }, [panels, panelData]);

  const handleUpdateCurrentButton = (updatedBtn) => {
    setActivePanelState(prev => {
      const currentButtons = prev.buttons || [];
      const updatedButtons = currentButtons.map(b => b.id === updatedBtn.id ? updatedBtn : b);
      return { ...prev, buttons: updatedButtons };
    });
  };

  const handleAddButton = () => {
    const newId = `btn_${Date.now()}`;
    const newBtn = {
      id: newId,
      label: 'New Button',
      style: 'Secondary',
      emoji: '🎟️',
      customId: `ticket_create_${newId}`
    };
    setActivePanelState(prev => ({
      ...prev,
      buttons: [...(prev.buttons || []), newBtn]
    }));
    setSelectedButtonId(newId);
  };

  const handleDeleteButton = (btnId) => {
    setActivePanelState(prev => ({
      ...prev,
      buttons: (prev.buttons || []).filter(b => b.id !== btnId)
    }));
    setSelectedButtonId(null);
  };

  const insertEmojiAtCursor = (emojiText) => {
    const textarea = textareaRef.current;
    const currentVal = activePanel.embed?.description || '';
    if (!textarea) {
      updateEmbedField('description', currentVal + emojiText);
      return;
    }
    const start = textarea.selectionStart ?? currentVal.length;
    const end = textarea.selectionEnd ?? currentVal.length;
    const newVal = currentVal.substring(0, start) + emojiText + currentVal.substring(end);
    updateEmbedField('description', newVal);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + emojiText.length, start + emojiText.length);
    }, 0);
  };

  const insertWelcomeEmojiAtCursor = (emojiText) => {
    const textarea = welcomeTextareaRef.current;
    const currentVal = activePanel.welcomeMessage?.content || '';
    if (!textarea) {
      updateWelcomeField('content', currentVal + emojiText);
      return;
    }
    const start = textarea.selectionStart ?? currentVal.length;
    const end = textarea.selectionEnd ?? currentVal.length;
    const newVal = currentVal.substring(0, start) + emojiText + currentVal.substring(end);
    updateWelcomeField('content', newVal);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + emojiText.length, start + emojiText.length);
    }, 0);
  };

  const applyFormatting = (prefix, suffix = prefix) => {
    const textarea = textareaRef.current;
    const currentVal = activePanel.embed?.description || '';
    if (!textarea) {
      updateEmbedField('description', currentVal + prefix + 'text' + suffix);
      return;
    }
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const selectedText = currentVal.substring(start, end) || 'text';
    const newVal = currentVal.substring(0, start) + prefix + selectedText + suffix + currentVal.substring(end);
    updateEmbedField('description', newVal);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 0);
  };

  const updateEmbedField = (field, value) => {
    setActivePanelState(prev => ({
      ...prev,
      embed: { ...prev.embed, [field]: value }
    }));
  };

  const updatePanelField = (field, value) => {
    setActivePanelState(prev => ({ ...prev, [field]: value }));
  };

  const updateWelcomeField = (field, value) => {
    setActivePanelState(prev => ({
      ...prev,
      welcomeMessage: { ...prev.welcomeMessage, [field]: value }
    }));
  };

  const addSupportRole = (roleId) => {
    const cleanId = (roleId || '').replace(/[^\d]/g, '');
    if (!cleanId) return;
    const current = activePanel.supportRoles || [];
    if (!current.includes(cleanId)) {
      setActivePanelState(prev => ({ ...prev, supportRoles: [...current, cleanId] }));
    }
    setNewRoleInput('');
  };

  const removeSupportRole = (roleId) => {
    setActivePanelState(prev => ({
      ...prev,
      supportRoles: (prev.supportRoles || []).filter(r => r !== roleId)
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    const p1ToSave = { ...panel1, deployedChannelId: targetChannelId1 || panel1.deployedChannelId || '' };
    const p2ToSave = panel2 ? { ...panel2, deployedChannelId: targetChannelId2 || panel2.deployedChannelId || '' } : null;
    setPanel1(p1ToSave);
    if (p2ToSave) setPanel2(p2ToSave);
    await onSave(p1ToSave, { skipRefresh: true });
    if (p2ToSave) await onSave(p2ToSave);
    setSaving(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleDeploy1 = async () => {
    const cleanId = targetChannelId1.trim();
    if (!cleanId || !/^\d{15,22}$/.test(cleanId)) {
      setDeployMsg1({ error: true, text: 'Enter a valid Discord Channel ID (15–22 digits).' });
      return;
    }
    setDeploying1(true);
    setDeployMsg1(null);
    try {
      const res = await onDeploy(panel1.id, cleanId);
      const isEdit = res?.result?.isEdit;
      setDeployMsg1({
        error: false,
        text: isEdit
          ? `Updated Embed 1 in Channel ID ${cleanId}.`
          : `Deployed Embed 1 to Channel ID ${cleanId}.`
      });
    } catch (err) {
      setDeployMsg1({ error: true, text: err.message || 'Deployment failed.' });
    } finally {
      setDeploying1(false);
    }
  };

  const handleDeploy2 = async () => {
    const cleanId = targetChannelId2.trim();
    if (!cleanId || !/^\d{15,22}$/.test(cleanId)) {
      setDeployMsg2({ error: true, text: 'Enter a valid Discord Channel ID (15–22 digits).' });
      return;
    }
    setDeploying2(true);
    setDeployMsg2(null);
    try {
      const res = await onDeploy(panel2.id, cleanId);
      const isEdit = res?.result?.isEdit;
      setDeployMsg2({
        error: false,
        text: isEdit
          ? `Updated Embed 2 in Channel ID ${cleanId}.`
          : `Deployed Embed 2 to Channel ID ${cleanId}.`
      });
    } catch (err) {
      setDeployMsg2({ error: true, text: err.message || 'Deployment failed.' });
    } finally {
      setDeploying2(false);
    }
  };

  const renderDeployBox = (idx, panel, channelId, setChannelId, onDeployClick, isDeploying, msg) => (
    <div className="xa-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Send className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-xs font-semibold text-white">
            Deploy Embed {idx} {idx === 1 ? '(Purchase)' : '(Support)'}
          </span>
        </div>
        {panel.deployedMessageId && (
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Live
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            inputMode="numeric"
            value={channelId}
            onChange={(e) => setChannelId(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="Target Channel ID"
            className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
          />
        </div>
        <button
          onClick={onDeployClick}
          disabled={isDeploying}
          className="xa-btn-primary px-4 py-2 text-xs shrink-0"
        >
          {isDeploying ? 'Sending...' : (panel.deployedMessageId ? `Update Embed ${idx}` : `Deploy Embed ${idx}`)}
        </button>
      </div>

      {msg && (
        <div
          className={`px-3 py-2 rounded-lg text-[11.5px] font-medium border ${
            msg.error
              ? 'bg-rose-500/10 border-rose-500/25 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
          }`}
        >
          {msg.text}
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1.5">
          <span className="xa-eyebrow">Builder Studio</span>
          <h1 className="text-[28px] font-display font-bold text-white leading-tight">
            Panel Designer
          </h1>
          <p className="text-[13px] text-zinc-400">
            Design Discord ticket embeds, customize buttons, and deploy by Channel ID.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSettingsModal(true)}
            className="xa-btn px-3.5 py-2 text-xs"
          >
            <Settings className="w-3.5 h-3.5 text-zinc-400" />
            <span>Panel Settings</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="xa-btn-primary px-4 py-2 text-xs"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : savedNotice ? 'Saved' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-[11px] bg-white/[0.03] border border-white/[0.08]">
          {[
            { id: 'panel1', label: 'Embed 1 · Purchase' },
            { id: 'panel2', label: 'Embed 2 · Support' },
            { id: 'dual', label: 'Dual Preview', icon: LayoutGrid },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === id
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono text-zinc-500">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3 h-3" /> {categories.length} categories
          </span>
          <span className="text-zinc-700">|</span>
          <span className="flex items-center gap-1.5">
            <MessageSquare className="w-3 h-3" /> {channels.length} channels
          </span>
        </div>
      </div>

      {/* DUAL PREVIEW MODE */}
      {activeTab === 'dual' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="xa-eyebrow">Embed 1 · Purchase</span>
              <button onClick={() => setActiveTab('panel1')} className="xa-btn px-2.5 py-1 text-[11px]">
                Edit Form
              </button>
            </div>
            <DiscordEmbedPreview
              embedTitle="purchase-panel"
              embedData={panel1.embed || {}}
              buttons={panel1.buttons || []}
              selectedButtonId={selectedButtonId}
              onSelectButton={(id) => { setSelectedButtonId(id); setActiveTab('panel1'); }}
              onAddButton={handleAddButton}
              onDeleteButton={handleDeleteButton}
            />
            {renderDeployBox(1, panel1, targetChannelId1, setTargetChannelId1, handleDeploy1, deploying1, deployMsg1)}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="xa-eyebrow">Embed 2 · Support</span>
              <button onClick={() => setActiveTab('panel2')} className="xa-btn px-2.5 py-1 text-[11px]">
                Edit Form
              </button>
            </div>
            <DiscordEmbedPreview
              embedTitle="support-panel"
              embedData={panel2.embed || {}}
              buttons={panel2.buttons || []}
              selectedButtonId={selectedButtonId}
              onSelectButton={(id) => { setSelectedButtonId(id); setActiveTab('panel2'); }}
              onAddButton={handleAddButton}
              onDeleteButton={handleDeleteButton}
            />
            {renderDeployBox(2, panel2, targetChannelId2, setTargetChannelId2, handleDeploy2, deploying2, deployMsg2)}
          </div>
        </div>
      )}

      {/* SINGLE EMBED MODE */}
      {activeTab !== 'dual' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Preview + Deploy */}
          <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-[76px]">
            <DiscordEmbedPreview
              embedTitle={activeTab === 'panel2' ? 'support-panel' : 'purchase-panel'}
              embedData={activePanel.embed || {}}
              buttons={activePanel.buttons || []}
              selectedButtonId={selectedButtonId}
              onSelectButton={(id) => setSelectedButtonId(id)}
              onAddButton={handleAddButton}
              onDeleteButton={handleDeleteButton}
            />

            {activeTab === 'panel2'
              ? renderDeployBox(2, panel2, targetChannelId2, setTargetChannelId2, handleDeploy2, deploying2, deployMsg2)
              : renderDeployBox(1, panel1, targetChannelId1, setTargetChannelId1, handleDeploy1, deploying1, deployMsg1)}
          </div>

          {/* Right: Embed Editor or Button Editor */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 p-1 rounded-[11px] bg-white/[0.03] border border-white/[0.08]">
              <button
                onClick={() => setSelectedButtonId(null)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  !selectedButtonId
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Embed Content</span>
              </button>

              {(activePanel.buttons || []).length > 0 && (
                <select
                  value={selectedButtonId || ''}
                  onChange={(e) => setSelectedButtonId(e.target.value || null)}
                  className="flex-1 xa-input px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                >
                  <option value="">Select Button to Edit...</option>
                  {(activePanel.buttons || []).map(b => (
                    <option key={b.id} value={b.id}>
                      Button: {b.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {selectedButtonId && (activePanel.buttons || []).find(b => b.id === selectedButtonId) ? (
              <ButtonEditor
                button={(activePanel.buttons || []).find(b => b.id === selectedButtonId)}
                onUpdate={handleUpdateCurrentButton}
                onDelete={handleDeleteButton}
                onBack={() => setSelectedButtonId(null)}
                emojis={emojis}
              />
            ) : (
              <div className="xa-card p-5 space-y-5">
                {/* Accent Color */}
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
                  <div>
                    <h3 className="text-xs font-semibold text-white">Embed Accent Color</h3>
                    <p className="text-[11px] text-zinc-500">Left border stripe rendered inside Discord.</p>
                  </div>
                  <div className="flex items-center gap-2.5 bg-white/[0.03] border border-white/[0.08] rounded-lg px-2.5 py-1.5">
                    <input
                      type="color"
                      value={activePanel.embed?.color || '#e11d48'}
                      onChange={(e) => updateEmbedField('color', e.target.value)}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span className="text-xs text-zinc-300 font-mono uppercase">
                      {activePanel.embed?.color || '#e11d48'}
                    </span>
                  </div>
                </div>

                {/* Author */}
                <div className="space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-white">Author</h3>
                    <p className="text-[11px] text-zinc-500">Displayed at the top of the embed card.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-400 font-medium">Author Name</label>
                      <input
                        type="text"
                        value={activePanel.embed?.authorName || ''}
                        onChange={(e) => updateEmbedField('authorName', e.target.value)}
                        placeholder="ADAM CORPORATION"
                        className="w-full xa-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-400 font-medium">Author URL</label>
                      <input
                        type="text"
                        value={activePanel.embed?.authorUrl || ''}
                        onChange={(e) => updateEmbedField('authorUrl', e.target.value)}
                        placeholder="https://"
                        className="w-full xa-input px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-zinc-400 font-medium">Author Icon URL</label>
                    <input
                      type="text"
                      value={activePanel.embed?.authorIconUrl || ''}
                      onChange={(e) => updateEmbedField('authorIconUrl', e.target.value)}
                      placeholder="https://.../icon.png"
                      className="w-full xa-input px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Body */}
                <div className="space-y-3 pt-4 border-t border-white/[0.06]">
                  <div>
                    <h3 className="text-xs font-semibold text-white">Content</h3>
                    <p className="text-[11px] text-zinc-500">Supports Discord Markdown and custom emojis.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-400 font-medium">Title</label>
                      <input
                        type="text"
                        value={activePanel.embed?.title || ''}
                        onChange={(e) => updateEmbedField('title', e.target.value)}
                        placeholder="Optional title"
                        className="w-full xa-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-400 font-medium">Title URL</label>
                      <input
                        type="text"
                        value={activePanel.embed?.titleUrl || ''}
                        onChange={(e) => updateEmbedField('titleUrl', e.target.value)}
                        placeholder="https://"
                        className="w-full xa-input px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 relative">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[11px] text-zinc-400 font-medium">Description</label>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5 bg-white/[0.03] border border-white/[0.08] p-0.5 rounded-lg text-[11px] font-mono">
                          <button type="button" onClick={() => applyFormatting('**')} className="px-1.5 py-0.5 rounded hover:bg-white/[0.1] text-zinc-200 font-bold cursor-pointer" title="Bold">B</button>
                          <button type="button" onClick={() => applyFormatting('*')} className="px-1.5 py-0.5 rounded hover:bg-white/[0.1] text-zinc-200 italic cursor-pointer" title="Italic">I</button>
                          <button type="button" onClick={() => applyFormatting('__')} className="px-1.5 py-0.5 rounded hover:bg-white/[0.1] text-zinc-200 underline cursor-pointer" title="Underline">U</button>
                          <button type="button" onClick={() => applyFormatting('~~')} className="px-1.5 py-0.5 rounded hover:bg-white/[0.1] text-zinc-200 line-through cursor-pointer" title="Strikethrough">S</button>
                          <button type="button" onClick={() => applyFormatting('||')} className="px-1.5 py-0.5 rounded hover:bg-white/[0.1] text-zinc-300 cursor-pointer" title="Spoiler">||</button>
                          <button type="button" onClick={() => applyFormatting('`')} className="px-1.5 py-0.5 rounded hover:bg-white/[0.1] text-zinc-300 cursor-pointer" title="Code">`</button>
                          <button type="button" onClick={() => applyFormatting('# ')} className="px-1.5 py-0.5 rounded hover:bg-white/[0.1] text-zinc-200 cursor-pointer" title="Heading">#</button>
                        </div>

                        <span className="text-[10px] text-zinc-600 font-mono">
                          {activePanel.embed?.description?.length || 0}/4096
                        </span>

                        <button
                          type="button"
                          onClick={() => setShowEmojiPicker(prev => !prev)}
                          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                            showEmojiPicker
                              ? 'bg-white text-black border-white'
                              : 'bg-white/[0.03] text-zinc-400 hover:text-white border-white/[0.08]'
                          }`}
                          title="Insert Emoji"
                        >
                          <Smile className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {showEmojiPicker && (
                      <div className="absolute right-0 top-8 z-30 w-72 bg-[#0d0d10]/98 backdrop-blur-xl border border-white/[0.14] rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-3 space-y-2">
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
                          <button type="button" onClick={() => setShowEmojiPicker(false)} className="text-zinc-500 hover:text-white cursor-pointer">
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
                                  onClick={() => insertEmojiAtCursor(emoji.format)}
                                  title={`:${emoji.name}:`}
                                  className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.12] border border-white/[0.06] flex items-center justify-center cursor-pointer"
                                >
                                  <img src={emoji.url} alt={emoji.name} className="w-5 h-5 object-contain" referrerPolicy="no-referrer" />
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
                                onClick={() => insertEmojiAtCursor(em)}
                                className="p-1 rounded-md hover:bg-white/[0.1] flex items-center justify-center cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <textarea
                      ref={textareaRef}
                      rows={6}
                      value={activePanel.embed?.description || ''}
                      onChange={(e) => updateEmbedField('description', e.target.value)}
                      className="w-full xa-input p-3 text-xs font-mono leading-relaxed"
                    />
                  </div>
                </div>

                {/* Media */}
                <div className="space-y-3 pt-4 border-t border-white/[0.06]">
                  <div>
                    <h3 className="text-xs font-semibold text-white">Media</h3>
                    <p className="text-[11px] text-zinc-500">Main banner image and right-side thumbnail.</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-zinc-400 font-medium">Banner Image URL</label>
                    <input
                      type="text"
                      value={activePanel.embed?.imageUrl || ''}
                      onChange={(e) => updateEmbedField('imageUrl', e.target.value)}
                      placeholder="https://.../banner.png"
                      className="w-full xa-input px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-zinc-400 font-medium">Thumbnail URL</label>
                    <input
                      type="text"
                      value={activePanel.embed?.thumbnailUrl || ''}
                      onChange={(e) => updateEmbedField('thumbnailUrl', e.target.value)}
                      placeholder="https://.../thumb.png"
                      className="w-full xa-input px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="space-y-3 pt-4 border-t border-white/[0.06]">
                  <div>
                    <h3 className="text-xs font-semibold text-white">Footer</h3>
                    <p className="text-[11px] text-zinc-500">Leave blank to hide footer text.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-400 font-medium">Footer Text</label>
                      <input
                        type="text"
                        value={activePanel.embed?.footerText || ''}
                        onChange={(e) => updateEmbedField('footerText', e.target.value)}
                        placeholder="Optional footer"
                        className="w-full xa-input px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-400 font-medium">Footer Icon URL</label>
                      <input
                        type="text"
                        value={activePanel.embed?.footerIconUrl || ''}
                        onChange={(e) => updateEmbedField('footerIconUrl', e.target.value)}
                        placeholder="https://.../icon.png"
                        className="w-full xa-input px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Routing & IDs Section */}
      <div className="xa-card p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/[0.06]">
          <div>
            <span className="xa-eyebrow mb-1">Routing</span>
            <h2 className="text-lg font-display font-bold text-white">Category, Role & Log IDs</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Configure Discord snowflake IDs directly for both ticket panels.</p>
          </div>
        </div>

        {/* Category IDs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white/[0.02] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">Embed 1 Open Category ID (Purchase)</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-[10px] font-mono text-zinc-300 truncate max-w-[180px]">
                {panel1.category ? `ID: ${panel1.category}` : 'Not set'}
              </span>
            </div>
            <div className="relative">
              <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                value={panel1.category || ''}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^\d]/g, '');
                  setPanel1(prev => ({ ...prev, category: val }));
                }}
                placeholder="Enter Open Category ID"
                className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
              />
            </div>

            <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-zinc-400">Claimed Tickets Category ID</label>
                <span className="text-[10px] font-mono text-zinc-500">
                  {panel1.claimedCategoryId ? 'Move enabled' : 'No move'}
                </span>
              </div>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={panel1.claimedCategoryId || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^\d]/g, '');
                    setPanel1(prev => ({ ...prev, claimedCategoryId: val }));
                  }}
                  placeholder="Move claimed Buy tickets to Category ID"
                  className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div className="bg-white/[0.02] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">Embed 2 Open Category ID (Support)</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-[10px] font-mono text-zinc-300 truncate max-w-[180px]">
                {panel2.category ? `ID: ${panel2.category}` : 'Not set'}
              </span>
            </div>
            <div className="relative">
              <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                value={panel2.category || ''}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^\d]/g, '');
                  setPanel2(prev => ({ ...prev, category: val }));
                }}
                placeholder="Enter Open Category ID"
                className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
              />
            </div>

            <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-zinc-400">Claimed Tickets Category ID</label>
                <span className="text-[10px] font-mono text-zinc-500">
                  {panel2.claimedCategoryId ? 'Move enabled' : 'No move'}
                </span>
              </div>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={panel2.claimedCategoryId || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^\d]/g, '');
                    setPanel2(prev => ({ ...prev, claimedCategoryId: val }));
                  }}
                  placeholder="Move claimed Support tickets to Category ID"
                  className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Log Channel IDs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white/[0.02] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <div className="text-xs font-semibold text-white pb-2 border-b border-white/[0.06]">
              Embed 1 Log Channel IDs (Purchase)
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Open Log Channel ID</label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={panel1.openLogChannel || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^\d]/g, '');
                    setPanel1(prev => ({ ...prev, openLogChannel: val }));
                  }}
                  placeholder="Enter Open Log Channel ID"
                  className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Close Log Channel ID (Transcript)</label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={panel1.closeLogChannel || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^\d]/g, '');
                    setPanel1(prev => ({ ...prev, closeLogChannel: val }));
                  }}
                  placeholder="Enter Close Log Channel ID"
                  className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div className="bg-white/[0.02] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <div className="text-xs font-semibold text-white pb-2 border-b border-white/[0.06]">
              Embed 2 Log Channel IDs (Support)
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Open Log Channel ID</label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={panel2.openLogChannel || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^\d]/g, '');
                    setPanel2(prev => ({ ...prev, openLogChannel: val }));
                  }}
                  placeholder="Enter Open Log Channel ID"
                  className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Close Log Channel ID (Transcript)</label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={panel2.closeLogChannel || ''}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^\d]/g, '');
                    setPanel2(prev => ({ ...prev, closeLogChannel: val }));
                  }}
                  placeholder="Enter Close Log Channel ID"
                  className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Channel Style */}
        <div className="space-y-2.5 pt-4 border-t border-white/[0.06]">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white">
              Ticket Style ({activeTab === 'panel2' ? 'Embed 2' : 'Embed 1'})
            </label>
            <span className="text-[10.5px] font-mono text-zinc-500">{activePanel.id}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { id: 'text', title: 'Text Channel', desc: 'Create a private text channel per ticket.', icon: MessageSquare },
              { id: 'thread', title: 'Thread', desc: 'Create a private thread inside the panel channel.', icon: Hash },
            ].map(({ id, title, desc, icon: Icon }) => {
              const selected = id === 'text' ? activePanel.channelType !== 'thread' : activePanel.channelType === 'thread';
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => updatePanelField('channelType', id)}
                  className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                    selected
                      ? 'bg-white/[0.07] border-white/35 text-white'
                      : 'bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                    selected ? 'bg-white text-black border-white' : 'bg-white/[0.04] text-zinc-400 border-white/[0.08]'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5 flex-1">
                    <div className="text-xs font-semibold text-white">{title}</div>
                    <div className="text-[11px] text-zinc-500">{desc}</div>
                  </div>
                  {selected && <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Support Role IDs */}
        <div className="space-y-2 pt-4 border-t border-white/[0.06]">
          <label className="text-xs font-semibold text-white">
            Support Role IDs ({activeTab === 'panel2' ? 'Embed 2' : 'Embed 1'})
          </label>
          <p className="text-[11px] text-zinc-500">Discord Role IDs allowed to view and manage tickets from this panel.</p>
          <div className="xa-input p-2.5 flex flex-wrap items-center gap-2">
            {(activePanel.supportRoles || []).map((roleId, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-md bg-white/[0.07] border border-white/[0.12] text-[11px] font-mono text-zinc-200 inline-flex items-center gap-1.5"
              >
                <span>{roleId}</span>
                <button
                  type="button"
                  onClick={() => removeSupportRole(roleId)}
                  className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <input
                type="text"
                inputMode="numeric"
                value={newRoleInput}
                onChange={(e) => setNewRoleInput(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSupportRole(newRoleInput);
                  }
                }}
                placeholder="Enter Role ID..."
                className="flex-1 bg-transparent border-none text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none min-w-[130px]"
              />
              <button
                type="button"
                onClick={() => addSupportRole(newRoleInput)}
                className="xa-btn px-2.5 py-1 text-[11px] shrink-0"
              >
                <Plus className="w-3 h-3" /> Add ID
              </button>
            </div>
          </div>
        </div>

        {/* Naming & Greeting */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/[0.06]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-white">Ticket Channel Name Template</label>
              <button
                type="button"
                onClick={() => updatePanelField('customTicketName', (activePanel.customTicketName || '') + '-{USER_NAME}')}
                className="text-[10.5px] font-mono text-zinc-400 hover:text-white cursor-pointer"
              >
                + {'{USER_NAME}'}
              </button>
            </div>
            <input
              type="text"
              value={activePanel.customTicketName || ''}
              onChange={(e) => updatePanelField('customTicketName', e.target.value)}
              placeholder="buy-{USER_NAME}"
              className="w-full xa-input px-3 py-2 text-xs font-mono"
            />
          </div>

          <div className="space-y-4 md:col-span-2 pt-2 border-t border-white/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-white">
                  Opening Welcome Embed ({activeTab === 'panel2' ? 'Support' : 'Purchase'})
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Exact embed sent inside newly opened {activeTab === 'panel2' ? 'support' : 'buy'} tickets.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-white/[0.03] border border-white/[0.08] rounded-lg px-2.5 py-1">
                <input
                  type="color"
                  value={activePanel.welcomeMessage?.color || '#e11d48'}
                  onChange={(e) => updateWelcomeField('color', e.target.value)}
                  className="w-4 h-4 rounded border-0 bg-transparent p-0 cursor-pointer"
                />
                <span className="font-mono text-[10.5px] text-zinc-300 uppercase">
                  {activePanel.welcomeMessage?.color || '#e11d48'}
                </span>
              </div>
            </div>

            {/* Separate On/Off Toggles for Welcome Buttons & Creator Rules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  key: 'showClaimButton',
                  label: 'Claim Ticket Button',
                  desc: 'Show in welcome message',
                  active: activePanel.showClaimButton !== false,
                },
                {
                  key: 'showCloseButton',
                  label: 'Close Ticket Button',
                  desc: 'Show in welcome message',
                  active: activePanel.showCloseButton !== false,
                },
                {
                  key: 'authorCanClaim',
                  label: 'Creator Can Claim',
                  desc: 'Off = staff only',
                  active: Boolean(activePanel.authorCanClaim),
                },
                {
                  key: 'authorCanClose',
                  label: 'Creator Can Close',
                  desc: 'On = opener can close',
                  active: activePanel.authorCanClose !== false,
                },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => updatePanelField(opt.key, !opt.active)}
                  className="bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.08] rounded-xl p-3 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold text-white truncate">{opt.label}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{opt.desc}</div>
                  </div>
                  <div className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                    opt.active ? 'bg-white justify-end' : 'bg-white/15 justify-start'
                  }`}>
                    <div className={`w-3.5 h-3.5 rounded-full shadow ${opt.active ? 'bg-black' : 'bg-zinc-400'}`} />
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Editor */}
              <div className="lg:col-span-6 space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] text-zinc-400 font-medium">Embed Header</label>
                  <input
                    type="text"
                    value={activePanel.welcomeMessage?.embedTitle || (activeTab === 'panel2' ? 'ADAM CORPORATION • Support ticket' : 'ADAM CORPORATION • Purchase ticket')}
                    onChange={(e) => updateWelcomeField('embedTitle', e.target.value)}
                    className="w-full xa-input px-3 py-2 text-xs"
                  />
                </div>

                <div className="space-y-1 relative">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] text-zinc-400 font-medium">Welcome Message Body</label>
                    <button
                      type="button"
                      onClick={() => setShowWelcomeEmojiPicker((prev) => !prev)}
                      className={`px-2 py-1 rounded-lg border text-[10.5px] inline-flex items-center gap-1 transition-all cursor-pointer ${
                        showWelcomeEmojiPicker
                          ? 'bg-white text-black border-white'
                          : 'bg-white/[0.03] text-zinc-400 hover:text-white border-white/[0.08]'
                      }`}
                      title="Insert server emoji into welcome message"
                    >
                      <Smile className="w-3 h-3" />
                      <span>Emojis</span>
                    </button>
                  </div>

                  {showWelcomeEmojiPicker && (
                    <div className="absolute right-0 top-8 z-30 w-72 bg-[#0d0d10]/98 backdrop-blur-xl border border-white/[0.14] rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                        <div className="flex items-center gap-1 text-[11px] font-medium">
                          <button
                            type="button"
                            onClick={() => setWelcomeEmojiTab('server')}
                            className={`px-2 py-1 rounded-md cursor-pointer ${welcomeEmojiTab === 'server' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'}`}
                          >
                            Server ({emojis.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setWelcomeEmojiTab('unicode')}
                            className={`px-2 py-1 rounded-md cursor-pointer ${welcomeEmojiTab === 'unicode' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'}`}
                          >
                            Unicode
                          </button>
                        </div>
                        <button type="button" onClick={() => setShowWelcomeEmojiPicker(false)} className="text-zinc-500 hover:text-white cursor-pointer">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {welcomeEmojiTab === 'server' && (
                        <div className="max-h-48 overflow-y-auto grid grid-cols-6 gap-1.5 pt-1">
                          {emojis.length > 0 ? (
                            emojis.map((emoji) => (
                              <button
                                key={emoji.id}
                                type="button"
                                onClick={() => insertWelcomeEmojiAtCursor(emoji.format)}
                                title={`:${emoji.name}:`}
                                className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.12] border border-white/[0.06] flex items-center justify-center cursor-pointer"
                              >
                                <img src={emoji.url} alt={emoji.name} className="w-5 h-5 object-contain" referrerPolicy="no-referrer" />
                              </button>
                            ))
                          ) : (
                            <div className="col-span-6 py-4 text-center text-[11px] text-zinc-500">
                              No custom server emojis loaded.
                            </div>
                          )}
                        </div>
                      )}

                      {welcomeEmojiTab === 'unicode' && (
                        <div className="max-h-48 overflow-y-auto grid grid-cols-7 gap-1 pt-1 text-base">
                          {[
                            '🔹', '🔸', '🛒', '👑', '🔥', '⚡', '🎟️',
                            '🔒', '📦', '💬', '🚀', '💰', '📌', '✅',
                            '❌', '⭐', '💎', '🎯', '📣', '🔔', '🎉',
                            '🎁', '🏆', '💼', '🛡️', '⚙️', '🌐', '🤝'
                          ].map((em, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => insertWelcomeEmojiAtCursor(em)}
                              className="p-1 rounded-md hover:bg-white/[0.1] flex items-center justify-center cursor-pointer"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <textarea
                    ref={welcomeTextareaRef}
                    rows={11}
                    value={activePanel.welcomeMessage?.content || ''}
                    onChange={(e) => updateWelcomeField('content', e.target.value)}
                    className="w-full xa-input px-3 py-2.5 text-xs font-mono leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-zinc-400 font-medium">Follow-up Prompt Message</label>
                  <input
                    type="text"
                    value={activePanel.welcomeMessage?.promptMessage || (activeTab === 'panel2'
                      ? '**How can we help you?** Reply here with extra details or screenshots and staff will assist you shortly.'
                      : '**What would you like to purchase?** Reply here with any special instructions for staff.')}
                    onChange={(e) => updateWelcomeField('promptMessage', e.target.value)}
                    className="w-full xa-input px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Live Discord Preview */}
              <div className="lg:col-span-6 xa-card overflow-hidden">
                <div className="h-9 px-3.5 bg-white/[0.02] border-b border-white/[0.06] flex items-center justify-between">
                  <span className="text-[10.5px] font-mono text-zinc-400">
                    Welcome Embed Preview ({activeTab === 'panel2' ? 'Support' : 'Buy'})
                  </span>
                  <span className="font-mono uppercase text-[9px] px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-400 border border-white/[0.08]">
                    Live
                  </span>
                </div>
                <div className="bg-[#1e1f22] p-4 discord-font space-y-2.5">
                  <div
                    className="bg-[#2b2d31] rounded-[4px] border-l-4 p-3.5 space-y-2"
                    style={{ borderLeftColor: activePanel.welcomeMessage?.color || '#e11d48' }}
                  >
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-[#f2f3f5]">
                      <img src="/adam_corp_logo.jpg" alt="ADAM CORP" className="w-5 h-5 rounded-full object-cover" />
                      <span>{activePanel.welcomeMessage?.embedTitle || (activeTab === 'panel2' ? 'ADAM CORPORATION • Support ticket' : 'ADAM CORPORATION • Purchase ticket')}</span>
                    </div>
                    <div className="text-[12.5px] text-[#dbdee1] leading-[1.48] space-y-0.5">
                      {(activePanel.welcomeMessage?.content || '').split('\n').map((line, idx) => {
                        const formatted = line
                          .replace(/&/g, '&amp;')
                          .replace(/</g, '&lt;')
                          .replace(/>/g, '&gt;')
                          .replace(/&lt;a:([^:]+):(\d+)&gt;/g, (_, name, id) => (
                            `<img src="https://cdn.discordapp.com/emojis/${id}.gif" referrerPolicy="no-referrer" alt="${name}" title=":${name}:" class="w-[18px] h-[18px] inline-block align-text-bottom mx-0.5" />`
                          ))
                          .replace(/&lt;:([^:]+):(\d+)&gt;/g, (_, name, id) => (
                            `<img src="https://cdn.discordapp.com/emojis/${id}.png" referrerPolicy="no-referrer" alt="${name}" title=":${name}:" class="w-[18px] h-[18px] inline-block align-text-bottom mx-0.5" />`
                          ))
                          .replace(/\{USER\}/gi, '<span class="bg-[#5865F2]/30 text-[#c9cdfb] px-1 rounded-[3px] font-medium">@User</span>')
                          .replace(/\{GUILD_NAME\}/gi, 'ADAM CORPORATION')
                          .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-white">$1</strong>');
                        return (
                          <div
                            key={idx}
                            className={line.trim() === '' ? 'h-2' : ''}
                            dangerouslySetInnerHTML={{ __html: formatted }}
                          />
                        );
                      })}
                    </div>
                  </div>
                  {(activePanel.showClaimButton !== false || activePanel.showCloseButton !== false) && (
                    <div className="flex items-center gap-2">
                      {activePanel.showClaimButton !== false && (
                        <span className="h-8 px-4 rounded-[6px] bg-[#248046] text-white text-[12.5px] font-medium inline-flex items-center justify-center">
                          Claim Ticket
                        </span>
                      )}
                      {activePanel.showCloseButton !== false && (
                        <span className="h-8 px-4 rounded-[6px] bg-[#DA373C] text-white text-[12.5px] font-medium inline-flex items-center justify-center">
                          Close Ticket
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showSettingsModal && (
        <PanelSettingsModal
          panel={activePanel}
          channels={channels}
          roles={roles}
          categories={categories}
          onClose={() => setShowSettingsModal(false)}
          onSave={(updatedPanel) => {
            setActivePanelState(updatedPanel);
            onSave(updatedPanel);
          }}
        />
      )}
    </div>
  );
}
