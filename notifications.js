

(function () {
  'use strict';

  let NC = window.NexusCore || null;

  const STORAGE_KEY = 'nexusCoreNotifications_v1';
  const MAX_ITEMS = 150;
  const CATEGORIES = ['System', 'Incident', 'API', 'AI Model'];
  const SEVERITIES = ['Critical', 'Warning', 'Info', 'Success'];
  const VALID_PAGES = ['overview', 'analytics', 'data', 'infrastructure', 'ai', 'logs', 'team', 'audit', 'notifications', 'settings'];

  let items = [];
  let seqCounter = 1009;
  let activeCategory = 'all';
  let currentPage = 1;
  let pageSize = 10;
  let filteredItems = [];
  let resetArmed = false;
  let resetTimer = null;
  let lastOpenedNotifId = null;

  let prefs = {
    categories: { System: true, Incident: true, API: true, 'AI Model': true },
    apiErrorAlerts: true
  };

  function makeDefaultItems() {
    const now = Date.now();
    const ws = NC.getActiveWorkspace();
    const wsObj = { id: ws?.id || 'ws_northstar_9f42a', name: ws?.name || 'Northstar Labs' };
    return [
      {
        id: 'NTF-1008',
        category: 'Incident',
        severity: 'Critical',
        title: 'INC-1004 active: Elevated latency on Analytics Engine APAC',
        message: 'Read replica saturation in Singapore pushed p95 latency to 184 ms with 11/12 active nodes. Investigation is currently in progress.',
        workspace: wsObj,
        source: 'Infrastructure · SVC-ANL-03',
        targetPage: 'infrastructure',
        targetScroll: 'infraIncidentModule',
        read: false,
        timestamp: new Date(now - 8 * 60000).toISOString()
      },
      {
        id: 'NTF-1007',
        category: 'API',
        severity: 'Warning',
        title: 'API rate limit threshold reached (HTTP 429)',
        message: 'Client python-client exceeded workspace burst quota on /v1/analytics/query. Retry-After header (30s) was enforced.',
        workspace: wsObj,
        source: 'API Gateway · REQ-1048',
        targetPage: 'logs',
        targetScroll: null,
        read: false,
        timestamp: new Date(now - 19 * 60000).toISOString()
      },
      {
        id: 'NTF-1006',
        category: 'AI Model',
        severity: 'Warning',
        title: 'Nexus Vision Engine utilization crossed 80%',
        message: 'Production vision inference pool reached 81% compute load (214 ms avg response time). Consider shifting strategy to High Throughput.',
        workspace: wsObj,
        source: 'AI Intelligence · NXC-MOD-002',
        targetPage: 'ai',
        targetScroll: null,
        read: false,
        timestamp: new Date(now - 34 * 60000).toISOString()
      },
      {
        id: 'NTF-1005',
        category: 'System',
        severity: 'Info',
        title: 'New device sign-in verified (Mobile Chrome · Android)',
        message: 'Active session SES-01 authenticated with 2FA enabled. Security confirmation logged for account recovery contact.',
        workspace: wsObj,
        source: 'Security · SES-01',
        targetPage: 'settings',
        targetScroll: 'cfgSecuritySection',
        read: false,
        timestamp: new Date(now - 52 * 60000).toISOString()
      },
      {
        id: 'NTF-1004',
        category: 'API',
        severity: 'Critical',
        title: 'Upstream 503 Service Unavailable detected on /v1/vectors/search',
        message: 'Transient failover on secondary vector node returned HTTP 503. Automated retries succeeded on subsequent probes.',
        workspace: wsObj,
        source: 'API Gateway · REQ-1052',
        targetPage: 'logs',
        targetScroll: null,
        read: true,
        timestamp: new Date(now - 2 * 3600000).toISOString()
      },
      {
        id: 'NTF-1003',
        category: 'AI Model',
        severity: 'Success',
        title: 'GPT Intelligence staging evaluation passed (99.7% success)',
        message: 'Low-latency inference benchmark recorded 128 ms median latency across 112,680 requests with 0.3% error ratio.',
        workspace: wsObj,
        source: 'AI Intelligence · NXC-MOD-004',
        targetPage: 'ai',
        targetScroll: null,
        read: true,
        timestamp: new Date(now - 4 * 3600000).toISOString()
      },
      {
        id: 'NTF-1002',
        category: 'Incident',
        severity: 'Success',
        title: 'INC-1001 resolved: TLS certificate rotation verified',
        message: 'Zero-downtime TLS rotation completed across all 36 global edge proxy nodes without customer traffic impact.',
        workspace: wsObj,
        source: 'Infrastructure · SVC-EDG-06',
        targetPage: 'infrastructure',
        targetScroll: 'infraIncidentModule',
        read: true,
        timestamp: new Date(now - 9 * 3600000).toISOString()
      },
      {
        id: 'NTF-1001',
        category: 'System',
        severity: 'Info',
        title: 'Scheduled EU-West control-plane maintenance notice',
        message: 'Zero-downtime telemetry patch window scheduled for Sunday 02:00 UTC (estimated duration 15 minutes).',
        workspace: wsObj,
        source: 'Platform Operations',
        targetPage: 'settings',
        targetScroll: 'cfgAccountSection',
        read: true,
        timestamp: new Date(now - 18 * 3600000).toISOString()
      }
    ];
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        seq: seqCounter,
        prefs,
        items
      }));
      return true;
    } catch (err) {
      return false;
    }
  }

  function restoreDefaults() {
    items = makeDefaultItems();
    seqCounter = 1009;
    prefs = {
      categories: { System: true, Incident: true, API: true, 'AI Model': true },
      apiErrorAlerts: true
    };
    saveState();
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        restoreDefaults();
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
        restoreDefaults();
        return;
      }
      const seenIds = new Set();
      const valid = [];
      for (const n of parsed.items) {
        if (!n || typeof n !== 'object') continue;
        const id = String(n.id || '').trim();
        const title = String(n.title || '').trim();
        const dt = new Date(n.timestamp);
        if (!id || !title || Number.isNaN(dt.getTime()) || seenIds.has(id)) continue;
        seenIds.add(id);
        valid.push({
          id,
          category: CATEGORIES.includes(n.category) ? n.category : 'System',
          severity: SEVERITIES.includes(n.severity) ? n.severity : 'Info',
          title,
          message: String(n.message || ''),
          workspace: {
            id: String(n.workspace?.id || 'ws_northstar_9f42a'),
            name: String(n.workspace?.name || 'Northstar Labs')
          },
          source: String(n.source || 'NEXUS CORE'),
          targetPage: VALID_PAGES.includes(n.targetPage) ? n.targetPage : 'overview',
          targetScroll: typeof n.targetScroll === 'string' && n.targetScroll.trim() ? n.targetScroll.trim() : null,
          read: Boolean(n.read),
          timestamp: dt.toISOString()
        });
        if (valid.length >= MAX_ITEMS) break;
      }

      if (parsed.items.length > 0 && valid.length === 0) {
        restoreDefaults();
        return;
      }
      items = valid;
      if (parsed.prefs && typeof parsed.prefs === 'object') {
        prefs = {
          categories: {
            System: parsed.prefs.categories?.System !== false,
            Incident: parsed.prefs.categories?.Incident !== false,
            API: parsed.prefs.categories?.API !== false,
            'AI Model': parsed.prefs.categories?.['AI Model'] !== false
          },
          apiErrorAlerts: parsed.prefs.apiErrorAlerts !== false
        };
      }
      const maxNum = items.reduce((mx, n) => {
        const m = String(n.id).match(/^NTF-(\d+)$/);
        return m ? Math.max(mx, Number(m[1])) : mx;
      }, 1000);
      seqCounter = Math.max(Number(parsed.seq) || 1009, maxNum + 1);
      if (valid.length !== parsed.items.length) saveState();
    } catch (err) {
      restoreDefaults();
    }
  }

  function nextId() {
    const existing = new Set(items.map((n) => n.id));
    let seq = Math.max(Number(seqCounter) || 1001, 1001);
    let id = `NTF-${seq}`;
    while (existing.has(id)) {
      seq += 1;
      id = `NTF-${seq}`;
    }
    seqCounter = seq + 1;
    return id;
  }

  function pushNotification({
    category = 'System',
    severity = 'Info',
    title,
    message = '',
    source = 'NEXUS CORE',
    targetPage = 'overview',
    targetScroll = null,
    workspace = null,
    isApiError = false
  }) {
    const safeCat = CATEGORIES.includes(category) ? category : 'System';
    if (!prefs.categories[safeCat]) return null;
    if (isApiError && !prefs.apiErrorAlerts) return null;

    const ws = workspace || NC.getActiveWorkspace();
    const entry = {
      id: nextId(),
      category: safeCat,
      severity: SEVERITIES.includes(severity) ? severity : 'Info',
      title: String(title || 'Platform notification'),
      message: String(message || ''),
      workspace: { id: ws?.id || 'ws_northstar_9f42a', name: ws?.name || 'Northstar Labs' },
      source: String(source),
      targetPage: VALID_PAGES.includes(targetPage) ? targetPage : 'overview',
      targetScroll: typeof targetScroll === 'string' && targetScroll.trim() ? targetScroll.trim() : null,
      read: false,
      timestamp: new Date().toISOString()
    };
    items.unshift(entry);
    if (items.length > MAX_ITEMS) items.length = MAX_ITEMS;
    saveState();
    renderAll();
    return entry;
  }

  function categoryBadge(cat) {
    const styles = {
      System: 'bg-blue-500/15 border-blue-500/35 text-nexus-blue',
      Incident: 'bg-amber-500/15 border-amber-500/35 text-nexus-amber',
      API: 'bg-purple-500/15 border-purple-500/35 text-nexus-purple',
      'AI Model': 'bg-emerald-500/15 border-emerald-500/35 text-nexus-accent'
    };
    return `<span class="px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${styles[cat] || styles.System}">${NC.escapeHtml(cat)}</span>`;
  }

  function severityBadge(sev) {
    const styles = {
      Critical: 'bg-rose-500/15 border-rose-500/35 text-nexus-danger',
      Warning: 'bg-amber-500/15 border-amber-500/35 text-nexus-amber',
      Success: 'bg-emerald-500/15 border-emerald-500/35 text-nexus-accent',
      Info: 'bg-nexus-raised border-nexus-border text-nexus-muted'
    };
    return `<span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${styles[sev] || styles.Info}">${NC.escapeHtml(sev)}</span>`;
  }

  function guardPaused() {
    if (NC.isAccountPaused()) {
      NC.showToast('Account is paused — reactivate your account to make changes', 'error');
      return true;
    }
    return false;
  }

  function buildShellHTML() {
    const section = document.getElementById('page-notifications');
    if (!section) return false;

    section.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="text-[10px] font-bold tracking-[2px] text-nexus-accent uppercase">ALERTS &amp; INBOX</div>
            <span class="px-2 py-0.5 rounded-full bg-nexus-raised border border-nexus-border text-[10px] font-semibold text-nexus-muted">Live Synced · LocalStorage</span>
            <button id="notifResetDataBtn" type="button" class="px-2 py-0.5 rounded-full bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border hover:border-nexus-accent/50 text-[10px] font-semibold text-nexus-muted hover:text-nexus-accent transition">↺ Reset Inbox</button>
          </div>
          <h1 class="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-nexus-text mt-1.5">Notifications Center</h1>
          <p class="text-nexus-muted text-sm mt-1.5 max-w-2xl">
            Monitor System, Incident, API, and AI Model alerts, manage read states, and control delivery preferences.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button id="notifSimulateBtn" type="button" class="h-10 px-3.5 rounded-xl bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-xs transition">+ Simulate Alert</button>
          <button id="notifMarkAllReadBtn" type="button" class="h-10 px-4 rounded-xl bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-xs transition disabled:opacity-40 disabled:cursor-not-allowed">✓ Mark All Read</button>
        </div>
      </div>

      <!-- 4 Notification KPIs -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Total Notifications</div>
          <div id="notifTotalCount" class="font-display font-bold text-2xl sm:text-3xl text-nexus-text tabular-nums mt-2">0</div>
          <div class="text-[11px] text-nexus-muted mt-1.5">All recorded alerts</div>
        </article>
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Unread Alerts</div>
          <div id="notifUnreadCount" class="font-display font-bold text-2xl sm:text-3xl text-nexus-danger tabular-nums mt-2">0</div>
          <div class="text-[11px] text-nexus-muted mt-1.5">Awaiting review</div>
        </article>
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Critical &amp; Warnings</div>
          <div id="notifCriticalCount" class="font-display font-bold text-2xl sm:text-3xl text-nexus-amber tabular-nums mt-2">0</div>
          <div class="text-[11px] text-nexus-muted mt-1.5">High-priority items</div>
        </article>
        <article class="rounded-2xl bg-nexus-panel border border-nexus-border p-5">
          <div class="text-xs text-nexus-muted">Read / Reviewed</div>
          <div id="notifReadCount" class="font-display font-bold text-2xl sm:text-3xl text-nexus-accent tabular-nums mt-2">0</div>
          <div class="text-[11px] text-nexus-muted mt-1.5">Acknowledged items</div>
        </article>
      </div>

      <!-- Main Grid: Notification Inbox (8 cols) + Preferences (4 cols) -->
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <!-- Inbox Card -->
        <section class="xl:col-span-8 rounded-2xl bg-nexus-panel border border-nexus-border shadow-lg overflow-hidden">
          <!-- Category Tabs -->
          <div id="notifCategoryTabs" class="p-4 border-b border-nexus-border flex flex-wrap items-center gap-2" role="tablist" aria-label="Notification categories"></div>

          <!-- Search & Filter Bar -->
          <div class="p-4 border-b border-nexus-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input id="notifSearchInput" type="search" placeholder="Search title, source or message..." autocomplete="off" class="w-full h-9 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs placeholder:text-nexus-muted focus:outline-none focus:border-nexus-accent" />
            <select id="notifStateFilter" aria-label="Filter by read state" class="nexus-select w-full h-9 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
              <option value="all">All States</option>
              <option value="unread">Unread Only</option>
              <option value="read">Read Only</option>
            </select>
            <select id="notifSeverityFilter" aria-label="Filter by severity" class="nexus-select w-full h-9 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
              <option value="all">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="Warning">Warning</option>
              <option value="Info">Info</option>
              <option value="Success">Success</option>
            </select>
            <button id="notifResetFiltersBtn" type="button" disabled class="w-full h-9 px-3 rounded-xl bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition">Reset Filters</button>
          </div>

          <!-- Meta Bar -->
          <div class="px-4 py-2.5 border-b border-nexus-border flex flex-wrap items-center justify-between gap-2 text-xs text-nexus-muted">
            <span id="notifResultCount" class="font-semibold text-nexus-text">0 notifications</span>
            <span>Tap any item to open details</span>
          </div>

          <!-- Notification List -->
          <div id="notifListContainer" class="divide-y divide-nexus-border/60"></div>

          <!-- Pagination -->
          <div class="px-4 py-3.5 border-t border-nexus-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-nexus-muted">
            <span id="notifPaginationInfo">Showing 0–0 of 0</span>
            <div class="flex flex-wrap items-center gap-2">
              <select id="notifPageSizeSelect" aria-label="Items per page" class="nexus-select h-8 px-2.5 rounded-lg bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent">
                <option value="5">5 / page</option>
                <option value="10" selected>10 / page</option>
                <option value="20">20 / page</option>
              </select>
              <button id="notifPrevBtn" type="button" class="h-8 px-3 rounded-lg bg-nexus-raised border border-nexus-border text-nexus-text font-semibold hover:border-nexus-accent/50 disabled:opacity-40 disabled:cursor-not-allowed transition">Prev</button>
              <span id="notifPageInfo" class="tabular-nums px-1">Page 1 of 1</span>
              <button id="notifNextBtn" type="button" class="h-8 px-3 rounded-lg bg-nexus-raised border border-nexus-border text-nexus-text font-semibold hover:border-nexus-accent/50 disabled:opacity-40 disabled:cursor-not-allowed transition">Next</button>
            </div>
          </div>
        </section>

        <!-- Notification Preferences Card -->
        <aside class="xl:col-span-4 rounded-2xl bg-nexus-panel border border-nexus-border p-5 shadow-lg h-fit">
          <div class="pb-4 mb-4 border-b border-nexus-border">
            <span class="text-[10px] font-bold tracking-[2px] text-nexus-accent uppercase">PREFERENCES</span>
            <h2 class="font-display font-bold text-base text-nexus-text mt-1">Notification Preferences</h2>
            <p class="text-xs text-nexus-muted mt-0.5">Choose inbox categories and simulated alert routing. Synced live with Settings.</p>
          </div>

          <form id="notifPrefsForm" class="space-y-4">
            <div class="space-y-2.5 text-xs">
              <div class="text-[10px] font-bold tracking-wider uppercase text-nexus-muted">INBOX CATEGORIES</div>
              <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-nexus-raised border border-nexus-border cursor-pointer">
                <span class="min-w-0"><strong class="block text-nexus-text">System Notifications</strong><span class="text-[11px] text-nexus-muted">Security, workspace &amp; maintenance</span></span>
                <input id="prefCatSystem" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-nexus-raised border border-nexus-border cursor-pointer">
                <span class="min-w-0"><strong class="block text-nexus-text">Incident Notifications</strong><span class="text-[11px] text-nexus-muted">Outages, SLA &amp; workflow updates</span></span>
                <input id="prefCatIncident" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-nexus-raised border border-nexus-border cursor-pointer">
                <span class="min-w-0"><strong class="block text-nexus-text">API Notifications</strong><span class="text-[11px] text-nexus-muted">API keys &amp; gateway activity</span></span>
                <input id="prefCatApi" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-nexus-raised border border-nexus-border cursor-pointer">
                <span class="min-w-0"><strong class="block text-nexus-text">AI Model Notifications</strong><span class="text-[11px] text-nexus-muted">Model health, providers &amp; deployments</span></span>
                <input id="prefCatAi" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-nexus-raised border border-nexus-border cursor-pointer">
                <span class="min-w-0"><strong class="block text-nexus-text">API Error Alerts (4xx / 5xx)</strong><span class="text-[11px] text-nexus-muted">Rate limits, timeouts &amp; server errors</span></span>
                <input id="prefApiErrorAlerts" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
            </div>

            <div class="pt-3 border-t border-nexus-border/70 space-y-2 text-xs">
              <div class="text-[10px] font-bold tracking-wider uppercase text-nexus-muted">SETTINGS ALERTS &amp; SIMULATED ROUTING</div>
              <label class="flex items-center justify-between gap-3 cursor-pointer py-1">
                <span class="text-nexus-text">Incident Alerts (Workspace)</span>
                <input id="prefSyncIncident" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 cursor-pointer py-1">
                <span class="text-nexus-text">Model Health Warnings</span>
                <input id="prefSyncModelWarn" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 cursor-pointer py-1">
                <span class="text-nexus-text">New Device Login Alerts</span>
                <input id="prefSyncLogin" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 cursor-pointer py-1">
                <span class="text-nexus-text">Maintenance Notices</span>
                <input id="prefSyncMaint" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <label class="flex items-center justify-between gap-3 cursor-pointer py-1">
                <span class="text-nexus-text">Weekly Intelligence Digest</span>
                <input id="prefSyncDigest" type="checkbox" class="accent-[#53e5c2] w-4 h-4 shrink-0" />
              </label>
              <p id="notifPrefEmailNote" class="text-[10px] font-mono text-nexus-muted pt-1 leading-relaxed break-words"></p>
            </div>

            <button type="submit" class="w-full h-10 rounded-xl bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-xs transition">Save Preferences</button>
          </form>
        </aside>
      </div>
    `;

    // Inject accessible Notification Detail Modal once
    if (!document.getElementById('notifDetailModal')) {
      const modal = document.createElement('div');
      modal.id = 'notifDetailModal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'notifModalTitle');
      modal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-black/70 backdrop-blur-sm p-4';
      modal.innerHTML = `
        <div tabindex="0" class="w-full max-w-lg rounded-2xl bg-nexus-panel border border-nexus-border p-6 shadow-2xl max-h-[86vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-3 pb-4 border-b border-nexus-border">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span id="notifModalId" class="font-mono text-xs font-bold text-nexus-accent">NTF-1001</span>
                <span id="notifModalCategory"></span>
                <span id="notifModalSeverity"></span>
                <span id="notifModalReadState"></span>
              </div>
              <h3 id="notifModalTitle" class="font-display font-bold text-base text-nexus-text mt-2">Notification Details</h3>
            </div>
            <button type="button" data-close-modal="notifDetailModal" aria-label="Close modal" class="w-8 h-8 rounded-lg bg-nexus-raised border border-nexus-border text-nexus-text hover:text-nexus-accent shrink-0">&times;</button>
          </div>
          <div class="py-4 space-y-4 text-xs">
            <p id="notifModalMessage" class="text-xs text-nexus-text leading-relaxed p-3.5 rounded-xl bg-nexus-raised border border-nexus-border"></p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Source</span>
                <strong id="notifModalSource" class="block text-nexus-text mt-1">—</strong>
              </div>
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
                <span class="block text-[10px] text-nexus-muted uppercase">Workspace</span>
                <strong id="notifModalWorkspace" class="block text-nexus-text mt-1">—</strong>
              </div>
              <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border sm:col-span-2">
                <span class="block text-[10px] text-nexus-muted uppercase">Received At</span>
                <strong id="notifModalTime" class="block font-mono text-[11px] text-nexus-text tabular-nums mt-1">—</strong>
              </div>
            </div>
          </div>
          <div class="pt-4 border-t border-nexus-border flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <button id="notifModalToggleReadBtn" type="button" class="h-9 px-3.5 rounded-xl bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-xs transition">Mark as Unread</button>
              <button id="notifModalDeleteBtn" type="button" class="h-9 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-nexus-danger font-semibold text-xs transition">Delete</button>
            </div>
            <button id="notifModalOpenSourceBtn" type="button" class="h-9 px-4 rounded-xl bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-xs transition">Open Module →</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelectorAll('[data-close-modal]').forEach((b) => {
        b.addEventListener('click', () => closeNotifModal());
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeNotifModal();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeNotifModal();
      });
    }

    return true;
  }

  function closeNotifModal() {
    const restoreId = lastOpenedNotifId;
    NC.closeModal('notifDetailModal');
    if (restoreId) {
      const exactBtn = Array.from(document.querySelectorAll('#notifListContainer [data-notif-open]'))
        .find((el) => el.dataset.notifOpen === restoreId);
      const fallback = exactBtn
        || document.querySelector('#notifListContainer [data-notif-open]')
        || document.getElementById('notifSearchInput')
        || document.getElementById('topbarNotifBtn');
      fallback?.focus();
    }
  }

  function openNotifModal(id) {
    const n = items.find((item) => item.id === id);
    if (!n) return;
    lastOpenedNotifId = n.id;

    // Auto-mark as read on open (if account not paused)
    if (!n.read && !NC.isAccountPaused()) {
      n.read = true;
      saveState();
      renderAll();
    }

    document.getElementById('notifModalId').textContent = n.id;
    document.getElementById('notifModalCategory').innerHTML = categoryBadge(n.category);
    document.getElementById('notifModalSeverity').innerHTML = severityBadge(n.severity);
    document.getElementById('notifModalReadState').innerHTML = n.read
      ? '<span class="px-2 py-0.5 rounded-full bg-nexus-raised border border-nexus-border text-[10px] font-semibold text-nexus-muted">Read</span>'
      : '<span class="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-[10px] font-bold text-nexus-danger">Unread</span>';
    document.getElementById('notifModalTitle').textContent = n.title;
    document.getElementById('notifModalMessage').textContent = n.message || 'No additional details provided.';
    document.getElementById('notifModalSource').textContent = n.source;
    document.getElementById('notifModalWorkspace').textContent = n.workspace.name;
    document.getElementById('notifModalTime').textContent = `${NC.formatDate(n.timestamp, 'datetime')} (${n.timestamp})`;

    const toggleBtn = document.getElementById('notifModalToggleReadBtn');
    toggleBtn.textContent = n.read ? 'Mark as Unread' : 'Mark as Read';
    toggleBtn.dataset.id = n.id;
    document.getElementById('notifModalDeleteBtn').dataset.id = n.id;
    const openBtn = document.getElementById('notifModalOpenSourceBtn');
    openBtn.dataset.page = VALID_PAGES.includes(n.targetPage) ? n.targetPage : 'overview';
    openBtn.dataset.scroll = n.targetScroll || '';

    NC.openModal('notifDetailModal');
  }

  function renderPreferencesUI() {
    const synced = NC.getNotifPrefs();
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };
    setChk('prefCatSystem', prefs.categories.System);
    setChk('prefCatIncident', prefs.categories.Incident);
    setChk('prefCatApi', prefs.categories.API);
    setChk('prefCatAi', prefs.categories['AI Model']);
    setChk('prefApiErrorAlerts', prefs.apiErrorAlerts);
    setChk('prefSyncIncident', synced.incidentAlerts);
    setChk('prefSyncModelWarn', synced.modelWarnings);
    setChk('prefSyncLogin', synced.loginAlerts);
    setChk('prefSyncMaint', synced.maintNotices);
    setChk('prefSyncDigest', synced.weeklyDigest);
    const note = document.getElementById('notifPrefEmailNote');
    if (note) {
      note.textContent = `Simulated target: ${synced.recoveryEmail} · Local preview only (no real email sent until Phase 6).`;
    }
  }

  function renderAll() {
    const unreadTotal = items.filter((n) => !n.read).length;
    const critTotal = items.filter((n) => n.severity === 'Critical' || n.severity === 'Warning').length;

    // Topbar Bell Badge
    const topBadge = document.getElementById('topbarNotifBadge');
    if (topBadge) {
      topBadge.textContent = unreadTotal > 99 ? '99+' : String(unreadTotal);
      topBadge.classList.toggle('hidden', unreadTotal === 0);
    }

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('notifTotalCount', items.length);
    setTxt('notifUnreadCount', unreadTotal);
    setTxt('notifCriticalCount', critTotal);
    setTxt('notifReadCount', items.length - unreadTotal);

    const markAllBtn = document.getElementById('notifMarkAllReadBtn');
    if (markAllBtn) markAllBtn.disabled = unreadTotal === 0;

    // Category Tabs with Unread Counts
    const tabsEl = document.getElementById('notifCategoryTabs');
    if (tabsEl) {
      const tabs = ['all', ...CATEGORIES];
      tabsEl.innerHTML = tabs.map((cat) => {
        const isAct = activeCategory === cat;
        const count = items.filter((n) => !n.read && (cat === 'all' || n.category === cat)).length;
        const label = cat === 'all' ? 'All' : cat;
        const cls = isAct
          ? 'border-nexus-accent/50 bg-nexus-accent/15 text-nexus-accent'
          : 'border-nexus-border bg-nexus-raised text-nexus-muted hover:text-nexus-text';
        return `
          <button type="button" role="tab" aria-selected="${isAct}" data-notif-cat="${NC.escapeHtml(cat)}" class="h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition ${cls}">
            <span>${NC.escapeHtml(label)}</span>
            ${count > 0 ? `<span class="px-1.5 py-0.2 rounded-full bg-nexus-danger/20 text-nexus-danger text-[10px] font-bold tabular-nums">${count}</span>` : ''}
          </button>`;
      }).join('');
    }

    // Filter List
    const q = (document.getElementById('notifSearchInput')?.value || '').trim().toLowerCase();
    const stateF = document.getElementById('notifStateFilter')?.value || 'all';
    const sevF = document.getElementById('notifSeverityFilter')?.value || 'all';

    filteredItems = items.filter((n) => {
      const matchCat = activeCategory === 'all' || n.category === activeCategory;
      const matchState = stateF === 'all' || (stateF === 'unread' ? !n.read : n.read);
      const matchSev = sevF === 'all' || n.severity === sevF;
      const blob = `${n.id} ${n.title} ${n.message} ${n.source} ${n.category} ${n.workspace.name}`.toLowerCase();
      return matchCat && matchState && matchSev && (!q || blob.includes(q));
    });

    const total = filteredItems.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    currentPage = Math.max(1, Math.min(currentPage, totalPages));
    const start = (currentPage - 1) * pageSize;
    const end = Math.min(start + pageSize, total);
    const slice = filteredItems.slice(start, end);

    const listEl = document.getElementById('notifListContainer');
    if (listEl) {
      listEl.innerHTML = slice.length
        ? slice.map((n) => `
            <article class="p-4 transition ${n.read ? 'hover:bg-white/[0.02]' : 'bg-nexus-accent/[0.04] hover:bg-nexus-accent/[0.07]'}">
              <div class="flex items-start justify-between gap-3">
                <button type="button" data-notif-open="${NC.escapeHtml(n.id)}" class="flex-1 min-w-0 text-left group">
                  <div class="flex flex-wrap items-center gap-2">
                    ${n.read ? '<span class="w-2 h-2 rounded-full bg-slate-600 shrink-0" title="Read"></span>' : '<span class="w-2 h-2 rounded-full bg-nexus-accent shrink-0 shadow-[0_0_8px_rgba(83,229,194,0.6)]" title="Unread"></span>'}
                    ${categoryBadge(n.category)}
                    ${severityBadge(n.severity)}
                    <span class="font-mono text-[10px] text-nexus-muted tabular-nums">${NC.escapeHtml(NC.formatDate(n.timestamp, 'datetime'))}</span>
                  </div>
                  <h3 class="text-xs sm:text-sm font-semibold mt-2 leading-snug group-hover:text-nexus-accent transition ${n.read ? 'text-nexus-text/85' : 'text-nexus-text'}">${NC.escapeHtml(n.title)}</h3>
                  <p class="text-[11px] text-nexus-muted mt-1 line-clamp-2 leading-relaxed">${NC.escapeHtml(n.message)}</p>
                  <div class="text-[10px] font-mono text-slate-400 mt-2">${NC.escapeHtml(n.source)} · ${NC.escapeHtml(n.workspace.name)}</div>
                </button>
                <div class="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                  <button type="button" data-notif-toggle="${NC.escapeHtml(n.id)}" class="h-7 px-2.5 rounded-lg bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-[10px] font-semibold text-nexus-text transition">${n.read ? 'Unread' : 'Mark Read'}</button>
                  <button type="button" data-notif-delete="${NC.escapeHtml(n.id)}" aria-label="Delete notification" class="h-7 px-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-[10px] font-semibold text-nexus-danger transition">&times;</button>
                </div>
              </div>
            </article>`).join('')
        : '<div class="p-8 text-center text-xs text-nexus-muted">No notifications match your active filters.</div>';
    }

    setTxt('notifResultCount', `${total} ${total === 1 ? 'notification' : 'notifications'}`);
    setTxt('notifPaginationInfo', total === 0 ? 'Showing 0–0 of 0' : `Showing ${start + 1}–${end} of ${total}`);
    setTxt('notifPageInfo', `Page ${currentPage} of ${totalPages}`);
    const prevBtn = document.getElementById('notifPrevBtn');
    const nextBtn = document.getElementById('notifNextBtn');
    if (prevBtn) prevBtn.disabled = currentPage === 1;
    if (nextBtn) nextBtn.disabled = currentPage === totalPages;

    const resetF = document.getElementById('notifResetFiltersBtn');
    if (resetF) resetF.disabled = !Boolean(q || stateF !== 'all' || sevF !== 'all' || activeCategory !== 'all');

    renderPreferencesUI();
  }

  function wireEvents() {
    // Topbar Bell navigates directly to Notifications page
    document.getElementById('topbarNotifBtn')?.addEventListener('click', () => {
      NC.goToPage('notifications');
    });

    // Category Tabs
    document.getElementById('notifCategoryTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-notif-cat]');
      if (!btn) return;
      activeCategory = btn.dataset.notifCat;
      currentPage = 1;
      renderAll();
    });

    // Search & Filters
    ['notifSearchInput', 'notifStateFilter', 'notifSeverityFilter'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => {
        currentPage = 1;
        renderAll();
      });
    });

    document.getElementById('notifResetFiltersBtn')?.addEventListener('click', () => {
      activeCategory = 'all';
      document.getElementById('notifSearchInput').value = '';
      document.getElementById('notifStateFilter').value = 'all';
      document.getElementById('notifSeverityFilter').value = 'all';
      currentPage = 1;
      renderAll();
      NC.showToast('Notification filters reset');
    });

    // Pagination
    document.getElementById('notifPageSizeSelect')?.addEventListener('change', (e) => {
      pageSize = Number(e.target.value) || 10;
      currentPage = 1;
      renderAll();
    });
    document.getElementById('notifPrevBtn')?.addEventListener('click', () => {
      if (currentPage > 1) { currentPage--; renderAll(); }
    });
    document.getElementById('notifNextBtn')?.addEventListener('click', () => {
      const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
      if (currentPage < totalPages) { currentPage++; renderAll(); }
    });

    // List Actions (Open Details / Toggle Read / Delete)
    document.getElementById('notifListContainer')?.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-notif-open]');
      if (openBtn) {
        openNotifModal(openBtn.dataset.notifOpen);
        return;
      }
      const toggleBtn = e.target.closest('[data-notif-toggle]');
      if (toggleBtn) {
        if (guardPaused()) return;
        const n = items.find((i) => i.id === toggleBtn.dataset.notifToggle);
        if (!n) return;
        n.read = !n.read;
        saveState();
        renderAll();
        NC.showToast(n.read ? 'Marked as read' : 'Marked as unread');
        return;
      }
      const delBtn = e.target.closest('[data-notif-delete]');
      if (delBtn) {
        if (guardPaused()) return;
        const idx = items.findIndex((i) => i.id === delBtn.dataset.notifDelete);
        if (idx === -1) return;
        items.splice(idx, 1);
        saveState();
        renderAll();
        NC.showToast('Notification deleted');
      }
    });

    // Modal Buttons
    document.getElementById('notifModalToggleReadBtn')?.addEventListener('click', (e) => {
      if (guardPaused()) return;
      const n = items.find((i) => i.id === e.currentTarget.dataset.id);
      if (!n) return;
      n.read = !n.read;
      saveState();
      renderAll();
      closeNotifModal();
      NC.showToast(n.read ? 'Marked as read' : 'Marked as unread');
    });

    document.getElementById('notifModalDeleteBtn')?.addEventListener('click', (e) => {
      if (guardPaused()) return;
      const idx = items.findIndex((i) => i.id === e.currentTarget.dataset.id);
      if (idx === -1) return;
      items.splice(idx, 1);
      saveState();
      renderAll();
      closeNotifModal();
      NC.showToast('Notification deleted');
    });

    document.getElementById('notifModalOpenSourceBtn')?.addEventListener('click', (e) => {
      const page = e.currentTarget.dataset.page || 'overview';
      const scrollId = e.currentTarget.dataset.scroll || null;
      closeNotifModal();
      NC.goToPage(page, scrollId);
    });

    // Mark All Read
    document.getElementById('notifMarkAllReadBtn')?.addEventListener('click', () => {
      if (guardPaused()) return;
      let changed = 0;
      items.forEach((n) => { if (!n.read) { n.read = true; changed++; } });
      if (!changed) return;
      saveState();
      renderAll();
      NC.showToast(`Marked ${changed} notifications as read`);
    });

    // Simulate Live Alert (cycles across all 4 categories + real API error log metadata)
    let simIdx = 0;
    document.getElementById('notifSimulateBtn')?.addEventListener('click', () => {
      if (guardPaused()) return;
      const errLogs = NC.getApiErrorLogs ? NC.getApiErrorLogs() : [];
      const sampleErr = errLogs.length ? errLogs[simIdx % errLogs.length] : null;
      const simTemplates = [
        { category: 'Incident', severity: 'Critical', title: 'Simulated cluster latency spike on EU-West', message: 'Synthetic probe detected response latency crossing 195 ms on Inference Cluster EU-West.', source: 'Infrastructure · Probe', targetPage: 'infrastructure', targetScroll: 'infraServiceDetails' },
        {
          category: 'API',
          severity: sampleErr && sampleErr.status >= 500 ? 'Critical' : 'Warning',
          isApiError: true,
          title: sampleErr ? `API Error HTTP ${sampleErr.status} on ${sampleErr.endpoint}` : 'Simulated API 429 burst warning on /v1/inference/chat',
          message: sampleErr
            ? `Recorded ${sampleErr.method} ${sampleErr.endpoint} failed with HTTP ${sampleErr.status} (${sampleErr.latency} ms · Client: ${sampleErr.client}).`
            : 'Workspace client sdk-node-2.4 reached 92% of minute quota.',
          source: sampleErr ? `API Gateway · ${sampleErr.id}` : 'API Gateway',
          targetPage: 'logs',
          targetScroll: null
        },
        { category: 'AI Model', severity: 'Info', title: 'Simulated AI model health check: Claude Reasoning nominal', message: 'Model health score verified at 99.1% with 215 ms average latency.', source: 'AI Intelligence · NXC-MOD-003', targetPage: 'ai', targetScroll: null },
        { category: 'System', severity: 'Success', title: 'Simulated workspace backup snapshot completed', message: 'Configuration and audit trail snapshot verified in local browser storage.', source: 'System Operations', targetPage: 'audit', targetScroll: null }
      ];
      const tpl = simTemplates[simIdx % simTemplates.length];
      simIdx++;
      const created = pushNotification(tpl);
      if (created) {
        NC.showToast(`New ${tpl.category} notification received`);
      } else if (tpl.isApiError && prefs.categories.API && !prefs.apiErrorAlerts) {
        NC.showToast('API Error Alerts (4xx/5xx) are turned OFF in Preferences', 'error');
      } else {
        NC.showToast(`${tpl.category} category is muted in Preferences`, 'error');
      }
    });

    // 2-Step Safe Reset Inbox
    const resetBtn = document.getElementById('notifResetDataBtn');
    function disarmReset() {
      resetArmed = false;
      clearTimeout(resetTimer);
      if (resetBtn) {
        resetBtn.textContent = '↺ Reset Inbox';
        resetBtn.className = 'px-2 py-0.5 rounded-full bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border hover:border-nexus-accent/50 text-[10px] font-semibold text-nexus-muted hover:text-nexus-accent transition';
      }
    }
    resetBtn?.addEventListener('click', () => {
      if (guardPaused()) return;
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = '⚠ Confirm Reset?';
        resetBtn.className = 'px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-[10px] font-bold text-nexus-danger transition';
        NC.showToast('Tap "Confirm Reset?" within 4s to restore default notifications');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(disarmReset, 4000);
        return;
      }
      disarmReset();
      restoreDefaults();
      currentPage = 1;
      renderAll();
      NC.showToast('Notifications restored to defaults');
    });

    // Save Notification Preferences (2-Way Synced with Settings + Audit Trail)
    document.getElementById('notifPrefsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (guardPaused()) return;
      const prevSynced = NC.getNotifPrefs();
      const prevSnapshot = {
        ...prefs.categories,
        apiErrorAlerts: prefs.apiErrorAlerts,
        incidentAlerts: prevSynced.incidentAlerts,
        modelWarnings: prevSynced.modelWarnings,
        loginAlerts: prevSynced.loginAlerts,
        maintNotices: prevSynced.maintNotices,
        weeklyDigest: prevSynced.weeklyDigest
      };

      const nextCats = {
        System: Boolean(document.getElementById('prefCatSystem')?.checked),
        Incident: Boolean(document.getElementById('prefCatIncident')?.checked),
        API: Boolean(document.getElementById('prefCatApi')?.checked),
        'AI Model': Boolean(document.getElementById('prefCatAi')?.checked)
      };
      const nextApiErr = Boolean(document.getElementById('prefApiErrorAlerts')?.checked);
      const nextSync = {
        incidentAlerts: Boolean(document.getElementById('prefSyncIncident')?.checked),
        modelWarnings: Boolean(document.getElementById('prefSyncModelWarn')?.checked),
        loginAlerts: Boolean(document.getElementById('prefSyncLogin')?.checked),
        maintNotices: Boolean(document.getElementById('prefSyncMaint')?.checked),
        weeklyDigest: Boolean(document.getElementById('prefSyncDigest')?.checked)
      };

      prefs.categories = nextCats;
      prefs.apiErrorAlerts = nextApiErr;
      saveState();
      NC.updateNotifPrefs(nextSync);

      NC.recordAuditEvent({
        actionType: 'Update',
        resource: 'Notification Settings',
        resourceId: 'notification_center_prefs',
        summary: 'Updated Notification Center categories, API error alerts, and routing preferences',
        before: prevSnapshot,
        after: {
          ...nextCats,
          apiErrorAlerts: nextApiErr,
          ...nextSync
        }
      });
      renderAll();
      NC.showToast('Notification preferences saved');
    });

    // Live Event 1: Infrastructure Auto & Manual Status Transitions
    NC.on('infraStatusChanged', (ev) => {
      if (!ev || !NC.getNotifPrefs().incidentAlerts) return;
      const sev = ev.to === 'Down' ? 'Critical' : (ev.to === 'Degraded' ? 'Warning' : 'Success');
      pushNotification({
        category: 'Incident',
        severity: sev,
        title: `${ev.name}: ${ev.from} → ${ev.to}`,
        message: `${ev.reason || 'Status transition detected'} (${ev.region} · ${ev.latencyMs} ms · ${Number(ev.errorRatePct).toFixed(2)}% err).`,
        source: `Infrastructure · ${ev.id}`,
        targetPage: 'infrastructure',
        targetScroll: 'infraServiceDetails'
      });
    });

    // Live Event 2: AI Aggregate Health Drop Warning
    NC.on('aiHealthChanged', (ev) => {
      if (!ev || !NC.getNotifPrefs().modelWarnings) return;
      pushNotification({
        category: 'AI Model',
        severity: ev.nextHealth < 75 ? 'Critical' : 'Warning',
        title: `AI Model aggregate health dropped to ${ev.nextHealth}%`,
        message: `Aggregate health fell from ${ev.prevHealth}% to ${ev.nextHealth}% across ${ev.activeCount} active models.`,
        source: 'AI Intelligence · Health Monitor',
        targetPage: 'ai',
        targetScroll: null
      });
    });

    // Live Event 3: Audit Trail Actions across Workspaces, Incidents, AI, Security & API Keys
    NC.on('auditRecorded', (ev) => {
      if (!ev || ev.resource === 'Notification Settings' || ev.resource === 'Infrastructure') return;
      const map = {
        Incident: { category: 'Incident', severity: ev.actionType === 'Create' ? 'Critical' : 'Warning', page: 'infrastructure', scroll: 'infraIncidentModule' },
        'AI Model': { category: 'AI Model', severity: 'Info', page: 'ai', scroll: null },
        'AI Provider': { category: 'AI Model', severity: 'Warning', page: 'ai', scroll: null },
        'API Key': { category: 'API', severity: ev.actionType === 'Revoke' || ev.actionType === 'Delete' ? 'Warning' : 'Info', page: 'settings', scroll: 'cfgApiConfigSection' },
        Security: { category: 'System', severity: 'Warning', page: 'settings', scroll: 'cfgSecuritySection' },
        'Security Session': { category: 'System', severity: 'Warning', page: 'settings', scroll: 'cfgSecuritySection' },
        Workspace: { category: 'System', severity: 'Info', page: 'settings', scroll: 'wsManagementSection' },
        Member: { category: 'System', severity: 'Info', page: 'team', scroll: null },
        Invitation: { category: 'System', severity: 'Info', page: 'team', scroll: null },
        Permissions: { category: 'System', severity: 'Warning', page: 'team', scroll: 'rbacMatrixSection' }
      };
      const cfg = map[ev.resource];
      if (!cfg) return;
      pushNotification({
        category: cfg.category,
        severity: cfg.severity,
        title: `${ev.actionType} · ${ev.resource}: ${ev.summary}`,
        message: `Triggered by ${ev.actor?.name || 'User'} (${ev.actor?.role || 'Member'}) in ${ev.workspace?.name || 'Workspace'}. Ref: ${ev.id}.`,
        source: `${ev.resource} · ${ev.id}`,
        targetPage: cfg.page,
        targetScroll: cfg.scroll,
        workspace: ev.workspace
      });
    });

    NC.on('settingsPrefsChanged', renderPreferencesUI);
    NC.on('datesChanged', renderAll);
    NC.on('workspaceChanged', renderAll);
  }

  function bootNotifications() {
    NC = window.NexusCore || null;
    if (!NC) {
      console.warn('[Notifications] window.NexusCore not ready — verify script.js loads before notifications.js');
      return;
    }
    loadState();
    if (buildShellHTML()) {
      wireEvents();
      renderAll();
    }
  }

  if (window.NexusCore) {
    bootNotifications();
  } else {
    document.addEventListener('DOMContentLoaded', bootNotifications, { once: true });
  }
        
})();

