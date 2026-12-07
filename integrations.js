

(function () {
  'use strict';

  let NC = window.NexusCore || null;

  const STORAGE_KEY = 'nexusCoreIntegrations_v1';
  const CATEGORIES = [
    'Communication',
    'DevOps & Incident',
    'Monitoring & Telemetry',
    'CRM & Business',
    'Cloud & Data'
  ];
  const SYNC_INTERVALS = ['Real-time', '5 min', '15 min', 'Hourly'];
  const ENVIRONMENTS = ['Production', 'Staging', 'Development'];
  const ALL_TRIGGERS = [
    { id: 'incidents', label: 'Incidents & Outages' },
    { id: 'infra', label: 'Infrastructure Health' },
    { id: 'api_errors', label: 'API 4xx / 5xx Errors' },
    { id: 'ai_health', label: 'AI Model Alerts' },
    { id: 'audit', label: 'Audit Trail Events' }
  ];

  const CATALOG = [
    {
      id: 'INT-SLACK',
      name: 'Slack',
      short: 'SL',
      accentCls: 'bg-emerald-500/15 border-emerald-500/35 text-nexus-accent',
      category: 'Communication',
      authType: 'OAuth 2.0 (Simulated)',
      targetLabel: 'Channel or Webhook URL',
      targetPlaceholder: '#nexus-ops-alerts',
      description: 'Deliver real-time incident alerts, SLA warnings, and workspace summaries directly to Slack channels.',
      scopes: ['chat:write', 'channels:read', 'incoming-webhook'],
      defaultConnected: true,
      defaultTarget: '#nexus-ops-alerts',
      defaultSync: 'Real-time',
      defaultEnv: 'Production',
      defaultTriggers: ['incidents', 'infra', 'ai_health']
    },
    {
      id: 'INT-TEAMS',
      name: 'Microsoft Teams',
      short: 'MT',
      accentCls: 'bg-blue-500/15 border-blue-500/35 text-nexus-blue',
      category: 'Communication',
      authType: 'Incoming Webhook',
      targetLabel: 'Teams Channel / Connector URL',
      targetPlaceholder: 'https://outlook.office.com/webhook/...',
      description: 'Send adaptive operational cards and executive incident notifications to Microsoft Teams channels.',
      scopes: ['cards:send', 'channel:notify'],
      defaultConnected: false,
      defaultTarget: '',
      defaultSync: 'Real-time',
      defaultEnv: 'Production',
      defaultTriggers: ['incidents', 'infra']
    },
    {
      id: 'INT-GITHUB',
      name: 'GitHub Enterprise',
      short: 'GH',
      accentCls: 'bg-purple-500/15 border-purple-500/35 text-nexus-purple',
      category: 'DevOps & Incident',
      authType: 'OAuth App / PAT',
      targetLabel: 'Organization / Repository',
      targetPlaceholder: 'northstar-labs/nexus-core',
      description: 'Correlate deployment commits, pull requests, and workflow runs with platform latency and incidents.',
      scopes: ['repo:status', 'deployments:read', 'webhooks:write'],
      defaultConnected: true,
      defaultTarget: 'northstar-labs/nexus-core',
      defaultSync: 'Real-time',
      defaultEnv: 'Production',
      defaultTriggers: ['incidents', 'audit']
    },
    {
      id: 'INT-PAGERDUTY',
      name: 'PagerDuty',
      short: 'PD',
      accentCls: 'bg-emerald-500/15 border-emerald-500/35 text-nexus-accent',
      category: 'DevOps & Incident',
      authType: 'Routing Key (Events v2)',
      targetLabel: 'Escalation Policy / Service',
      targetPlaceholder: 'Primary SRE Escalation',
      description: 'Trigger automated on-call paging for Critical incidents and auto-resolve alerts when services recover.',
      scopes: ['events:trigger', 'incidents:resolve', 'schedules:read'],
      defaultConnected: true,
      defaultTarget: 'Primary SRE Escalation',
      defaultSync: 'Real-time',
      defaultEnv: 'Production',
      defaultTriggers: ['incidents', 'infra', 'api_errors']
    },
    {
      id: 'INT-DATADOG',
      name: 'Datadog',
      short: 'DD',
      accentCls: 'bg-purple-500/15 border-purple-500/35 text-nexus-purple',
      category: 'Monitoring & Telemetry',
      authType: 'API & App Key',
      targetLabel: 'Datadog Site / Intake Region',
      targetPlaceholder: 'datadoghq.eu (EU1)',
      description: 'Stream cluster CPU/memory metrics, uptime probes, and AI inference latency into Datadog dashboards.',
      scopes: ['metrics:write', 'logs:ingest', 'monitors:read'],
      defaultConnected: false,
      defaultTarget: '',
      defaultSync: '5 min',
      defaultEnv: 'Production',
      defaultTriggers: ['infra', 'ai_health']
    },
    {
      id: 'INT-SENTRY',
      name: 'Sentry',
      short: 'SN',
      accentCls: 'bg-amber-500/15 border-amber-500/35 text-nexus-amber',
      category: 'Monitoring & Telemetry',
      authType: 'DSN / Auth Token',
      targetLabel: 'Sentry Project Slug',
      targetPlaceholder: 'northstar/api-gateway',
      description: 'Link HTTP 5xx gateway errors and upstream worker exceptions directly to Sentry issue tracking.',
      scopes: ['issues:write', 'releases:read'],
      defaultConnected: false,
      defaultTarget: '',
      defaultSync: 'Real-time',
      defaultEnv: 'Staging',
      defaultTriggers: ['api_errors', 'incidents']
    },
    {
      id: 'INT-HUBSPOT',
      name: 'HubSpot CRM',
      short: 'HS',
      accentCls: 'bg-amber-500/15 border-amber-500/35 text-nexus-amber',
      category: 'CRM & Business',
      authType: 'OAuth 2.0 (Simulated)',
      targetLabel: 'Portal ID / Pipeline',
      targetPlaceholder: 'portal-48219 · Enterprise Accounts',
      description: 'Synchronize workspace health indicators, SLA compliance status, and usage summaries with CRM records.',
      scopes: ['crm.objects.companies.write', 'timeline:write'],
      defaultConnected: false,
      defaultTarget: '',
      defaultSync: 'Hourly',
      defaultEnv: 'Production',
      defaultTriggers: ['audit']
    },
    {
      id: 'INT-SALESFORCE',
      name: 'Salesforce',
      short: 'SF',
      accentCls: 'bg-blue-500/15 border-blue-500/35 text-nexus-blue',
      category: 'CRM & Business',
      authType: 'OAuth 2.0 Connected App',
      targetLabel: 'Instance Subdomain',
      targetPlaceholder: 'northstar.my.salesforce.com',
      description: 'Map enterprise workspace accounts and escalate critical SLA breach reports to account teams.',
      scopes: ['api', 'refresh_token', 'chatter_api'],
      defaultConnected: false,
      defaultTarget: '',
      defaultSync: 'Hourly',
      defaultEnv: 'Production',
      defaultTriggers: ['incidents', 'audit']
    },
    {
      id: 'INT-AWS',
      name: 'AWS CloudWatch',
      short: 'AW',
      accentCls: 'bg-amber-500/15 border-amber-500/35 text-nexus-amber',
      category: 'Cloud & Data',
      authType: 'IAM Role ARN (Simulated)',
      targetLabel: 'Log Group / Region',
      targetPlaceholder: '/nexus/eu-west-1/telemetry',
      description: 'Ingest regional cluster telemetry and archive structured audit & API gateway streams to CloudWatch.',
      scopes: ['logs:PutLogEvents', 'cloudwatch:PutMetricData'],
      defaultConnected: true,
      defaultTarget: '/nexus/eu-west-1/telemetry',
      defaultSync: '5 min',
      defaultEnv: 'Production',
      defaultTriggers: ['infra', 'api_errors', 'audit']
    },
    {
      id: 'INT-WEBHOOK',
      name: 'Custom Webhook',
      short: 'WH',
      accentCls: 'bg-nexus-raised border-nexus-border text-nexus-text',
      category: 'Cloud & Data',
      authType: 'HMAC-SHA256 Signing Secret',
      targetLabel: 'Endpoint HTTPS URL',
      targetPlaceholder: 'https://hooks.yourcompany.io/nexus-events',
      description: 'Forward signed JSON event payloads from NEXUS CORE to any internal automation endpoint.',
      scopes: ['webhook:deliver', 'hmac:sign'],
      defaultConnected: false,
      defaultTarget: '',
      defaultSync: 'Real-time',
      defaultEnv: 'Development',
      defaultTriggers: ['incidents', 'api_errors', 'audit']
    }
  ];

  let storeByWorkspace = {};
  let activeCategory = 'all';
  let resetArmed = false;
  let resetTimer = null;
  let lastOpenedCardId = null;

  function maskSecret(val) {
    const s = String(val || '').trim();
    if (!s) return '';
    if (s.includes('••••')) return s;
    const tail = s.length >= 4 ? s.slice(-4) : '••••';
    return `sec_••••••••••••${tail}`;
  }

  function makeDemoSecret(id) {
    const slug = String(id || 'int').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(-4);
    const tail = Math.random().toString(16).slice(2, 6);
    return `nxc_${slug}_••••••••••••${tail}`;
  }

  function getWorkspaceId() {
    const ws = NC.getActiveWorkspace();
    return ws?.id || 'ws_northstar_9f42a';
  }

  function createDefaultWorkspaceState() {
    const now = Date.now();
    const states = {};
    CATALOG.forEach((item, idx) => {
      const connected = Boolean(item.defaultConnected);
      states[item.id] = {
        status: connected ? 'Connected' : 'Disconnected',
        target: item.defaultTarget || '',
        credentialPreview: connected ? makeDemoSecret(item.id) : '',
        syncInterval: item.defaultSync || 'Real-time',
        environment: item.defaultEnv || 'Production',
        triggers: [...(item.defaultTriggers || ['incidents'])],
        connectedAt: connected ? new Date(now - (idx + 2) * 3600000 * 6).toISOString() : null,
        lastSyncedAt: connected ? new Date(now - (idx * 7 + 3) * 60000).toISOString() : null,
        eventsDelivered: connected ? (140 + idx * 53) : 0,
        lastTestStatus: connected ? 'Simulated handshake OK (200)' : 'Not tested yet'
      };
    });
    return {
      items: states,
      settings: {
        outboundEnabled: true,
        autoRetry: true,
        signPayloads: true,
        defaultSync: 'Real-time',
        retryPolicy: '3 retries · Exponential'
      }
    };
  }

  function validateWorkspaceState(rawWs) {
    const def = createDefaultWorkspaceState();
    if (!rawWs || typeof rawWs !== 'object') return def;

    const cleanItems = {};
    CATALOG.forEach((cat) => {
      const saved = rawWs.items && typeof rawWs.items === 'object' ? rawWs.items[cat.id] : null;
      if (!saved || typeof saved !== 'object') {
        cleanItems[cat.id] = def.items[cat.id];
        return;
      }
      const status = saved.status === 'Connected' ? 'Connected' : 'Disconnected';
      const validTriggers = Array.isArray(saved.triggers)
        ? Array.from(new Set(saved.triggers.filter((t) => ALL_TRIGGERS.some((x) => x.id === t))))
        : def.items[cat.id].triggers;
      const toIsoOrNull = (v) => {
        if (!v) return null;
        const d = new Date(v);
        return Number.isNaN(d.getTime()) ? null : d.toISOString();
      };
      cleanItems[cat.id] = {
        status,
        target: String(saved.target || ''),
        credentialPreview: status === 'Connected' ? (maskSecret(saved.credentialPreview) || makeDemoSecret(cat.id)) : '',
        syncInterval: SYNC_INTERVALS.includes(saved.syncInterval) ? saved.syncInterval : cat.defaultSync,
        environment: ENVIRONMENTS.includes(saved.environment) ? saved.environment : cat.defaultEnv,
        triggers: validTriggers.length ? validTriggers : ['incidents'],
        connectedAt: status === 'Connected' ? (toIsoOrNull(saved.connectedAt) || new Date().toISOString()) : null,
        lastSyncedAt: status === 'Connected' ? (toIsoOrNull(saved.lastSyncedAt) || new Date().toISOString()) : null,
        eventsDelivered: Math.max(0, Number(saved.eventsDelivered) || 0),
        lastTestStatus: String(saved.lastTestStatus || (status === 'Connected' ? 'Simulated handshake OK (200)' : 'Not tested yet'))
      };
    });

    const rawSet = rawWs.settings && typeof rawWs.settings === 'object' ? rawWs.settings : {};
    const validPolicies = ['3 retries · Exponential', '5 retries · Linear', 'No retry'];
    return {
      items: cleanItems,
      settings: {
        outboundEnabled: rawSet.outboundEnabled !== false,
        autoRetry: rawSet.autoRetry !== false,
        signPayloads: rawSet.signPayloads !== false,
        defaultSync: SYNC_INTERVALS.includes(rawSet.defaultSync) ? rawSet.defaultSync : 'Real-time',
        retryPolicy: validPolicies.includes(rawSet.retryPolicy) ? rawSet.retryPolicy : '3 retries · Exponential'
      }
    };
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(storeByWorkspace));
      return true;
    } catch (err) {
      return false;
    }
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        storeByWorkspace = {};
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        storeByWorkspace = {};
        return;
      }
      const clean = {};
      Object.keys(parsed).forEach((wsId) => {
        if (wsId && typeof wsId === 'string') {
          clean[wsId] = validateWorkspaceState(parsed[wsId]);
        }
      });
      storeByWorkspace = clean;
    } catch (err) {
      storeByWorkspace = {};
    }
  }

  function getWsState() {
    const wsId = getWorkspaceId();
    if (!storeByWorkspace[wsId]) {
      storeByWorkspace[wsId] = createDefaultWorkspaceState();
      saveStore();
    }
    return storeByWorkspace[wsId];
  }

  function guardPaused() {
    if (NC.isAccountPaused()) {
      NC.showToast('Account is paused — reactivate your account to manage integrations', 'error');
      return true;
    }
    return false;
  }

  function statusBadge(status) {
    if (status === 'Connected') {
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-nexus-accent text-[10px] font-bold"><span class="w-1.5 h-1.5 rounded-full bg-nexus-accent"></span>Connected</span>';
    }
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-nexus-raised border border-nexus-border text-nexus-muted text-[10px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-slate-500"></span>Disconnected</span>';
  }

  function triggerLabel(id) {
    return ALL_TRIGGERS.find((t) => t.id === id)?.label || id;
  }

  function buildShellHTML() {
    const section = document.getElementById('page-integrations');
    if (!section) return false;

    section.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="text-[10px] font-bold tracking-[2px] text-nexus-accent uppercase">ECOSYSTEM &amp; CONNECTORS</div>
            <span class="px-2 py-0.5 rounded-full bg-nexus-raised border border-nexus-border text-[10px] font-semibold text-nexus-muted">Simulated UI · Phase 6 Backend Auth</span>
            <button id="intResetDataBtn" type="button" class="px-2 py-0.5 rounded-full bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border hover:border-nexus-accent/50 text-[10px] font-semibold text-nexus-muted hover:text-nexus-accent transition">↺ Reset Integrations</button>
          </div>
          <h1 class="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-nexus-text mt-1.5">Integrations</h1>
          <p class="text-nexus-muted text-sm mt-1.5 max-w-2xl">
            Connect third-party tools, configure event routing, and manage connector settings for <span class="workspace-name-label font-semibold text-nexus-text">Northstar Labs</span>.
          </p>
        </div>
        <button id="intJumpSettingsBtn" type="button" class="h-10 px-4 rounded-xl bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-xs transition shrink-0">
          ⚙ Integration Settings
        </button>
      </div>

      <!-- 4 Integration Overview KPIs -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Available Connectors</div>
          <div id="intKpiTotal" class="font-display font-bold text-2xl sm:text-3xl text-nexus-text tabular-nums mt-2">0</div>
          <div class="text-[11px] text-nexus-muted mt-1.5">Across 5 categories</div>
        </article>
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Connected</div>
          <div id="intKpiConnected" class="font-display font-bold text-2xl sm:text-3xl text-nexus-accent tabular-nums mt-2">0</div>
          <div class="text-[11px] text-nexus-muted mt-1.5">Active in this workspace</div>
        </article>
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Disconnected</div>
          <div id="intKpiDisconnected" class="font-display font-bold text-2xl sm:text-3xl text-nexus-amber tabular-nums mt-2">0</div>
          <div class="text-[11px] text-nexus-muted mt-1.5">Ready to configure</div>
        </article>
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Active Event Routes</div>
          <div id="intKpiRoutes" class="font-display font-bold text-2xl sm:text-3xl text-nexus-blue tabular-nums mt-2">0</div>
          <div id="intKpiDeliveryMeta" class="text-[11px] text-nexus-muted mt-1.5">Outbound sync active</div>
        </article>
      </div>

      <!-- Category Tabs + Search / Status Toolbar -->
      <div class="rounded-2xl bg-nexus-panel border border-nexus-border p-4 sm:p-5 mb-6 shadow-lg space-y-4">
        <div id="intCategoryTabs" class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Integration categories"></div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <input id="intSearchInput" type="search" placeholder="Search integrations, category, scope or channel..." autocomplete="off" class="sm:col-span-6 h-10 px-3.5 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs placeholder:text-nexus-muted focus:outline-none focus:border-nexus-accent" />
          <select id="intStatusFilter" aria-label="Filter integrations by status" class="nexus-select sm:col-span-3 h-10 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
            <option value="all">All Statuses</option>
            <option value="Connected">Connected</option>
            <option value="Disconnected">Disconnected</option>
          </select>
          <button id="intResetFiltersBtn" type="button" disabled class="sm:col-span-3 h-10 px-4 rounded-xl bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition">
            Reset Filters
          </button>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-nexus-muted pt-1 border-t border-nexus-border/60">
          <span id="intResultCount" class="font-semibold text-nexus-text">0 integrations</span>
          <span>Click any card to inspect details, connect, or configure routing</span>
        </div>
      </div>

      <!-- Integration Cards Grid -->
      <div id="intCardsGrid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-7"></div>

      <!-- Global Integration Settings Card -->
      <section id="intGlobalSettingsSection" class="rounded-2xl bg-nexus-panel border border-nexus-border p-5 sm:p-6 shadow-lg">
        <div class="flex flex-wrap items-start justify-between gap-3 pb-4 mb-4 border-b border-nexus-border">
          <div>
            <span class="text-[10px] font-bold tracking-[2px] text-nexus-accent uppercase">INTEGRATION SETTINGS</span>
            <h2 class="font-display font-bold text-base text-nexus-text mt-1">Global Connector &amp; Delivery Settings</h2>
            <p class="text-xs text-nexus-muted mt-0.5">Configure outbound delivery defaults, payload signing, and retry behavior for this workspace.</p>
          </div>
          <span id="intOutboundStatusBadge"></span>
        </div>

        <form id="intGlobalSettingsForm" class="space-y-4">
          <div class="divide-y divide-nexus-border/60">
            <div class="pb-3.5 flex items-center justify-between gap-4">
              <div>
                <label id="intOutboundLabel" for="intOutboundToggle" class="block text-sm font-semibold text-nexus-text cursor-pointer">Outbound Event Delivery</label>
                <p id="intOutboundDesc" class="text-xs text-nexus-muted">Master switch to allow or pause simulated outbound syncs across all connected tools.</p>
              </div>
              <label for="intOutboundToggle" class="relative inline-flex items-center cursor-pointer shrink-0">
                <input id="intOutboundToggle" type="checkbox" role="switch" aria-labelledby="intOutboundLabel" aria-describedby="intOutboundDesc" class="toggle-checkbox sr-only" checked />
                <span class="toggle-label w-11 h-6 bg-[#273142] rounded-full transition-colors flex items-center px-0.5" aria-hidden="true">
                  <span class="toggle-dot w-5 h-5 bg-white rounded-full transition-transform"></span>
                </span>
              </label>
            </div>
            <div class="py-3.5 flex items-center justify-between gap-4">
              <div>
                <label id="intRetryLabel" for="intAutoRetryToggle" class="block text-sm font-semibold text-nexus-text cursor-pointer">Auto-Retry Failed Deliveries</label>
                <p id="intRetryDesc" class="text-xs text-nexus-muted">Automatically retry transient 5xx or timeout webhook responses.</p>
              </div>
              <label for="intAutoRetryToggle" class="relative inline-flex items-center cursor-pointer shrink-0">
                <input id="intAutoRetryToggle" type="checkbox" role="switch" aria-labelledby="intRetryLabel" aria-describedby="intRetryDesc" class="toggle-checkbox sr-only" checked />
                <span class="toggle-label w-11 h-6 bg-[#273142] rounded-full transition-colors flex items-center px-0.5" aria-hidden="true">
                  <span class="toggle-dot w-5 h-5 bg-white rounded-full transition-transform"></span>
                </span>
              </label>
            </div>
            <div class="py-3.5 flex items-center justify-between gap-4">
              <div>
                <label id="intSignLabel" for="intSignPayloadsToggle" class="block text-sm font-semibold text-nexus-text cursor-pointer">HMAC-SHA256 Payload Signing</label>
                <p id="intSignDesc" class="text-xs text-nexus-muted">Attach cryptographic signature headers on outbound webhook payloads (enforced in Phase 6).</p>
              </div>
              <label for="intSignPayloadsToggle" class="relative inline-flex items-center cursor-pointer shrink-0">
                <input id="intSignPayloadsToggle" type="checkbox" role="switch" aria-labelledby="intSignLabel" aria-describedby="intSignDesc" class="toggle-checkbox sr-only" checked />
                <span class="toggle-label w-11 h-6 bg-[#273142] rounded-full transition-colors flex items-center px-0.5" aria-hidden="true">
                  <span class="toggle-dot w-5 h-5 bg-white rounded-full transition-transform"></span>
                </span>
              </label>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label for="intDefaultSyncSelect" class="block text-xs text-nexus-muted mb-1.5">Default Sync Frequency</label>
              <select id="intDefaultSyncSelect" class="nexus-select w-full h-10 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
                <option value="Real-time">Real-time</option>
                <option value="5 min">Every 5 minutes</option>
                <option value="15 min">Every 15 minutes</option>
                <option value="Hourly">Hourly</option>
              </select>
            </div>
            <div>
              <label for="intRetryPolicySelect" class="block text-xs text-nexus-muted mb-1.5">Retry Backoff Policy</label>
              <select id="intRetryPolicySelect" class="nexus-select w-full h-10 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
                <option value="3 retries · Exponential">3 retries · Exponential</option>
                <option value="5 retries · Linear">5 retries · Linear</option>
                <option value="No retry">No retry</option>
              </select>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-nexus-border/60">
            <span class="text-[11px] text-nexus-muted">Phase 5 simulation layer · Real third-party OAuth &amp; encrypted vaults connect in Phase 6.</span>
            <button type="submit" class="h-10 px-5 rounded-xl bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-xs transition shrink-0">Save Integration Settings</button>
          </div>
        </form>
      </section>
    `;

    // 1. Integration Details Modal
    if (!document.getElementById('intDetailModal')) {
      const detailModal = document.createElement('div');
      detailModal.id = 'intDetailModal';
      detailModal.setAttribute('role', 'dialog');
      detailModal.setAttribute('aria-modal', 'true');
      detailModal.setAttribute('aria-labelledby', 'intDetailTitle');
      detailModal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-black/70 backdrop-blur-sm p-4';
      detailModal.innerHTML = `
        <div tabindex="0" class="w-full max-w-xl rounded-2xl bg-nexus-panel border border-nexus-border p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-3 pb-4 border-b border-nexus-border">
            <div class="flex items-start gap-3 min-w-0">
              <div id="intDetailIcon" class="w-11 h-11 rounded-xl border font-display font-bold text-sm flex items-center justify-center shrink-0">IN</div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span id="intDetailCat" class="text-[10px] font-bold tracking-[1.5px] text-nexus-accent uppercase">CATEGORY</span>
                  <span id="intDetailStatusBadge"></span>
                </div>
                <h3 id="intDetailTitle" class="font-display font-bold text-base text-nexus-text mt-1">Integration Details</h3>
              </div>
            </div>
            <button type="button" data-close-modal="intDetailModal" aria-label="Close modal" class="w-8 h-8 rounded-lg bg-nexus-raised border border-nexus-border text-nexus-text hover:text-nexus-accent shrink-0">&times;</button>
          </div>

          <div class="py-4 space-y-4 text-xs">
            <p id="intDetailDesc" class="text-xs text-nexus-muted leading-relaxed"></p>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Authentication Method</span>
                <strong id="intDetailAuth" class="block text-nexus-text mt-1">—</strong>
              </div>
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Target / Endpoint</span>
                <strong id="intDetailTarget" class="block font-mono text-[11px] text-nexus-accent truncate mt-1">—</strong>
              </div>
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Sync &amp; Environment</span>
                <strong id="intDetailEnvSync" class="block text-nexus-text mt-1">—</strong>
              </div>
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Masked Credential</span>
                <strong id="intDetailCred" class="block font-mono text-[11px] text-nexus-text truncate mt-1">—</strong>
              </div>
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Last Synced</span>
                <strong id="intDetailLastSync" class="block font-mono text-[11px] text-nexus-text tabular-nums mt-1">—</strong>
              </div>
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Handshake Status</span>
                <strong id="intDetailTestStatus" class="block text-nexus-accent mt-1">—</strong>
              </div>
            </div>

            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-nexus-muted mb-2">Required Scopes</div>
              <div id="intDetailScopes" class="flex flex-wrap gap-1.5"></div>
            </div>

            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-nexus-muted mb-2">Subscribed Event Triggers</div>
              <div id="intDetailTriggers" class="flex flex-wrap gap-1.5"></div>
            </div>
          </div>

          <div class="pt-4 border-t border-nexus-border flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <button id="intDetailTestBtn" type="button" class="h-9 px-3.5 rounded-xl bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-xs transition">Test Handshake</button>
              <button id="intDetailDisconnectBtn" type="button" class="hidden h-9 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-nexus-danger font-semibold text-xs transition">Disconnect</button>
            </div>
            <button id="intDetailConfigureBtn" type="button" class="h-9 px-4 rounded-xl bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-xs transition">Configure</button>
          </div>
        </div>
      `;
      document.body.appendChild(detailModal);

      detailModal.querySelectorAll('[data-close-modal]').forEach((b) => {
        b.addEventListener('click', () => closeIntModal('intDetailModal'));
      });
      detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) closeIntModal('intDetailModal');
      });
    }

    // 2. Connect / Configure Modal
    if (!document.getElementById('intConfigModal')) {
      const cfgModal = document.createElement('div');
      cfgModal.id = 'intConfigModal';
      cfgModal.setAttribute('role', 'dialog');
      cfgModal.setAttribute('aria-modal', 'true');
      cfgModal.setAttribute('aria-labelledby', 'intCfgTitle');
      cfgModal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-black/70 backdrop-blur-sm p-4';
      cfgModal.innerHTML = `
        <div tabindex="0" class="w-full max-w-lg rounded-2xl bg-nexus-panel border border-nexus-border p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-3 pb-4 border-b border-nexus-border">
            <div class="min-w-0">
              <div id="intCfgEyebrow" class="text-[10px] font-bold tracking-[2px] text-nexus-accent uppercase">CONNECT INTEGRATION</div>
              <h3 id="intCfgTitle" class="font-display font-bold text-base text-nexus-text mt-1">Configure Connector</h3>
            </div>
            <button type="button" data-close-modal="intConfigModal" aria-label="Close modal" class="w-8 h-8 rounded-lg bg-nexus-raised border border-nexus-border text-nexus-text hover:text-nexus-accent shrink-0">&times;</button>
          </div>

          <div class="mt-4 p-3 rounded-xl bg-nexus-raised border border-nexus-border text-[11px] text-nexus-muted leading-relaxed">
            <strong class="text-nexus-text">Simulated Connection (Phase 5):</strong> Credentials are masked locally and never sent to external servers. Live OAuth &amp; secret vaults activate in Phase 6.
          </div>

          <form id="intConfigForm" class="py-4 space-y-4 text-xs">
            <input id="intCfgIdInput" type="hidden" value="" />
            <div>
              <label id="intCfgTargetLabel" for="intCfgTargetInput" class="block text-xs text-nexus-muted mb-1.5">Target / Endpoint</label>
              <input id="intCfgTargetInput" type="text" required placeholder="" class="w-full h-10 px-3.5 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text font-mono text-xs focus:outline-none focus:border-nexus-accent" />
            </div>

            <div>
              <label for="intCfgSecretInput" class="block text-xs text-nexus-muted mb-1.5">API Token / Webhook Secret <span id="intCfgSecretHint" class="text-[10px] text-nexus-muted"></span></label>
              <input id="intCfgSecretInput" type="password" autocomplete="off" placeholder="Enter simulated token or leave blank to auto-generate" class="w-full h-10 px-3.5 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text font-mono text-xs focus:outline-none focus:border-nexus-accent" />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label for="intCfgSyncInput" class="block text-xs text-nexus-muted mb-1.5">Sync Frequency</label>
                <select id="intCfgSyncInput" class="nexus-select w-full h-10 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
                  <option value="Real-time">Real-time</option>
                  <option value="5 min">5 min</option>
                  <option value="15 min">15 min</option>
                  <option value="Hourly">Hourly</option>
                </select>
              </div>
              <div>
                <label for="intCfgEnvInput" class="block text-xs text-nexus-muted mb-1.5">Environment</label>
                <select id="intCfgEnvInput" class="nexus-select w-full h-10 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
                  <option value="Production">Production</option>
                  <option value="Staging">Staging</option>
                  <option value="Development">Development</option>
                </select>
              </div>
            </div>

            <div>
              <div class="text-xs text-nexus-muted mb-2">Event Triggers</div>
              <div id="intCfgTriggersList" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${ALL_TRIGGERS.map((t) => `
                  <label class="flex items-center gap-2 p-2.5 rounded-xl bg-nexus-raised border border-nexus-border cursor-pointer">
                    <input type="checkbox" name="intCfgTrigger" value="${NC.escapeHtml(t.id)}" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
                    <span class="text-xs text-nexus-text">${NC.escapeHtml(t.label)}</span>
                  </label>`).join('')}
              </div>
            </div>

            <div class="pt-3 border-t border-nexus-border flex flex-wrap items-center justify-end gap-2">
              <button type="button" data-close-modal="intConfigModal" class="h-10 px-4 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs font-semibold">Cancel</button>
              <button id="intCfgSubmitBtn" type="submit" class="h-10 px-5 rounded-xl bg-nexus-accent hover:brightness-110 text-[#06201b] text-xs font-bold transition">Connect Integration</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(cfgModal);

      cfgModal.querySelectorAll('[data-close-modal]').forEach((b) => {
        b.addEventListener('click', () => closeIntModal('intConfigModal'));
      });
      cfgModal.addEventListener('click', (e) => {
        if (e.target === cfgModal) closeIntModal('intConfigModal');
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const dEl = document.getElementById('intDetailModal');
      const cEl = document.getElementById('intConfigModal');
      if (cEl && !cEl.classList.contains('hidden')) closeIntModal('intConfigModal');
      else if (dEl && !dEl.classList.contains('hidden')) closeIntModal('intDetailModal');
    });

    return true;
  }

  function closeIntModal(modalId) {
    const restoreId = lastOpenedCardId;
    NC.closeModal(modalId);
    if (restoreId) {
      const exactBtn = Array.from(document.querySelectorAll('#intCardsGrid [data-int-detail]'))
        .find((el) => el.dataset.intDetail === restoreId);
      const fallback = exactBtn || document.getElementById('intSearchInput');
      fallback?.focus();
    }
  }

  function openDetailModal(id) {
    const cat = CATALOG.find((c) => c.id === id);
    if (!cat) return;
    const wsState = getWsState();
    const st = wsState.items[cat.id];
    const isConn = st.status === 'Connected';
    lastOpenedCardId = cat.id;

    const iconEl = document.getElementById('intDetailIcon');
    iconEl.textContent = cat.short;
    iconEl.className = `w-11 h-11 rounded-xl border font-display font-bold text-sm flex items-center justify-center shrink-0 ${cat.accentCls}`;

    document.getElementById('intDetailCat').textContent = cat.category;
    document.getElementById('intDetailStatusBadge').innerHTML = statusBadge(st.status);
    document.getElementById('intDetailTitle').textContent = cat.name;
    document.getElementById('intDetailDesc').textContent = cat.description;
    document.getElementById('intDetailAuth').textContent = cat.authType;
    document.getElementById('intDetailTarget').textContent = isConn ? (st.target || 'Default endpoint') : 'Not configured';
    document.getElementById('intDetailEnvSync').textContent = isConn ? `${st.environment} · ${st.syncInterval}` : '—';
    document.getElementById('intDetailCred').textContent = isConn ? (st.credentialPreview || '[Masked]') : 'None';
    document.getElementById('intDetailLastSync').textContent = isConn && st.lastSyncedAt ? NC.formatDate(st.lastSyncedAt, 'datetime') : 'Never synced';
    document.getElementById('intDetailTestStatus').textContent = st.lastTestStatus || 'Not tested yet';

    document.getElementById('intDetailScopes').innerHTML = cat.scopes
      .map((sc) => `<span class="px-2 py-0.5 rounded-md bg-nexus-bg border border-nexus-border font-mono text-[10px] text-slate-300">${NC.escapeHtml(sc)}</span>`)
      .join('');

    document.getElementById('intDetailTriggers').innerHTML = isConn && st.triggers.length
      ? st.triggers.map((t) => `<span class="px-2.5 py-0.5 rounded-full bg-nexus-accent/10 border border-nexus-accent/30 text-nexus-accent text-[10px] font-semibold">${NC.escapeHtml(triggerLabel(t))}</span>`).join('')
      : '<span class="text-nexus-muted">No active event subscriptions</span>';

    const testBtn = document.getElementById('intDetailTestBtn');
    const discBtn = document.getElementById('intDetailDisconnectBtn');
    const cfgBtn = document.getElementById('intDetailConfigureBtn');

    testBtn.dataset.id = cat.id;
    testBtn.disabled = !isConn;
    testBtn.classList.toggle('opacity-40', !isConn);
    testBtn.classList.toggle('cursor-not-allowed', !isConn);

    discBtn.dataset.id = cat.id;
    discBtn.classList.toggle('hidden', !isConn);

    cfgBtn.dataset.id = cat.id;
    cfgBtn.textContent = isConn ? 'Configure Connector' : 'Connect Integration';

    NC.openModal('intDetailModal');
  }

  function openConfigModal(id) {
    const cat = CATALOG.find((c) => c.id === id);
    if (!cat) return;
    if (guardPaused()) return;
    const wsState = getWsState();
    const st = wsState.items[cat.id];
    const isConn = st.status === 'Connected';
    lastOpenedCardId = cat.id;

    document.getElementById('intCfgIdInput').value = cat.id;
    document.getElementById('intCfgEyebrow').textContent = isConn ? 'CONFIGURE INTEGRATION' : 'CONNECT INTEGRATION';
    document.getElementById('intCfgTitle').textContent = isConn ? `Configure ${cat.name}` : `Connect ${cat.name}`;
    document.getElementById('intCfgTargetLabel').textContent = cat.targetLabel;
    const targetInput = document.getElementById('intCfgTargetInput');
    targetInput.placeholder = cat.targetPlaceholder;
    targetInput.value = st.target || (isConn ? '' : cat.defaultTarget || '');

    const secretInput = document.getElementById('intCfgSecretInput');
    secretInput.value = '';
    document.getElementById('intCfgSecretHint').textContent = isConn
      ? `(Current: ${st.credentialPreview} · leave blank to keep)`
      : '(Masked locally on save)';

    document.getElementById('intCfgSyncInput').value = st.syncInterval || wsState.settings.defaultSync || 'Real-time';
    document.getElementById('intCfgEnvInput').value = st.environment || 'Production';

    const activeTrigs = new Set(st.triggers || cat.defaultTriggers || ['incidents']);
    document.querySelectorAll('#intCfgTriggersList input[name="intCfgTrigger"]').forEach((cb) => {
      cb.checked = activeTrigs.has(cb.value);
    });

    document.getElementById('intCfgSubmitBtn').textContent = isConn ? 'Save Configuration' : `Connect ${cat.name}`;
    NC.openModal('intConfigModal');
  }

  function disconnectIntegration(id) {
    if (guardPaused()) return;
    const cat = CATALOG.find((c) => c.id === id);
    if (!cat) return;
    const wsState = getWsState();
    const st = wsState.items[cat.id];
    if (st.status !== 'Connected') return;

    const before = {
      status: st.status,
      target: st.target,
      environment: st.environment,
      syncInterval: st.syncInterval,
      triggers: st.triggers.join(', ')
    };

    st.status = 'Disconnected';
    st.credentialPreview = '';
    st.lastTestStatus = 'Disconnected by administrator';
    saveStore();

    NC.recordAuditEvent({
      actionType: 'Status Change',
      resource: 'Integration',
      resourceId: cat.id,
      summary: `Disconnected ${cat.name} integration`,
      before,
      after: { status: 'Disconnected' }
    });

    renderAll();
    NC.showToast(`${cat.name} disconnected`);
  }

  function renderGlobalSettingsUI() {
    const { settings } = getWsState();
    const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };

    setChk('intOutboundToggle', settings.outboundEnabled);
    setChk('intAutoRetryToggle', settings.autoRetry);
    setChk('intSignPayloadsToggle', settings.signPayloads);
    setVal('intDefaultSyncSelect', settings.defaultSync);
    setVal('intRetryPolicySelect', settings.retryPolicy);

    const badge = document.getElementById('intOutboundStatusBadge');
    if (badge) {
      badge.innerHTML = settings.outboundEnabled
        ? '<span class="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-nexus-accent text-[10px] font-bold">Delivery Active</span>'
        : '<span class="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-nexus-amber text-[10px] font-bold">Delivery Paused</span>';
    }
  }

  function renderAll() {
    const wsState = getWsState();
    const ws = NC.getActiveWorkspace();
    document.querySelectorAll('#page-integrations .workspace-name-label').forEach((el) => {
      el.textContent = ws?.name || 'Northstar Labs';
    });

    // KPIs
    const total = CATALOG.length;
    const connectedList = CATALOG.filter((c) => wsState.items[c.id]?.status === 'Connected');
    const connectedCount = connectedList.length;
    const disconnectedCount = total - connectedCount;
    const activeRoutes = connectedList.reduce((sum, c) => sum + (wsState.items[c.id]?.triggers?.length || 0), 0);

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('intKpiTotal', total);
    setTxt('intKpiConnected', connectedCount);
    setTxt('intKpiDisconnected', disconnectedCount);
    setTxt('intKpiRoutes', wsState.settings.outboundEnabled ? activeRoutes : 0);
    setTxt('intKpiDeliveryMeta', wsState.settings.outboundEnabled ? 'Outbound sync active' : 'Paused in Integration Settings');

    // Category Tabs
    const tabsEl = document.getElementById('intCategoryTabs');
    if (tabsEl) {
      const tabs = ['all', ...CATEGORIES];
      tabsEl.innerHTML = tabs.map((cat) => {
        const isAct = activeCategory === cat;
        const count = cat === 'all' ? total : CATALOG.filter((c) => c.category === cat).length;
        const label = cat === 'all' ? 'All Categories' : cat;
        const cls = isAct
          ? 'border-nexus-accent/50 bg-nexus-accent/15 text-nexus-accent'
          : 'border-nexus-border bg-nexus-raised text-nexus-muted hover:text-nexus-text';
        return `
          <button type="button" role="tab" aria-selected="${isAct}" data-int-cat="${NC.escapeHtml(cat)}" class="h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition ${cls}">
            <span>${NC.escapeHtml(label)}</span>
            <span class="text-[10px] opacity-80 tabular-nums">(${count})</span>
          </button>`;
      }).join('');
    }

    // Filter Catalog
    const q = (document.getElementById('intSearchInput')?.value || '').trim().toLowerCase();
    const statusF = document.getElementById('intStatusFilter')?.value || 'all';

    const filtered = CATALOG.filter((c) => {
      const st = wsState.items[c.id];
      const matchCat = activeCategory === 'all' || c.category === activeCategory;
      const matchSt = statusF === 'all' || st.status === statusF;
      const blob = `${c.name} ${c.category} ${c.description} ${c.scopes.join(' ')} ${st.target} ${st.environment}`.toLowerCase();
      return matchCat && matchSt && (!q || blob.includes(q));
    });

    const gridEl = document.getElementById('intCardsGrid');
    if (gridEl) {
      gridEl.innerHTML = filtered.length
        ? filtered.map((c) => {
            const st = wsState.items[c.id];
            const isConn = st.status === 'Connected';
            const cardBorder = isConn ? 'border-nexus-accent/35' : 'border-nexus-border';
            const metaLine = isConn
              ? `${st.target || 'Configured'} · ${st.syncInterval} · ${st.triggers.length} ${st.triggers.length === 1 ? 'trigger' : 'triggers'}`
              : `${c.authType} · Ready to connect`;
            const syncLine = isConn && st.lastSyncedAt
              ? `Synced ${NC.formatDate(st.lastSyncedAt, 'datetime')}`
              : 'Not connected';

            return `
              <article class="rounded-2xl bg-nexus-panel border ${cardBorder} hover:border-[#3b4a60] p-5 shadow-lg flex flex-col justify-between gap-4 transition">
                <div>
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="w-10 h-10 rounded-xl border font-display font-bold text-xs flex items-center justify-center shrink-0 ${c.accentCls}">${NC.escapeHtml(c.short)}</div>
                      <div class="min-w-0">
                        <h3 class="font-display font-bold text-sm text-nexus-text truncate">${NC.escapeHtml(c.name)}</h3>
                        <span class="block text-[10px] text-nexus-muted mt-0.5 truncate">${NC.escapeHtml(c.category)}</span>
                      </div>
                    </div>
                    <div class="shrink-0">${statusBadge(st.status)}</div>
                  </div>
                  <p class="text-xs text-nexus-muted leading-relaxed mt-3.5 line-clamp-2">${NC.escapeHtml(c.description)}</p>
                  <div class="mt-3.5 p-2.5 rounded-xl bg-nexus-raised border border-nexus-border space-y-1">
                    <div class="font-mono text-[10px] ${isConn ? 'text-nexus-accent' : 'text-nexus-muted'} truncate">${NC.escapeHtml(metaLine)}</div>
                    <div class="font-mono text-[10px] text-slate-400 tabular-nums">${NC.escapeHtml(syncLine)}</div>
                  </div>
                </div>

                <div class="pt-3 border-t border-nexus-border/60 flex flex-wrap items-center justify-between gap-2">
                  <button type="button" data-int-detail="${NC.escapeHtml(c.id)}" class="h-8 px-3 rounded-lg bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-[11px] transition">Details</button>
                  <div class="flex items-center gap-1.5">
                    ${isConn
                      ? `<button type="button" data-int-config="${NC.escapeHtml(c.id)}" class="h-8 px-3 rounded-lg bg-nexus-panel hover:bg-[#1d293a] border border-nexus-border text-nexus-accent font-semibold text-[11px] transition">Configure</button>
                         <button type="button" data-int-disconnect="${NC.escapeHtml(c.id)}" class="h-8 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-nexus-danger font-semibold text-[11px] transition">Disconnect</button>`
                      : `<button type="button" data-int-config="${NC.escapeHtml(c.id)}" class="h-8 px-3.5 rounded-lg bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-[11px] transition">Connect</button>`}
                  </div>
                </div>
              </article>`;
          }).join('')
        : '<div class="md:col-span-2 xl:col-span-3 p-8 rounded-2xl bg-nexus-panel border border-nexus-border text-center text-xs text-nexus-muted">No integrations match your current search or filters.</div>';
    }

    setTxt('intResultCount', `Showing ${filtered.length} of ${total} integrations`);
    const resetF = document.getElementById('intResetFiltersBtn');
    if (resetF) resetF.disabled = !Boolean(q || statusF !== 'all' || activeCategory !== 'all');

    renderGlobalSettingsUI();
  }

  function wireEvents() {
    // Jump to Global Settings
    document.getElementById('intJumpSettingsBtn')?.addEventListener('click', () => {
      const target = document.getElementById('intGlobalSettingsSection');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Category Tabs
    document.getElementById('intCategoryTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-int-cat]');
      if (!btn) return;
      activeCategory = btn.dataset.intCat;
      renderAll();
    });

    // Search & Status Filter
    document.getElementById('intSearchInput')?.addEventListener('input', renderAll);
    document.getElementById('intStatusFilter')?.addEventListener('change', renderAll);
    document.getElementById('intResetFiltersBtn')?.addEventListener('click', () => {
      activeCategory = 'all';
      document.getElementById('intSearchInput').value = '';
      document.getElementById('intStatusFilter').value = 'all';
      renderAll();
      NC.showToast('Integration filters reset');
    });

    // Card Actions
    document.getElementById('intCardsGrid')?.addEventListener('click', (e) => {
      const detBtn = e.target.closest('button[data-int-detail]');
      if (detBtn) {
        openDetailModal(detBtn.dataset.intDetail);
        return;
      }
      const cfgBtn = e.target.closest('button[data-int-config]');
      if (cfgBtn) {
        openConfigModal(cfgBtn.dataset.intConfig);
        return;
      }
      const discBtn = e.target.closest('button[data-int-disconnect]');
      if (discBtn) {
        disconnectIntegration(discBtn.dataset.intDisconnect);
      }
    });

    // Detail Modal Buttons
    document.getElementById('intDetailConfigureBtn')?.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      NC.closeModal('intDetailModal');
      openConfigModal(id);
    });

    document.getElementById('intDetailDisconnectBtn')?.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      disconnectIntegration(id);
      closeIntModal('intDetailModal');
    });

    document.getElementById('intDetailTestBtn')?.addEventListener('click', (e) => {
      if (guardPaused()) return;
      const id = e.currentTarget.dataset.id;
      const cat = CATALOG.find((c) => c.id === id);
      if (!cat) return;
      const wsState = getWsState();
      const st = wsState.items[cat.id];
      if (st.status !== 'Connected') return;

      st.lastSyncedAt = new Date().toISOString();
      st.eventsDelivered = (st.eventsDelivered || 0) + 1;
      st.lastTestStatus = `Simulated handshake OK (200) · ${NC.formatDate(st.lastSyncedAt, 'time')}`;
      saveStore();
      document.getElementById('intDetailLastSync').textContent = NC.formatDate(st.lastSyncedAt, 'datetime');
      document.getElementById('intDetailTestStatus').textContent = st.lastTestStatus;
      renderAll();
      NC.showToast(`${cat.name} simulated handshake succeeded`);
    });

    // Connect / Configure Form Submit
    document.getElementById('intConfigForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (guardPaused()) return;
      const id = document.getElementById('intCfgIdInput').value;
      const cat = CATALOG.find((c) => c.id === id);
      if (!cat) return;

      const target = document.getElementById('intCfgTargetInput').value.trim();
      const rawSecret = document.getElementById('intCfgSecretInput').value.trim();
      const syncInterval = document.getElementById('intCfgSyncInput').value;
      const environment = document.getElementById('intCfgEnvInput').value;
      const triggers = Array.from(document.querySelectorAll('#intCfgTriggersList input[name="intCfgTrigger"]:checked')).map((c) => c.value);

      if (!target) {
        NC.showToast(`Please enter ${cat.targetLabel}`, 'error');
        document.getElementById('intCfgTargetInput')?.focus();
        return;
      }
      if ((cat.id === 'INT-WEBHOOK' || cat.id === 'INT-TEAMS') && !/^https:\/\/.+/i.test(target)) {
        NC.showToast('Webhook URL must start with https://', 'error');
        document.getElementById('intCfgTargetInput')?.focus();
        return;
      }
      if (!triggers.length) {
        NC.showToast('Select at least one event trigger', 'error');
        return;
      }

      const wsState = getWsState();
      const st = wsState.items[cat.id];
      const wasConnected = st.status === 'Connected';

      const before = wasConnected
        ? {
            status: st.status,
            target: st.target,
            environment: st.environment,
            syncInterval: st.syncInterval,
            triggers: st.triggers.join(', '),
            credentialPreview: st.credentialPreview
          }
        : { status: 'Disconnected' };

      const nowIso = new Date().toISOString();
      st.status = 'Connected';
      st.target = target;
      st.syncInterval = SYNC_INTERVALS.includes(syncInterval) ? syncInterval : 'Real-time';
      st.environment = ENVIRONMENTS.includes(environment) ? environment : 'Production';
      st.triggers = triggers;
      if (rawSecret) {
        st.credentialPreview = maskSecret(rawSecret);
      } else if (!st.credentialPreview) {
        st.credentialPreview = makeDemoSecret(cat.id);
      }
      if (!wasConnected) st.connectedAt = nowIso;
      st.lastSyncedAt = nowIso;
      st.lastTestStatus = `Simulated handshake OK (200) · ${NC.formatDate(nowIso, 'time')}`;
      saveStore();

      NC.recordAuditEvent({
        actionType: wasConnected ? 'Update' : 'Create',
        resource: 'Integration',
        resourceId: cat.id,
        summary: wasConnected
          ? `Updated ${cat.name} connector configuration (${st.environment} · ${st.syncInterval})`
          : `Connected ${cat.name} integration (${st.target})`,
        before,
        after: {
          status: st.status,
          target: st.target,
          environment: st.environment,
          syncInterval: st.syncInterval,
          triggers: st.triggers.join(', '),
          credentialPreview: st.credentialPreview
        }
      });

      closeIntModal('intConfigModal');
      renderAll();
      NC.showToast(wasConnected ? `${cat.name} configuration saved` : `${cat.name} connected (simulated)`);
    });

    // Global Integration Settings Submit
    document.getElementById('intGlobalSettingsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (guardPaused()) return;
      const wsState = getWsState();
      const prev = { ...wsState.settings };
      const next = {
        outboundEnabled: Boolean(document.getElementById('intOutboundToggle')?.checked),
        autoRetry: Boolean(document.getElementById('intAutoRetryToggle')?.checked),
        signPayloads: Boolean(document.getElementById('intSignPayloadsToggle')?.checked),
        defaultSync: document.getElementById('intDefaultSyncSelect')?.value || 'Real-time',
        retryPolicy: document.getElementById('intRetryPolicySelect')?.value || '3 retries · Exponential'
      };

      const changed = Object.keys(next).some((k) => prev[k] !== next[k]);
      wsState.settings = next;
      saveStore();

      if (changed) {
        NC.recordAuditEvent({
          actionType: 'Update',
          resource: 'Integration',
          resourceId: 'integration_global_settings',
          summary: 'Updated workspace Integration delivery & security settings',
          before: prev,
          after: next
        });
      }
      renderAll();
      NC.showToast('Integration settings saved');
    });

    // 2-Step Safe Reset Integrations
    const resetBtn = document.getElementById('intResetDataBtn');
    function disarmReset() {
      resetArmed = false;
      clearTimeout(resetTimer);
      if (resetBtn) {
        resetBtn.textContent = '↺ Reset Integrations';
        resetBtn.className = 'px-2 py-0.5 rounded-full bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border hover:border-nexus-accent/50 text-[10px] font-semibold text-nexus-muted hover:text-nexus-accent transition';
      }
    }
    resetBtn?.addEventListener('click', () => {
      if (guardPaused()) return;
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = '⚠ Confirm Reset?';
        resetBtn.className = 'px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-[10px] font-bold text-nexus-danger transition';
        NC.showToast('Tap "Confirm Reset?" within 4s to restore default integrations');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(disarmReset, 4000);
        return;
      }
      disarmReset();
      const wsId = getWorkspaceId();
      const prevConn = CATALOG.filter((c) => getWsState().items[c.id]?.status === 'Connected').length;
      storeByWorkspace[wsId] = createDefaultWorkspaceState();
      saveStore();
      const nextConn = CATALOG.filter((c) => storeByWorkspace[wsId].items[c.id]?.status === 'Connected').length;

      NC.recordAuditEvent({
        actionType: 'Reset',
        resource: 'Integration',
        resourceId: 'all_integrations',
        summary: 'Restored workspace integrations and delivery settings to defaults',
        before: { connectedCount: prevConn },
        after: { connectedCount: nextConn }
      });

      renderAll();
      NC.showToast('Integrations restored to defaults');
    });

    NC.on('datesChanged', renderAll);
    NC.on('workspaceChanged', renderAll);
  }

  function bootIntegrations() {
    NC = window.NexusCore || null;
    if (!NC) {
      console.warn('[Integrations] window.NexusCore not ready — verify script.js loads before integrations.js');
      return;
    }
    loadStore();
    if (buildShellHTML()) {
      wireEvents();
      renderAll();
    }
  }

  if (window.NexusCore) {
    bootIntegrations();
  } else {
    document.addEventListener('DOMContentLoaded', bootIntegrations, { once: true });
  }
})();

