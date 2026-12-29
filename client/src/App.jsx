import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import DashboardOverview from './components/DashboardOverview.jsx';
import ServerManagement from './components/ServerManagement.jsx';
import PanelEditor from './components/PanelEditor.jsx';
import TicketHistory from './components/TicketHistory.jsx';
import Settings from './components/Settings.jsx';
import AuditLogs from './components/AuditLogs.jsx';
import ServerEmojis from './components/ServerEmojis.jsx';
import LoginPage from './components/LoginPage.jsx';
import AmbientEffects from './components/AmbientEffects.jsx';
import Payment from './components/Payment.jsx';
import BotInfo from './components/BotInfo.jsx';
import CloseDm from './components/CloseDm.jsx';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const auth = localStorage.getItem('adam_admin_auth') || sessionStorage.getItem('adam_admin_auth');
    const user = localStorage.getItem('adam_admin_user') || sessionStorage.getItem('adam_admin_user');
    return auth === 'authenticated' && Boolean(user) && user !== 'adamadmin';
  });
  const [currentTab, setCurrentTabState] = useState(() => {
    return localStorage.getItem('adam_active_tab') || 'panels';
  });
  const setCurrentTab = (tab) => {
    localStorage.setItem('adam_active_tab', tab);
    setCurrentTabState(tab);
  };
  const [stats, setStats] = useState(null);
  const [panels, setPanels] = useState({});
  const [activePanel, setActivePanel] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [settings, setSettings] = useState({});
  const [channels, setChannels] = useState([]);
  const [roles, setRoles] = useState([]);
  const [emojis, setEmojis] = useState([]);
  const [serverCategories, setServerCategories] = useState([]);
  const [botStatus, setBotStatus] = useState({ online: false });

  const [selectedGuildId, setSelectedGuildId] = useState('');

  // Fetch initial data
  const fetchData = async (guildId = selectedGuildId) => {
    try {
      const gParam = guildId ? `?guildId=${guildId}` : '';
      const [resStats, resPanels, resTickets, resSettings, resChannels, resRoles, resEmojis, resCategories, resStatus] = await Promise.all([
        fetch(`/api/stats${gParam}`).then(r => r.json()),
        fetch('/api/panels').then(r => r.json()),
        fetch('/api/tickets').then(r => r.json()),
        fetch(`/api/settings${gParam}`).then(r => r.json()),
        fetch(`/api/discord/channels${gParam}`).then(r => r.json()),
        fetch(`/api/discord/roles${gParam}`).then(r => r.json()),
        fetch(`/api/discord/emojis${gParam}`).then(r => r.json()),
        fetch(`/api/discord/categories${gParam}`).then(r => r.json()),
        fetch('/api/bot/status').then(r => r.json()),
      ]);

      setStats(resStats);
      setPanels(resPanels);
      setActivePanel(resPanels['default-purchase-panel'] || Object.values(resPanels)[0]);
      setTickets(resTickets);
      setSettings(resSettings);
      setChannels(resChannels);
      setRoles(resRoles);
      setEmojis(resEmojis);
      setServerCategories(resCategories);
      setBotStatus(resStatus);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  };

  const handleSelectGuild = (gId) => {
    setSelectedGuildId(gId);
    fetchData(gId);
  };

  useEffect(() => {
    fetchData();

    // Setup WebSocket for live updates
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.event === 'ticket_created' || message.event === 'ticket_updated' || message.event === 'ticket_closed') {
          fetchData();
        }
      } catch (e) {
        console.error('WS parse error:', e);
      }
    };

    // Poll live bot connection status every 30s so removals show up immediately
    const statusTimer = setInterval(() => {
      fetch('/api/bot/status')
        .then(r => r.json())
        .then(data => setBotStatus(data))
        .catch(() => {});
    }, 30000);

    return () => {
      clearInterval(statusTimer);
      socket.close();
    };
  }, []);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('adam_admin_token') || sessionStorage.getItem('adam_admin_token');
    return {
      'Content-Type': 'application/json',
      'x-adam-admin-auth': 'authenticated',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  };

  const handleSavePanel = async (updatedPanel, options = {}) => {
    try {
      const res = await fetch(`/api/panels/${updatedPanel.id}`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(updatedPanel)
      });
      const data = await res.json();
      if (data.success) {
        setPanels(prev => ({ ...prev, [data.panel.id]: data.panel }));
        if (!activePanel || activePanel.id === data.panel.id) {
          setActivePanel(data.panel);
        }
        if (!options.skipRefresh) {
          fetchData();
        }
      }
      return data;
    } catch (err) {
      console.error('Save panel error:', err);
      return { success: false, error: err.message };
    }
  };

  const handleDeployPanel = async (panelId, channelId) => {
    const res = await fetch(`/api/panels/${panelId}/deploy`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ channelId })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Deploy failed');
    }
    return data;
  };

  const handleCloseTicket = async (ticketId) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/close`, { 
        method: 'POST',
        headers: getAuthHeaders()
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Close ticket error:', err);
    }
  };

  const handleSaveSettings = async (newSettings) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(newSettings)
      });
      const data = await res.json();
      if (data.success) setSettings(data.settings);
    } catch (err) {
      console.error('Save settings error:', err);
    }
  };

  const tabTitles = {
    dashboard: 'Server Management',
    panels: 'Panels & Embed Builder',
    payment: 'Payment & UPI QR',
    templates: 'Templates',
    history: 'Ticket History',
    close_dm: 'Close Ticket DM',
    applications: 'Applications',
    custom_commands: 'Custom Commands',
    statistics: 'Statistics',
    settings: 'Settings',
    permissions: 'Permissions',
    audit_logs: 'Audit Logs',
    bot_info: 'Bot Info',
    personalizer: 'Bot Personalizer',
    emojis: 'Server Emojis'
  };

  const handleLogout = () => {
    localStorage.removeItem('adam_admin_auth');
    localStorage.removeItem('adam_admin_user');
    localStorage.removeItem('adam_admin_token');
    sessionStorage.removeItem('adam_admin_auth');
    sessionStorage.removeItem('adam_admin_user');
    sessionStorage.removeItem('adam_admin_token');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="relative flex min-h-screen bg-black text-zinc-100 font-sans">
      <AmbientEffects />
      <div className="relative z-10 flex w-full min-h-screen">
        <Sidebar 
          currentTab={currentTab} 
          setCurrentTab={setCurrentTab} 
          serverInfo={settings}
          selectedGuildId={selectedGuildId}
          onSelectGuild={handleSelectGuild}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Header 
            botStatus={botStatus} 
            currentTabTitle={tabTitles[currentTab] || 'Server Management'} 
            activeServer={stats?.activeServer}
            onLogout={handleLogout}
          />

          {botStatus?.online && botStatus?.primaryGuildJoined === false && (
            <div className="mx-6 mt-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 backdrop-blur-md">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-rose-300 font-semibold text-[13px]">
                  <span className="inline-block w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
                  Bot Removed From Primary Server ({botStatus.primaryGuildId || '1521227404335513610'})
                </div>
                <p className="text-[11.5px] text-rose-200/80 leading-relaxed">
                  <strong>{botStatus.username || 'Adam Corp#2627'}</strong> is online, but is not currently in <strong>ADAM CORPORATION</strong> — button clicks will show <em>&quot;This interaction failed&quot;</em> until re-invited.
                  {botStatus.lastRemoval?.timestamp && (
                    <> Last event: <span className="font-mono">{new Date(botStatus.lastRemoval.timestamp).toLocaleString()}</span>.</>
                  )}
                  {' '}Redeploy <strong>adam-security-bot</strong> (commit <span className="font-mono">fbe882f</span>) so Anti-Nuke keeps this bot whitelisted permanently.
                </p>
              </div>
              <a
                href={botStatus.botInviteUrl || 'https://discord.com/oauth2/authorize?client_id=1553095078460002454&permissions=8&scope=bot%20applications.commands'}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center justify-center rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[12px] font-semibold px-3.5 py-2 transition-colors"
              >
                Re-Invite Bot
              </a>
            </div>
          )}

          <main key={currentTab} className="flex-1 overflow-y-auto pb-12 xa-page-enter">
          {currentTab === 'dashboard' && (
            <DashboardOverview 
              stats={stats} 
              tickets={tickets} 
              onSelectTicket={() => setCurrentTab('history')} 
              onNavigateTab={(tab) => setCurrentTab(tab)}
            />
          )}

          {currentTab === 'server_management' && (
            <ServerManagement 
              onSelectServer={(serverId) => setCurrentTab('panels')}
              serverInfo={settings}
            />
          )}

          {currentTab === 'panels' && (
            <PanelEditor 
              panelData={activePanel} 
              panels={panels}
              onSave={handleSavePanel} 
              onDeploy={handleDeployPanel} 
              channels={channels} 
              roles={roles} 
              emojis={emojis}
              categories={serverCategories}
            />
          )}

          {currentTab === 'emojis' && (
            <ServerEmojis 
              emojis={emojis} 
              serverInfo={settings} 
            />
          )}

          {currentTab === 'payment' && (
            <Payment />
          )}

          {currentTab === 'history' && (
            <TicketHistory 
              tickets={tickets} 
              onCloseTicket={handleCloseTicket} 
            />
          )}

          {currentTab === 'close_dm' && (
            <CloseDm />
          )}

          {currentTab === 'settings' && (
            <Settings 
              settings={settings} 
              onSaveSettings={handleSaveSettings} 
            />
          )}

          {currentTab === 'audit_logs' && (
            <AuditLogs />
          )}

          {currentTab === 'bot_info' && (
            <BotInfo />
          )}

          {!['dashboard', 'panels', 'payment', 'emojis', 'history', 'close_dm', 'settings', 'audit_logs', 'bot_info'].includes(currentTab) && (
            <div className="p-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="xa-card px-10 py-12 max-w-md w-full space-y-3">
                <span className="xa-eyebrow mx-auto">Module</span>
                <h2 className="text-xl font-display font-bold text-white capitalize">{tabTitles[currentTab]}</h2>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  This section is ready for future custom extensions.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
      </div>
    </div>
  );
}
