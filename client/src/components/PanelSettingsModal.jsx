import React, { useState } from 'react';
import {
  X,
  Settings as SettingsIcon,
  MessageSquare,
  Hash,
  Check,
  Lock,
  Plus,
  Save
} from 'lucide-react';

export default function PanelSettingsModal({
  panel,
  onSave,
  onClose
}) {
  const [ticketStyle, setTicketStyle] = useState(panel.channelType || 'text');
  const [category, setCategory] = useState(panel.category || '');
  const [claimedCategoryId, setClaimedCategoryId] = useState(panel.claimedCategoryId || '');
  const [showClaimButton, setShowClaimButton] = useState(panel.showClaimButton !== false);
  const [showCloseButton, setShowCloseButton] = useState(panel.showCloseButton !== false);
  const [authorCanClaim, setAuthorCanClaim] = useState(Boolean(panel.authorCanClaim));
  const [authorCanClose, setAuthorCanClose] = useState(panel.authorCanClose !== false);
  const [openLogChannel, setOpenLogChannel] = useState(panel.openLogChannel || '');
  const [closeLogChannel, setCloseLogChannel] = useState(panel.closeLogChannel || '');

  const [supportRoles, setSupportRoles] = useState(panel.supportRoles || []);
  const [newRoleIdInput, setNewRoleIdInput] = useState('');

  const [customTicketName, setCustomTicketName] = useState(panel.customTicketName || 'buy-{USER_NAME}');
  const isSupportPanel = (panel.id || '').toLowerCase().includes('support');
  const [welcomeContent, setWelcomeContent] = useState(
    panel.welcomeMessage?.content ||
    (isSupportPanel
      ? '{USER}\n\n**Thank you for reaching out to ADAM CORPORATION.**\nThis is your **private support channel**. Staff who were pinged will assist you shortly.\n\n**Please share**\n🔹 A clear description of your **issue or request**\n🔹 Any **error messages** or screenshots if relevant\n🔹 Any **prior order or ticket** reference\n\n**House rules**\n🔸 Keep the thread focused — avoid unnecessary pings.\n🔸 Stay respectful; abuse may lead to **restriction**.'
      : '{USER}\n\n**Thank you for choosing ADAM CORPORATION.**\nThis is your **private purchase channel**. Staff who were pinged will assist with **payment** and **access** shortly.\n\n**Please share**\n🔹 The **product or package** you want\n🔹 **Country / currency** if it changes how we invoice\n🔹 Any **prior order or ticket** reference\n\n**House rules**\n🔸 Keep the thread focused — avoid unnecessary pings.\n🔸 Serious buyers only; abuse may lead to **restriction**.')
  );
  const [extraMessageContent, setExtraMessageContent] = useState(panel.extraMessageContent || '');

  const [permissions, setPermissions] = useState(panel.permissions || {
    addReactions: true,
    attachFiles: true,
    embedLinks: false,
    sendVoiceMessages: true,
    useExternalEmojis: true,
    useExternalStickers: true,
    useAppCommands: false
  });

  const togglePermission = (key) => {
    setPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const addRole = (roleId) => {
    const cleanId = (roleId || '').replace(/[^\d]/g, '');
    if (!cleanId) return;
    if (!supportRoles.includes(cleanId)) {
      setSupportRoles([...supportRoles, cleanId]);
    }
    setNewRoleIdInput('');
  };

  const removeRole = (roleId) => {
    setSupportRoles(supportRoles.filter(r => r !== roleId));
  };

  const insertVariable = (varText) => {
    setCustomTicketName(prev => prev + varText);
  };

  const handleSave = () => {
    onSave({
      ...panel,
      channelType: ticketStyle,
      selectionMode: 'buttons',
      category,
      claimedCategoryId,
      showClaimButton,
      showCloseButton,
      authorCanClaim,
      authorCanClose,
      openLogChannel,
      closeLogChannel,
      supportRoles,
      customTicketName,
      welcomeMessage: {
        ...(panel.welcomeMessage || {}),
        content: welcomeContent
      },
      extraMessageContent,
      permissions
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-[#0b0b0d]/98 border border-white/[0.12] rounded-[16px] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-[0_32px_80px_rgba(0,0,0,0.85)] overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-4 h-4 text-zinc-400" />
            <h2 className="text-base font-display font-bold text-white">Panel Settings</h2>
          </div>
          <button onClick={onClose} className="xa-btn p-1.5 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs text-zinc-300">
          {/* Ticket Style */}
          <div className="space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-white">Ticket Style</h3>
              <p className="text-[11px] text-zinc-500">Default channel mode created when a user opens a ticket.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'text', title: 'Text Channel', desc: 'Private text channel per ticket.', icon: MessageSquare },
                { id: 'thread', title: 'Thread', desc: 'Private thread in the panel channel.', icon: Hash },
              ].map(({ id, title, desc, icon: Icon }) => {
                const selected = ticketStyle === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTicketStyle(id)}
                    className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                      selected
                        ? 'bg-white/[0.07] border-white/35'
                        : 'bg-white/[0.02] border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      selected ? 'bg-white text-black border-white' : 'bg-white/[0.04] text-zinc-400 border-white/[0.08]'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 flex-1">
                      <div className="font-semibold text-xs text-white">{title}</div>
                      <p className="text-[11px] text-zinc-500">{desc}</p>
                    </div>
                    {selected && <Check className="w-4 h-4 text-white shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* IDs */}
          <div className="space-y-4 pt-4 border-t border-white/[0.06]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-white">Default Open Category ID</label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={category}
                    onChange={(e) => setCategory(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Enter Open Category ID"
                    className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-white">Claimed Tickets Category ID</label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={claimedCategoryId}
                    onChange={(e) => setClaimedCategoryId(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Move here when claimed"
                    className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {[
                { label: 'Claim Ticket Button', active: showClaimButton, toggle: () => setShowClaimButton(v => !v) },
                { label: 'Close Ticket Button', active: showCloseButton, toggle: () => setShowCloseButton(v => !v) },
                { label: 'Creator Can Claim', active: authorCanClaim, toggle: () => setAuthorCanClaim(v => !v) },
                { label: 'Creator Can Close', active: authorCanClose, toggle: () => setAuthorCanClose(v => !v) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className="bg-white/[0.02] border border-white/[0.08] rounded-xl px-3 py-2.5 flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="text-zinc-200 font-medium">{item.label}</span>
                  <span className={`text-[10px] font-mono uppercase ${item.active ? 'text-emerald-400' : 'text-zinc-500'}`}>
                    {item.active ? 'On' : 'Off'}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-white">Open Log Channel ID</label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={openLogChannel}
                    onChange={(e) => setOpenLogChannel(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Enter Channel ID"
                    className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-white">Close Log Channel ID</label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-zinc-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={closeLogChannel}
                    onChange={(e) => setCloseLogChannel(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Enter Channel ID"
                    className="w-full xa-input pl-8 pr-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Support Role IDs */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-white">Default Support Role IDs</label>
              <div className="xa-input p-2.5 flex flex-wrap items-center gap-2">
                {supportRoles.map((roleId, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded-md bg-white/[0.07] border border-white/[0.12] text-[11px] font-mono text-zinc-200 inline-flex items-center gap-1.5">
                    <span>{roleId}</span>
                    <button type="button" onClick={() => removeRole(roleId)} className="text-zinc-500 hover:text-rose-400 cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={newRoleIdInput}
                    onChange={(e) => setNewRoleIdInput(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addRole(newRoleIdInput);
                      }
                    }}
                    placeholder="Enter Role ID..."
                    className="flex-1 bg-transparent border-none text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none min-w-[120px]"
                  />
                  <button
                    type="button"
                    onClick={() => addRole(newRoleIdInput)}
                    className="xa-btn px-2.5 py-1 text-[11px] shrink-0"
                  >
                    <Plus className="w-3 h-3" /> Add ID
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Naming & Messages */}
          <div className="space-y-4 pt-4 border-t border-white/[0.06]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-white">Custom Ticket Name</label>
                <select
                  onChange={(e) => {
                    if (e.target.value) insertVariable(e.target.value);
                    e.target.value = '';
                  }}
                  className="xa-input px-2 py-1 text-[10.5px] font-mono cursor-pointer"
                >
                  <option value="">Insert Variable...</option>
                  <option value="{USER_NAME}">{`{USER_NAME}`}</option>
                  <option value="{USER_ID}">{`{USER_ID}`}</option>
                  <option value="{TICKET_NUM}">{`{TICKET_NUM}`}</option>
                </select>
              </div>
              <input
                type="text"
                value={customTicketName}
                onChange={(e) => setCustomTicketName(e.target.value)}
                className="w-full xa-input px-3 py-2 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-white">Opening Embed Message</label>
              <textarea
                rows={9}
                value={welcomeContent}
                onChange={(e) => setWelcomeContent(e.target.value)}
                className="w-full xa-input p-3 text-xs font-mono leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-white">Extra Message Content</label>
              <input
                type="text"
                value={extraMessageContent}
                onChange={(e) => setExtraMessageContent(e.target.value)}
                placeholder="Optional text sent above the opening embed"
                className="w-full xa-input px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Permissions */}
          <div className="space-y-3 pt-4 border-t border-white/[0.06]">
            <div>
              <h4 className="text-xs font-semibold text-white">Ticket Opener Permissions</h4>
              <p className="text-[11px] text-zinc-500">Applies only to the ticket author inside text channel tickets.</p>
            </div>

            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-[10.5px] font-mono text-zinc-500 pb-2 border-b border-white/[0.06]">
                <Lock className="w-3 h-3" /> Required permissions (always enabled)
              </div>
              {['View Channel', 'Read Message History', 'Send Messages'].map((name) => (
                <div key={name} className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{name}</span>
                  <span className="text-[10px] font-mono uppercase text-emerald-400">Active</span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-1">
              {[
                { key: 'addReactions', name: 'Add Reactions' },
                { key: 'attachFiles', name: 'Attach Files & Upload Images' },
                { key: 'embedLinks', name: 'Embed Links' },
                { key: 'sendVoiceMessages', name: 'Send Voice Messages' },
                { key: 'useExternalEmojis', name: 'Use External Emojis' },
                { key: 'useExternalStickers', name: 'Use External Stickers' },
                { key: 'useAppCommands', name: 'Use Application Commands' },
              ].map((perm) => {
                const isActive = permissions[perm.key];
                return (
                  <div key={perm.key} className="flex items-center justify-between text-xs">
                    <span className="text-zinc-200 font-medium">{perm.name}</span>
                    <button
                      type="button"
                      onClick={() => togglePermission(perm.key)}
                      className="flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className={`text-[10px] font-mono uppercase ${isActive ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {isActive ? 'On' : 'Off'}
                      </span>
                      <div className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                        isActive ? 'bg-white justify-end' : 'bg-white/15 justify-start'
                      }`}>
                        <div className={`w-4 h-4 rounded-full shadow ${isActive ? 'bg-black' : 'bg-zinc-400'}`} />
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/[0.08] bg-black/40 flex items-center justify-end gap-2.5">
          <button onClick={onClose} className="xa-btn px-4 py-2 text-xs">
            Cancel
          </button>
          <button onClick={handleSave} className="xa-btn-primary px-5 py-2 text-xs">
            <Save className="w-3.5 h-3.5" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
