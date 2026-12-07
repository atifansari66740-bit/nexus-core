

    (function () {
      'use strict';

      // -------------------------------------------------------------------
      // HELPERS: Toast & Modal Controls
      // -------------------------------------------------------------------
      const toastEl = document.getElementById('toast');
      let toastTimer = null;
      function showToast(msg, type = 'success') {
        const isError = type === 'error';
        toastEl.textContent = msg;
        toastEl.setAttribute('role', isError ? 'alert' : 'status');
        toastEl.setAttribute('aria-live', isError ? 'assertive' : 'polite');
        toastEl.className = isError
          ? 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-[#2a1219] border border-rose-500/45 text-nexus-danger text-xs font-semibold shadow-2xl'
          : 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-[#142722] border border-nexus-accent/40 text-nexus-accent text-xs font-semibold shadow-2xl';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.add('hidden'), isError ? 3600 : 2600);
      }

      function openModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('hidden');
        el.classList.add('flex');
      }
      function closeModal(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.add('hidden');
        el.classList.remove('flex');
      }

      document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
      });
      ['helpModal', 'recordModal', 'apiLogModal', 'inviteModal'].forEach((id) => {
        const modal = document.getElementById(id);
        if (modal) {
          modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal(id);
          });
        }
      });

      document.getElementById('helpButton').addEventListener('click', () => openModal('helpModal'));

      // -------------------------------------------------------------------
      // 1. SIDEBAR & PAGE NAVIGATION
      // -------------------------------------------------------------------
      const sidebar = document.getElementById('sidebar');
      const sidebarOverlay = document.getElementById('sidebarOverlay');
      const menuToggle = document.getElementById('menuToggle');
      const breadcrumb = document.getElementById('breadcrumb');
      const navButtons = document.querySelectorAll('.nav-btn[data-page]');
      const pages = document.querySelectorAll('.page-view');

      function closeSidebar() {
        sidebar.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
        document.body.classList.remove('overflow-hidden');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
      function openSidebar() {
        sidebar.classList.remove('-translate-x-full');
        sidebarOverlay.classList.remove('hidden');
        document.body.classList.add('overflow-hidden');
        menuToggle.setAttribute('aria-expanded', 'true');
      }

      menuToggle.addEventListener('click', () => {
        if (sidebar.classList.contains('-translate-x-full')) openSidebar();
        else closeSidebar();
      });
      sidebarOverlay.addEventListener('click', closeSidebar);

      // Escape key closes sidebar & modals
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeSidebar();
          ['helpModal', 'recordModal', 'apiLogModal', 'inviteModal'].forEach(closeModal);
        }
      });

      // Left swipe to close mobile sidebar
      let touchStartX = 0, touchStartY = 0;
      document.addEventListener('touchstart', (e) => {
        if (sidebar.classList.contains('-translate-x-full')) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      document.addEventListener('touchend', (e) => {
        if (sidebar.classList.contains('-translate-x-full')) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (dx < -65 && Math.abs(dx) > Math.abs(dy) * 1.2) closeSidebar();
      }, { passive: true });

      function navigateTo(pageName, activeBtn) {
        const target = document.getElementById('page-' + pageName);
        if (!target) return;
        pages.forEach((p) => p.classList.toggle('active', p === target));
        navButtons.forEach((btn) => {
          const isAct = btn === activeBtn;
          btn.classList.toggle('active', isAct);
          if (isAct) {
            btn.className = 'nav-btn active w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[13.5px] font-medium transition-all border border-[#24463e] bg-[#142722] text-nexus-accent';
            btn.setAttribute('aria-current', 'page');
          } else {
            btn.className = 'nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[13.5px] font-medium transition-all border border-transparent text-slate-400 hover:bg-nexus-raised hover:text-nexus-text';
            btn.removeAttribute('aria-current');
          }
        });
        breadcrumb.textContent = activeBtn.querySelector('span:last-child').textContent.trim();
        closeSidebar();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      navButtons.forEach((btn) => {
        btn.addEventListener('click', () => navigateTo(btn.dataset.page, btn));
      });

      // -------------------------------------------------------------------
      // 2. OVERVIEW & SHARED ANALYTICS ENGINE
      // -------------------------------------------------------------------
      const rand = (min, max) => min + Math.random() * (max - min);
      const timeRangeSelect = document.getElementById('timeRangeSelect');
      const refreshButton = document.getElementById('refreshButton');
      const chartCaption = document.getElementById('chartCaption');
      const chartTooltip = document.getElementById('chartTooltip');
      const chartBars = document.querySelectorAll('.overview-bar');
      const activityList = document.getElementById('activityList');

      const overviewData = {
        '24h': { events: [2.40, 2.60], success: [99.90, 99.99], latency: [78, 92], workloads: [130, 165], labels: ['01:00', '05:00', '09:00', '13:00', '17:00', '21:00'] },
        '7d':  { events: [16.5, 17.5], success: [99.90, 99.99], latency: [78, 94], workloads: [130, 165], labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
        '30d': { events: [70, 74],     success: [99.89, 99.99], latency: [80, 96], workloads: [130, 165], labels: ['Day 1', 'Day 6', 'Day 12', 'Day 18', 'Day 24', 'Day 30'] },
        '90d': { events: [210, 225],   success: [99.88, 99.99], latency: [80, 98], workloads: [130, 165], labels: ['Wk 1', 'Wk 3', 'Wk 5', 'Wk 7', 'Wk 9', 'Wk 12'] }
      };

      const overviewRangeMetrics = {};
      const previousOverviewRangeMetrics = {};
      const comparativeBaselineCache = {};

      Object.keys(overviewData).forEach((key) => {
        const r = overviewData[key];
        overviewRangeMetrics[key] = {
          totalEvents: Number(rand(r.events[0], r.events[1]).toFixed(2)) * 1000000,
          successRate: Number(rand(r.success[0], r.success[1]).toFixed(2)),
          averageLatency: Math.floor(rand(r.latency[0], r.latency[1])),
          workloads: Math.floor(rand(r.workloads[0], r.workloads[1]))
        };
      });

      let isInitialLoad = true;

      function updateOverviewAndAnalytics() {
        const rangeKey = timeRangeSelect.value;
        const r = overviewData[rangeKey];
        if (!r) return;

        previousOverviewRangeMetrics[rangeKey] = { ...overviewRangeMetrics[rangeKey] };

        const eventsM = Number(rand(r.events[0], r.events[1]).toFixed(2));
        const totalEvents = eventsM * 1000000;
        const successRate = Number(rand(r.success[0], r.success[1]).toFixed(2));
        const latency = Math.floor(rand(r.latency[0], r.latency[1]));
        const workloads = Math.floor(rand(r.workloads[0], r.workloads[1]));

        overviewRangeMetrics[rangeKey] = { totalEvents, successRate, averageLatency: latency, workloads };

        // Update Overview KPIs
        document.getElementById('metricEvents').textContent = eventsM.toFixed(2) + 'M';
        document.getElementById('eventsTrend').textContent = '↗ ' + rand(8, 15).toFixed(1) + '%';
        document.getElementById('eventsProgress').style.width = rand(65, 92).toFixed(0) + '%';

        document.getElementById('metricSuccess').textContent = successRate.toFixed(2) + '%';
        document.getElementById('successProgress').style.width = successRate + '%';

        document.getElementById('metricLatency').textContent = latency + ' ms';
        document.getElementById('latencyTrend').textContent = '−' + rand(5, 12).toFixed(1) + '%';
        document.getElementById('latencyProgress').style.width = rand(30, 55).toFixed(0) + '%';

        document.getElementById('metricWorkloads').textContent = workloads;
        document.getElementById('workloadsProgress').style.width = rand(52, 82).toFixed(0) + '%';

        // Update Overview Chart Bars
        const weights = Array.from({ length: 12 }, () => rand(0.5, 1.5));
        const wSum = weights.reduce((a, b) => a + b, 0);
        const counts = weights.map((w) => Math.round((totalEvents * w) / wSum));
        const maxC = Math.max(...counts);

        chartBars.forEach((bar, i) => {
          bar.style.height = Math.max(22, (counts[i] / maxC) * 100) + '%';
          bar.dataset.events = counts[i];
        });
        chartCaption.innerHTML = r.labels.map((l) => `<span>${l}</span>`).join('');

        // Update Workload Utilization
        const wl = {
          inference: Math.floor(rand(65, 86)),
          pipelines: Math.floor(rand(45, 72)),
          gateway: Math.floor(rand(30, 55)),
          analytics: Math.floor(rand(70, 92))
        };
        Object.entries(wl).forEach(([k, pct]) => {
          const row = document.querySelector(`.service-row[data-service="${k}"]`);
          if (!row) return;
          row.querySelector('.service-pct').textContent = pct + '%';
          row.querySelector('.service-fill').style.width = pct + '%';
        });

        // Update Activity List
        const actTemplates = [
          { icon: '↗', title: 'Pipeline batch completed', prefix: 'PIPE', desc: 'Analytics ingestion' },
          { icon: '✳', title: 'Model evaluation recorded', prefix: 'MOD', desc: 'Model evaluation' },
          { icon: '⬡', title: 'Regional health check completed', prefix: 'REG', desc: 'Service status check' },
          { icon: '≋', title: 'API event ingested', prefix: 'EVT', desc: 'Gateway request record' }
        ];
        const mins = [Math.floor(rand(1, 4)), Math.floor(rand(5, 10)), Math.floor(rand(11, 18)), Math.floor(rand(19, 30))];
        activityList.innerHTML = actTemplates.map((t, i) => {
          const code = Math.random().toString(36).substring(2, 7).toUpperCase();
          return `
            <div class="flex items-start gap-3.5 py-3.5">
              <div class="w-8 h-8 rounded-lg bg-[#172a2a] text-nexus-accent flex items-center justify-center shrink-0 text-sm">${t.icon}</div>
              <div class="flex-1 min-w-0">
                <strong class="block text-xs font-semibold text-nexus-text">${t.title}</strong>
                <p class="text-[11px] text-nexus-muted mt-0.5">${t.prefix}-${code} · ${t.desc}</p>
              </div>
              <span class="text-[10px] text-nexus-muted whitespace-nowrap">${mins[i]} min ago</span>
            </div>`;
        }).join('');

        if (!isInitialLoad) {
          document.getElementById('updatedAt').textContent = 'Updated at ' + new Date().toLocaleTimeString();
        }

        // Sync Analytics Page
        syncAnalyticsPage(rangeKey, totalEvents, successRate, latency, counts);
        updateComparativeAnalytics();
      }

      // Overview Bar Tooltip
      chartBars.forEach((bar, idx) => {
        const show = () => {
          const ev = Number(bar.dataset.events || 0);
          chartTooltip.textContent = `Interval ${idx + 1} · ${ev.toLocaleString('en-US')} events`;
          chartTooltip.classList.remove('hidden');
        };
        bar.addEventListener('mouseenter', show);
        bar.addEventListener('click', show);
        bar.addEventListener('mouseleave', () => chartTooltip.classList.add('hidden'));
      });

      timeRangeSelect.addEventListener('change', updateOverviewAndAnalytics);
      refreshButton.addEventListener('click', () => {
        refreshButton.disabled = true;
        refreshButton.textContent = 'Refreshing...';
        updateOverviewAndAnalytics();
        setTimeout(() => {
          refreshButton.disabled = false;
          refreshButton.textContent = '↻ Refresh data';
        }, 300);
      });

      // -------------------------------------------------------------------
      // 3. ANALYTICS PAGE SYNC
      // -------------------------------------------------------------------
      function syncAnalyticsPage(rangeKey, totalEvents, successRate, latency, counts) {
        const failedEvents = Math.round(totalEvents * (1 - successRate / 100));
        const failureRate = (failedEvents / totalEvents) * 100;

        document.getElementById('analyticsTotalEvents').textContent = (totalEvents / 1000000).toFixed(2) + 'M';
        document.getElementById('analyticsSuccessRate').textContent = successRate.toFixed(2) + '%';
        document.getElementById('analyticsAverageLatency').textContent = latency + ' ms';
        document.getElementById('analyticsFailedEvents').textContent = failedEvents.toLocaleString('en-US');

        const targets = { '24h': 3000000, '7d': 20000000, '30d': 80000000, '90d': 230000000 };
        document.getElementById('analyticsTotalEventsFill').style.width = Math.min(100, (totalEvents / targets[rangeKey]) * 100) + '%';
        document.getElementById('analyticsSuccessRateFill').style.width = successRate + '%';
        document.getElementById('analyticsAverageLatencyFill').style.width = Math.max(0, Math.min(100, ((200 - latency) / 200) * 100)) + '%';
        document.getElementById('analyticsFailedEventsFill').style.width = Math.max(0, Math.min(100, 100 - (failureRate / 0.2) * 100)) + '%';

        // Previous period trend
        const prev = previousOverviewRangeMetrics[rangeKey];
        if (prev) {
          const evDiff = (((totalEvents - prev.totalEvents) / prev.totalEvents) * 100).toFixed(2);
          const scDiff = (successRate - prev.successRate).toFixed(2);
          const ltDiff = (((latency - prev.averageLatency) / prev.averageLatency) * 100).toFixed(2);
          document.getElementById('analyticsTotalEventsTrend').textContent = `${evDiff >= 0 ? '↑' : '↓'} ${Math.abs(evDiff)}% vs prior`;
          document.getElementById('analyticsSuccessRateTrend').textContent = `${scDiff >= 0 ? '↑' : '↓'} ${Math.abs(scDiff)} pp vs prior`;
          document.getElementById('analyticsAverageLatencyTrend').textContent = `${ltDiff >= 0 ? '↑' : '↓'} ${Math.abs(ltDiff)}% vs prior`;
          document.getElementById('analyticsFailedEventsTrend').textContent = `${failureRate.toFixed(3)}% failure ratio`;
        }

        // Performance Analytics
        document.getElementById('analyticsPerformanceSuccessRate').textContent = successRate.toFixed(2) + '%';
        document.getElementById('analyticsPerformanceFailureRate').textContent = failureRate.toFixed(4) + '%';
        document.getElementById('analyticsPerformanceLatency').textContent = latency + ' ms';

        // Events Over Time 12-column chart
        const intervalsMap = {
          '24h': ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
          '7d':  ['0–14h', '14–28h', '28–42h', '42–56h', '56–70h', '70–84h', '84–98h', '98–112h', '112–126h', '126–140h', '140–154h', '154–168h'],
          '30d': ['0–2.5d', '2.5–5d', '5–7.5d', '7.5–10d', '10–12.5d', '12.5–15d', '15–17.5d', '17.5–20d', '20–22.5d', '22.5–25d', '25–27.5d', '27.5–30d'],
          '90d': ['0–7.5d', '7.5–15d', '15–22.5d', '22.5–30d', '30–37.5d', '37.5–45d', '45–52.5d', '52.5–60d', '60–67.5d', '67.5–75d', '75–82.5d', '82.5–90d']
        };
        const labels = intervalsMap[rangeKey];
        const maxVal = Math.max(...counts);
        const chartEl = document.getElementById('analyticsEventsTrendChart');
        const detailEl = document.getElementById('analyticsTrendDetail');

        chartEl.innerHTML = counts.map((val, idx) => {
          const pct = Math.max(15, (val / maxVal) * 100);
          return `
            <button type="button" class="trend-col group flex flex-col items-center gap-2 focus:outline-none" data-label="${labels[idx]}" data-count="${val}">
              <span class="text-[10px] text-nexus-muted group-hover:text-nexus-text tabular-nums">${(val / 1000).toFixed(0)}k</span>
              <div class="w-7 h-36 rounded-lg bg-nexus-raised border border-nexus-border group-hover:border-nexus-accent flex items-end overflow-hidden">
                <div class="w-full rounded-t-md bg-gradient-to-b from-nexus-accent to-nexus-blue transition-all duration-300" style="height:${pct}%"></div>
              </div>
              <span class="text-[10px] text-nexus-muted group-hover:text-nexus-text tabular-nums">${labels[idx]}</span>
            </button>`;
        }).join('');

        chartEl.querySelectorAll('.trend-col').forEach((col) => {
          const showDetail = () => {
            detailEl.innerHTML = `<strong class="text-nexus-accent">${col.dataset.label}</strong><span class="text-nexus-text tabular-nums">Events: ${Number(col.dataset.count).toLocaleString('en-US')}</span>`;
          };
          col.addEventListener('mouseenter', showDetail);
          col.addEventListener('click', showDetail);
        });
      }

      const compRangeSelect = document.getElementById('analyticsComparisonRange');
      function updateComparativeAnalytics() {
        const key = compRangeSelect.value;
        const m = overviewRangeMetrics[key];
        if (!m) return;
        if (!comparativeBaselineCache[key]) {
          comparativeBaselineCache[key] = { ev: rand(-5, 9), sc: rand(-0.04, 0.05), lt: rand(-8, 7) };
        }
        const b = comparativeBaselineCache[key];
        const fmt = (v, d, s) => (v > 0 ? '+' : '') + v.toFixed(d) + s;
        const names = { '24h': '24-hour', '7d': '7-day', '30d': '30-day', '90d': '90-day' };

        document.getElementById('analyticsComparisonEvents').textContent = fmt(b.ev, 2, '%');
        document.getElementById('analyticsComparisonSuccess').textContent = fmt(b.sc, 3, ' pp');
        document.getElementById('analyticsComparisonLatency').textContent = fmt(b.lt, 2, '%');

        const suffix = `vs previous ${names[key]} period`;
        document.getElementById('analyticsComparisonEventsDetail').textContent = suffix;
        document.getElementById('analyticsComparisonSuccessDetail').textContent = suffix;
        document.getElementById('analyticsComparisonLatencyDetail').textContent = suffix;
      }
      compRangeSelect.addEventListener('change', updateComparativeAnalytics);

      // -------------------------------------------------------------------
      // 4. DATA EXPLORER (24 RECORDS, SEARCH, FILTER, SORT, PAGINATION, CSV)
      // -------------------------------------------------------------------
      const eventTemplates = [
        { name: 'Pipeline batch completed', type: 'Pipeline', source: 'Analytics Engine' },
        { name: 'Model inference request', type: 'Inference', source: 'AI Gateway' },
        { name: 'API request processed', type: 'API Request', source: 'API Gateway' },
        { name: 'Regional health check', type: 'Health Check', source: 'Infrastructure' },
        { name: 'Dataset synchronization', type: 'Data Sync', source: 'Data Explorer' },
        { name: 'Model evaluation completed', type: 'Evaluation', source: 'AI Intelligence' },
        { name: 'User access updated', type: 'Access', source: 'Workspace Admin' },
        { name: 'Analytics report generated', type: 'Analytics', source: 'Analytics Engine' }
      ];
      const statuses = ['Success', 'Success', 'Success', 'Pending', 'Failed'];

      const dataRecords = Array.from({ length: 24 }, (_, i) => {
        const t = eventTemplates[i % eventTemplates.length];
        const code = Math.random().toString(36).substring(2, 7).toUpperCase();
        return {
          id: `EVT-${String(i + 1).padStart(4, '0')}-${code}`,
          name: t.name,
          type: t.type,
          source: t.source,
          status: statuses[Math.floor(Math.random() * statuses.length)],
          timestamp: new Date(Date.now() - rand(1, 72) * 3600000)
        };
      });

      // Render Event Distribution in Analytics from dataRecords
      function renderDistribution(containerId, detailId, field) {
        const counts = {};
        dataRecords.forEach((r) => { counts[r[field]] = (counts[r[field]] || 0) + 1; });
        const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const total = dataRecords.length;
        const container = document.getElementById(containerId);
        const detail = document.getElementById(detailId);

        container.innerHTML = entries.map(([label, count]) => {
          const pct = ((count / total) * 100).toFixed(1);
          return `
            <div class="dist-item cursor-pointer group" data-label="${label}" data-val="${count} events (${pct}%)">
              <div class="flex justify-between text-xs mb-1.5">
                <span class="text-nexus-text group-hover:text-nexus-accent transition">${label}</span>
                <span class="text-nexus-muted tabular-nums">${count} (${pct}%)</span>
              </div>
              <div class="h-2 rounded-full bg-nexus-raised border border-nexus-border overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r from-nexus-accent to-nexus-blue" style="width:${pct}%"></div>
              </div>
            </div>`;
        }).join('');

        container.querySelectorAll('.dist-item').forEach((item) => {
          const show = () => {
            detail.innerHTML = `<strong class="text-nexus-accent">${item.dataset.label}</strong><span class="text-nexus-text tabular-nums">${item.dataset.val}</span>`;
          };
          item.addEventListener('mouseenter', show);
          item.addEventListener('click', show);
        });
      }
      renderDistribution('analyticsEventsByType', 'analyticsTypeDetail', 'type');
      renderDistribution('analyticsEventsBySource', 'analyticsSourceDetail', 'source');

      let currentPage = 1, pageSize = 5, sortKey = null, sortDir = 'asc', filteredRecords = [];
      const fmtDate = (d) => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(d);

      function statusBadge(status) {
        if (status === 'Success' || status === 'Operational' || status === 'Active' || status === 'Available') {
          return `<span class="px-2.5 py-0.5 rounded-full bg-nexus-accent/10 border border-nexus-accent/30 text-nexus-accent text-[11px] font-semibold">${status}</span>`;
        }
        if (status === 'Pending' || status === 'Degraded' || status === 'Limited' || status === 'Inactive') {
          return `<span class="px-2.5 py-0.5 rounded-full bg-nexus-amber/10 border border-nexus-amber/30 text-nexus-amber text-[11px] font-semibold">${status}</span>`;
        }
        return `<span class="px-2.5 py-0.5 rounded-full bg-nexus-danger/10 border border-nexus-danger/30 text-nexus-danger text-[11px] font-semibold">${status}</span>`;
      }

      function renderDataExplorer() {
        const q = document.getElementById('dataSearchInput').value.trim().toLowerCase();
        const typeVal = document.getElementById('eventTypeFilter').value;
        const statusVal = document.getElementById('dataStatusFilter').value;

        filteredRecords = dataRecords.filter((r) => {
          const text = `${r.id} ${r.name} ${r.type} ${r.source} ${r.status}`.toLowerCase();
          return text.includes(q) && (typeVal === 'all' || r.type === typeVal) && (statusVal === 'all' || r.status === statusVal);
        });

        if (sortKey) {
          filteredRecords.sort((a, b) => {
            const cmp = sortKey === 'timestamp'
              ? a.timestamp - b.timestamp
              : String(a[sortKey]).localeCompare(String(b[sortKey]), undefined, { numeric: true });
            return sortDir === 'asc' ? cmp : -cmp;
          });
        }

        const total = filteredRecords.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        currentPage = Math.min(currentPage, totalPages);
        const start = (currentPage - 1) * pageSize;
        const end = Math.min(start + pageSize, total);
        const slice = filteredRecords.slice(start, end);

        const tbody = document.getElementById('dataTableBody');
        tbody.innerHTML = slice.length
          ? slice.map((r) => `
              <tr class="hover:bg-white/[0.03] cursor-pointer transition" data-record-id="${r.id}">
                <td class="px-4 py-3.5 font-mono text-xs text-nexus-accent">${r.id}</td>
                <td class="px-4 py-3.5 font-medium text-nexus-text">${r.name}</td>
                <td class="px-4 py-3.5 text-nexus-muted">${r.type}</td>
                <td class="px-4 py-3.5 text-nexus-muted">${r.source}</td>
                <td class="px-4 py-3.5">${statusBadge(r.status)}</td>
                <td class="px-4 py-3.5 text-nexus-muted tabular-nums">${fmtDate(r.timestamp)}</td>
              </tr>`).join('')
          : `<tr><td colspan="6" class="px-4 py-8 text-center text-nexus-muted">No matching records found.</td></tr>`;

        document.getElementById('dataRecordCount').textContent = `${total} ${total === 1 ? 'record' : 'records'}`;
        document.getElementById('paginationInfo').textContent = total === 0 ? 'Showing 0–0 of 0 records' : `Showing ${start + 1}–${end} of ${total} records`;
        document.getElementById('currentPageInfo').textContent = `Page ${currentPage} of ${totalPages}`;
        document.getElementById('previousPageBtn').disabled = currentPage === 1;
        document.getElementById('nextPageBtn').disabled = currentPage === totalPages;
      }

      document.getElementById('dataSearchInput').addEventListener('input', () => { currentPage = 1; renderDataExplorer(); });
      document.getElementById('eventTypeFilter').addEventListener('change', () => { currentPage = 1; renderDataExplorer(); });
      document.getElementById('dataStatusFilter').addEventListener('change', () => { currentPage = 1; renderDataExplorer(); });
      document.getElementById('pageSizeSelect').addEventListener('change', (e) => { pageSize = Number(e.target.value); currentPage = 1; renderDataExplorer(); });
      document.getElementById('previousPageBtn').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderDataExplorer(); } });
      document.getElementById('nextPageBtn').addEventListener('click', () => { currentPage++; renderDataExplorer(); });

      document.querySelectorAll('th.sortable').forEach((th) => {
        th.addEventListener('click', () => {
          const k = th.dataset.sort;
          if (sortKey === k) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
          else { sortKey = k; sortDir = 'asc'; }
          document.querySelectorAll('th.sortable .sort-indicator').forEach((s) => s.textContent = '↕');
          th.querySelector('.sort-indicator').textContent = sortDir === 'asc' ? '↑' : '↓';
          renderDataExplorer();
        });
      });

      document.getElementById('dataTableBody').addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-record-id]');
        if (!row) return;
        const rec = dataRecords.find((r) => r.id === row.dataset.recordId);
        if (!rec) return;
        document.getElementById('detailRecordId').textContent = rec.id;
        document.getElementById('detailEventName').textContent = rec.name;
        document.getElementById('detailEventType').textContent = rec.type;
        document.getElementById('detailEventSource').textContent = rec.source;
        document.getElementById('detailEventStatus').textContent = rec.status;
        document.getElementById('detailEventTimestamp').textContent = fmtDate(rec.timestamp);
        openModal('recordModal');
      });

      document.getElementById('exportDataCSV').addEventListener('click', () => {
        if (!filteredRecords.length) return;
        const headers = ['Record ID', 'Event Name', 'Event Type', 'Source', 'Status', 'Timestamp'];
        const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
        const rows = filteredRecords.map((r) => [r.id, r.name, r.type, r.source, r.status, fmtDate(r.timestamp)].map(esc).join(','));
        const csv = [headers.map(esc).join(','), ...rows].join('\r\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nexus-core-export-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('CSV exported successfully');
      });



      // -------------------------------------------------------------------
      // 5. INFRASTRUCTURE MONITOR (ALL 7 OBSERVABILITY MODULES · SIMULATED)
      // -------------------------------------------------------------------
      const clampInfra = (val, min, max) => Math.min(max, Math.max(min, val));
      const SIM_30D_MINUTES = 30 * 24 * 60; // 43,200 minutes simulated baseline window
      const calcSimUptimePct = (downtimeMins) =>
        Number(clampInfra(((SIM_30D_MINUTES - Math.max(0, downtimeMins)) / SIM_30D_MINUTES) * 100, 0, 100).toFixed(2));
      const infraInitTime = new Date();

      function buildInitialUptimeHistory(baseLatency, currentStatus, currentLatency, currentErrorRate, degradedIndices = []) {
        const nowMs = infraInitTime.getTime();
        return Array.from({ length: 30 }, (_, idx) => {
          const isLast = idx === 29;
          const status = isLast
            ? currentStatus
            : (degradedIndices.includes(idx) ? 'Degraded' : 'Healthy');
          const latencyMs = isLast
            ? currentLatency
            : (status === 'Down'
              ? Math.round(rand(360, 480))
              : (status === 'Degraded'
                ? Math.round(rand(165, 225))
                : Math.max(12, Math.round(baseLatency + rand(-5, 8)))));
          const errorRatePct = isLast
            ? currentErrorRate
            : (status === 'Down'
              ? Number(rand(6.0, 12.0).toFixed(2))
              : (status === 'Degraded'
                ? Number(rand(1.2, 3.1).toFixed(2))
                : Number(rand(0.02, 0.25).toFixed(2))));
          return {
            status,
            latencyMs,
            errorRatePct,
            at: new Date(nowMs - (29 - idx) * 10000)
          };
        });
      }

      const infraServices = [
        { id: 'SVC-INF-01', name: 'Inference Cluster EU-West', region: 'EU', zone: 'eu-west-1a', endpoint: 'https://inference-eu.nexuscore.internal/health', status: 'Healthy', baseLatency: 42, latencyMs: 42, uptimePct: calcSimUptimePct(4.3), slaTarget: 99.95, uptimeSeconds: 18 * 86400 + 7 * 3600 + 42 * 60 + 15, downtimeMinutes30d: 4.3, activeNodes: 24, totalNodes: 24, cpuPct: 68, memPct: 62, errorRatePct: 0.08, lastChecked: infraInitTime, lastAccountingAt: infraInitTime, checkCount: 1, uptimeHistory: buildInitialUptimeHistory(42, 'Healthy', 42, 0.08, []), statusHistory: [{ from: 'Init', to: 'Healthy', reason: 'Initial cluster probe passed (24/24 nodes)', at: infraInitTime }] },
        { id: 'SVC-GW-02', name: 'API Gateway US-East', region: 'US', zone: 'us-east-1b', endpoint: 'https://gateway-us.nexuscore.internal/health', status: 'Healthy', baseLatency: 31, latencyMs: 31, uptimePct: calcSimUptimePct(4.3), slaTarget: 99.95, uptimeSeconds: 24 * 86400 + 14 * 3600 + 19 * 60 + 8, downtimeMinutes30d: 4.3, activeNodes: 18, totalNodes: 18, cpuPct: 54, memPct: 49, errorRatePct: 0.05, lastChecked: infraInitTime, lastAccountingAt: infraInitTime, checkCount: 1, uptimeHistory: buildInitialUptimeHistory(31, 'Healthy', 31, 0.05, []), statusHistory: [{ from: 'Init', to: 'Healthy', reason: 'Initial gateway probe passed (18/18 nodes)', at: infraInitTime }] },
        { id: 'SVC-ANL-03', name: 'Analytics Engine APAC', region: 'APAC', zone: 'ap-southeast-1c', endpoint: 'https://analytics-apac.nexuscore.internal/health', status: 'Degraded', baseLatency: 92, latencyMs: 184, uptimePct: calcSimUptimePct(77.8), slaTarget: 99.90, uptimeSeconds: 2 * 86400 + 5 * 3600 + 11 * 60 + 30, downtimeMinutes30d: 77.8, activeNodes: 11, totalNodes: 12, cpuPct: 84, memPct: 79, errorRatePct: 1.85, lastChecked: infraInitTime, lastAccountingAt: infraInitTime, checkCount: 1, uptimeHistory: buildInitialUptimeHistory(92, 'Degraded', 184, 1.85, [14, 27, 28]), statusHistory: [{ from: 'Healthy', to: 'Degraded', reason: 'High latency (184 ms) & 1 node offline', at: infraInitTime }] },
        { id: 'SVC-VEC-04', name: 'Vector Store EU-Central', region: 'EU', zone: 'eu-central-1a', endpoint: 'https://vector-eu.nexuscore.internal/health', status: 'Healthy', baseLatency: 28, latencyMs: 28, uptimePct: calcSimUptimePct(8.6), slaTarget: 99.90, uptimeSeconds: 11 * 86400 + 19 * 3600 + 4 * 60 + 52, downtimeMinutes30d: 8.6, activeNodes: 16, totalNodes: 16, cpuPct: 59, memPct: 66, errorRatePct: 0.06, lastChecked: infraInitTime, lastAccountingAt: infraInitTime, checkCount: 1, uptimeHistory: buildInitialUptimeHistory(28, 'Healthy', 28, 0.06, []), statusHistory: [{ from: 'Init', to: 'Healthy', reason: 'Initial vector cluster probe passed (16/16 nodes)', at: infraInitTime }] },
        { id: 'SVC-PIP-05', name: 'Ingestion Pipelines US-West', region: 'US', zone: 'us-west-2a', endpoint: 'https://pipelines-us.nexuscore.internal/health', status: 'Healthy', baseLatency: 54, latencyMs: 54, uptimePct: calcSimUptimePct(13.0), slaTarget: 99.90, uptimeSeconds: 9 * 86400 + 3 * 3600 + 28 * 60 + 41, downtimeMinutes30d: 13.0, activeNodes: 20, totalNodes: 20, cpuPct: 63, memPct: 57, errorRatePct: 0.14, lastChecked: infraInitTime, lastAccountingAt: infraInitTime, checkCount: 1, uptimeHistory: buildInitialUptimeHistory(54, 'Healthy', 54, 0.14, [11]), statusHistory: [{ from: 'Init', to: 'Healthy', reason: 'Initial pipeline probe passed (20/20 nodes)', at: infraInitTime }] },
        { id: 'SVC-EDG-06', name: 'Auth & Edge Proxy Global', region: 'Global', zone: 'global-anycast', endpoint: 'https://edge-auth.nexuscore.internal/health', status: 'Healthy', baseLatency: 19, latencyMs: 19, uptimePct: calcSimUptimePct(0), slaTarget: 99.99, uptimeSeconds: 30 * 86400 + 0 * 3600 + 12, downtimeMinutes30d: 0, activeNodes: 36, totalNodes: 36, cpuPct: 46, memPct: 41, errorRatePct: 0.02, lastChecked: infraInitTime, lastAccountingAt: infraInitTime, checkCount: 1, uptimeHistory: buildInitialUptimeHistory(19, 'Healthy', 19, 0.02, []), statusHistory: [{ from: 'Init', to: 'Healthy', reason: 'All global edge nodes nominal (36/36)', at: infraInitTime }] }
      ];

      let infraAutoCheckEnabled = true;
      let infraAutoCheckTimer = null;
      let infraCheckCycle = 1;
      let infraLastCheckAt = infraInitTime;
      let selectedInfraServiceId = infraServices[0].id;

      function formatUptimeDuration(totalSeconds) {
        const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
        const d = Math.floor(secs / 86400);
        const h = Math.floor((secs % 86400) / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = secs % 60;
        const pad = (n) => String(n).padStart(2, '0');
        if (d > 0) return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
        if (h > 0) return `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
        return `${m}m ${pad(s)}s`;
      }

      function formatDowntimeDuration(minutes) {
        const mins = Math.max(0, Number(minutes) || 0);
        if (mins === 0) return '0 min';
        const totalSeconds = Math.round(mins * 60);
        if (totalSeconds === 0) return '<1s';
        if (totalSeconds < 60) return `${totalSeconds}s`;
        const roundedTenths = Math.round(mins * 10) / 10;
        if (roundedTenths < 60) return `${roundedTenths.toFixed(1)} min`;
        const totalWholeMinutes = Math.round(mins);
        const hrs = Math.floor(totalWholeMinutes / 60);
        const rem = totalWholeMinutes % 60;
        return `${hrs}h ${rem}m`;
      }

      function accrueInfraElapsedTime(s, now) {
        const nowMs = now.getTime();
        const prevMs = s.lastAccountingAt ? s.lastAccountingAt.getTime() : nowMs;
        const elapsedSec = clampInfra((nowMs - prevMs) / 1000, 0, 3600);
        if (elapsedSec <= 0) return;

        if (s.status === 'Down') {
          s.uptimeSeconds = 0;
          s.downtimeMinutes30d = Math.min(SIM_30D_MINUTES, s.downtimeMinutes30d + (elapsedSec / 60));
        } else {
          s.uptimeSeconds += elapsedSec;
          if (s.status === 'Degraded') {
            const offlineRatio = s.totalNodes > 0 ? (s.totalNodes - s.activeNodes) / s.totalNodes : 0;
            const impactFactor = Math.max(0.25, offlineRatio);
            s.downtimeMinutes30d = Math.min(SIM_30D_MINUTES, s.downtimeMinutes30d + (elapsedSec / 60) * impactFactor);
          }
        }

        s.uptimePct = calcSimUptimePct(s.downtimeMinutes30d);
        s.lastAccountingAt = now;
      }

      function getInfraSlaStatus(s) {
        if (s.status === 'Down' || s.uptimePct < s.slaTarget) {
          return {
            label: 'SLA Breached',
            cls: 'bg-rose-500/15 text-nexus-danger border-rose-500/30',
            dot: 'bg-nexus-danger',
            met: false
          };
        }
        if (s.status === 'Degraded' || s.uptimePct < s.slaTarget + 0.03) {
          return {
            label: 'SLA At Risk',
            cls: 'bg-amber-500/15 text-nexus-amber border-amber-500/30',
            dot: 'bg-nexus-amber',
            met: true
          };
        }
        return {
          label: 'Within SLA',
          cls: 'bg-emerald-500/15 text-nexus-accent border-emerald-500/30',
          dot: 'bg-nexus-accent',
          met: true
        };
      }

      function getInfraServiceAvailability(s) {
        const nodePct = s.totalNodes ? (s.activeNodes / s.totalNodes) * 100 : 0;
        if (s.status === 'Down' || s.activeNodes === 0) {
          return { label: 'Unavailable', pct: 0, textCls: 'text-nexus-danger', dotCls: 'bg-nexus-danger' };
        }
        if (s.status === 'Degraded') {
          return { label: 'Partial', pct: Number(nodePct.toFixed(1)), textCls: 'text-nexus-amber', dotCls: 'bg-nexus-amber' };
        }
        return { label: 'Available', pct: Number(nodePct.toFixed(1)), textCls: 'text-nexus-accent', dotCls: 'bg-nexus-accent' };
      }

      function getLatencyThresholdMeta(ms) {
        if (ms >= 320) {
          return {
            label: 'Critical (≥320 ms)',
            short: 'Critical',
            cls: 'bg-rose-500/15 text-nexus-danger border-rose-500/30',
            dot: 'bg-nexus-danger',
            textCls: 'text-nexus-danger',
            barCls: 'bg-nexus-danger'
          };
        }
        if (ms >= 150) {
          return {
            label: 'Elevated (150–319 ms)',
            short: 'Elevated',
            cls: 'bg-amber-500/15 text-nexus-amber border-amber-500/30',
            dot: 'bg-nexus-amber',
            textCls: 'text-nexus-amber',
            barCls: 'bg-nexus-amber'
          };
        }
        return {
          label: 'Optimal (<150 ms)',
          short: 'Optimal',
          cls: 'bg-emerald-500/15 text-nexus-accent border-emerald-500/30',
          dot: 'bg-nexus-accent',
          textCls: 'text-nexus-text',
          barCls: 'bg-nexus-accent'
        };
      }

      function getErrorRateThresholdMeta(pct) {
        if (pct >= 5) {
          return {
            label: 'Critical (≥5%)',
            short: 'Critical',
            cls: 'bg-rose-500/15 text-nexus-danger border-rose-500/30',
            dot: 'bg-nexus-danger',
            textCls: 'text-nexus-danger',
            barCls: 'bg-nexus-danger'
          };
        }
        if (pct >= 1) {
          return {
            label: 'Elevated (1–4.99%)',
            short: 'Elevated',
            cls: 'bg-amber-500/15 text-nexus-amber border-amber-500/30',
            dot: 'bg-nexus-amber',
            textCls: 'text-nexus-amber',
            barCls: 'bg-nexus-amber'
          };
        }
        return {
          label: 'Nominal (<1%)',
          short: 'Nominal',
          cls: 'bg-emerald-500/15 text-nexus-accent border-emerald-500/30',
          dot: 'bg-nexus-accent',
          textCls: 'text-nexus-accent',
          barCls: 'bg-nexus-accent'
        };
      }

      function getInfraLatencyStats(s) {
        const values = s.uptimeHistory.length
          ? s.uptimeHistory.map((item) => item.latencyMs)
          : [s.latencyMs];
        const sum = values.reduce((acc, v) => acc + v, 0);
        const avg = Math.round(sum / values.length);
        const sorted = [...values].sort((a, b) => a - b);
        const p95Idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * 0.95) - 1));
        return {
          avg,
          p95: sorted[p95Idx],
          min: sorted[0],
          peak: sorted[sorted.length - 1],
          delta: s.latencyMs - s.baseLatency
        };
      }

      function getInfraErrorStats(s) {
        const values = s.uptimeHistory.length
          ? s.uptimeHistory.map((item) => item.errorRatePct)
          : [s.errorRatePct];
        const sum = values.reduce((acc, v) => acc + v, 0);
        const avg = Number((sum / values.length).toFixed(2));
        const peak = Number(Math.max(...values).toFixed(2));
        const spikes = values.filter((v) => v >= 1).length;
        const delta = Number((s.errorRatePct - avg).toFixed(2));
        return { avg, peak, spikes, total: values.length, delta };
      }

      function infraStatusBadge(status) {
        if (status === 'Down') {
          return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-nexus-danger border border-rose-500/30"><span class="w-1.5 h-1.5 rounded-full bg-nexus-danger"></span>Down</span>';
        }
        if (status === 'Degraded') {
          return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-nexus-amber border border-amber-500/30"><span class="w-1.5 h-1.5 rounded-full bg-nexus-amber"></span>Degraded</span>';
        }
        return '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-nexus-accent border border-emerald-500/30"><span class="w-1.5 h-1.5 rounded-full bg-nexus-accent"></span>Healthy</span>';
      }

      function evaluateInfraServiceHealth(s) {
        if (s.activeNodes === 0 || s.latencyMs >= 320 || s.errorRatePct >= 5) return 'Down';
        if (s.activeNodes < s.totalNodes || s.latencyMs >= 150 || s.errorRatePct >= 1) return 'Degraded';
        return 'Healthy';
      }

      function getInfraHealthReason(s, nextStatus) {
        if (nextStatus === 'Down') {
          if (s.activeNodes === 0) return `All nodes unreachable (0/${s.totalNodes} online)`;
          if (s.errorRatePct >= 5) return `Critical error rate (${s.errorRatePct.toFixed(2)}%)`;
          return `Timeout threshold exceeded (${s.latencyMs} ms)`;
        }
        if (nextStatus === 'Degraded') {
          if (s.activeNodes < s.totalNodes) return `Node capacity reduced (${s.activeNodes}/${s.totalNodes} active)`;
          if (s.errorRatePct >= 1) return `Elevated error rate (${s.errorRatePct.toFixed(2)}%)`;
          return `Elevated response time (${s.latencyMs} ms)`;
        }
        return `Recovered — all ${s.totalNodes}/${s.totalNodes} nodes & thresholds nominal`;
      }

      function recordInfraTransition(s, prevStatus, reason, now) {
        if (prevStatus === s.status) return;
        s.statusHistory.unshift({
          from: prevStatus,
          to: s.status,
          reason,
          at: now
        });
        if (s.statusHistory.length > 8) s.statusHistory.pop();
      }

      function recordUptimeSample(s, now) {
        if (s.status === 'Down') {
          s.uptimeSeconds = 0;
        }
        s.uptimeHistory.push({
          status: s.status,
          latencyMs: s.latencyMs,
          errorRatePct: s.errorRatePct,
          at: now
        });
        if (s.uptimeHistory.length > 30) s.uptimeHistory.shift();
      }

      function probeInfraService(s, now) {
        accrueInfraElapsedTime(s, now);
        const prevStatus = s.status;
        const roll = Math.random();

        if (s.status === 'Down') {
          if (roll < 0.55) {
            s.activeNodes = Math.max(1, s.totalNodes - 1);
            s.latencyMs = Math.round(rand(165, 225));
            s.errorRatePct = Number(rand(1.4, 2.8).toFixed(2));
            s.cpuPct = Math.round(rand(76, 88));
            s.memPct = Math.round(rand(72, 84));
          } else {
            s.activeNodes = 0;
            s.latencyMs = Math.round(rand(360, 540));
            s.errorRatePct = Number(rand(6.5, 14.0).toFixed(2));
            s.cpuPct = 0;
            s.memPct = Math.round(rand(8, 18));
          }
        } else if (s.status === 'Degraded') {
          if (roll < 0.40) {
            s.activeNodes = s.totalNodes;
            s.latencyMs = Math.round(s.baseLatency + rand(-6, 12));
            s.errorRatePct = Number(rand(0.04, 0.25).toFixed(2));
            s.cpuPct = Math.round(rand(48, 66));
            s.memPct = Math.round(rand(46, 64));
          } else if (roll > 0.90) {
            s.activeNodes = 0;
            s.latencyMs = Math.round(rand(350, 520));
            s.errorRatePct = Number(rand(6.0, 12.5).toFixed(2));
            s.cpuPct = 0;
            s.memPct = Math.round(rand(10, 20));
          } else {
            s.activeNodes = Math.max(1, s.totalNodes - 1);
            s.latencyMs = Math.round(clampInfra(s.latencyMs + rand(-18, 24), 155, 275));
            s.errorRatePct = Number(clampInfra(s.errorRatePct + rand(-0.35, 0.45), 1.05, 4.2).toFixed(2));
            s.cpuPct = Math.round(clampInfra(s.cpuPct + rand(-5, 6), 72, 93));
            s.memPct = Math.round(clampInfra(s.memPct + rand(-4, 5), 68, 90));
          }
        } else {
          if (roll < 0.08) {
            s.activeNodes = Math.max(1, s.totalNodes - 1);
            s.latencyMs = Math.round(rand(160, 235));
            s.errorRatePct = Number(rand(1.2, 2.9).toFixed(2));
            s.cpuPct = Math.round(rand(78, 91));
            s.memPct = Math.round(rand(72, 86));
          } else {
            s.activeNodes = s.totalNodes;
            s.latencyMs = Math.round(clampInfra(s.baseLatency + rand(-7, 11), 12, 125));
            s.errorRatePct = Number(clampInfra(s.errorRatePct + rand(-0.04, 0.05), 0.01, 0.45).toFixed(2));
            s.cpuPct = Math.round(clampInfra(s.cpuPct + rand(-5, 5), 34, 76));
            s.memPct = Math.round(clampInfra(s.memPct + rand(-4, 4), 32, 74));
          }
        }

        s.status = evaluateInfraServiceHealth(s);
        recordInfraTransition(s, prevStatus, getInfraHealthReason(s, s.status), now);
        recordUptimeSample(s, now);
        s.lastChecked = now;
        s.checkCount += 1;
      }

      function transitionInfraService(targetStatus) {
        const s = infraServices.find((item) => item.id === selectedInfraServiceId);
        if (!s) return;
        if (s.status === targetStatus) {
          showToast(`${s.name} is already ${targetStatus}`);
          return;
        }

        const now = new Date();
        accrueInfraElapsedTime(s, now);
        const prevStatus = s.status;

        if (targetStatus === 'Down') {
          s.activeNodes = 0;
          s.latencyMs = Math.round(rand(380, 520));
          s.errorRatePct = Number(rand(7.5, 13.5).toFixed(2));
          s.cpuPct = 0;
          s.memPct = Math.round(rand(10, 18));
        } else if (targetStatus === 'Degraded') {
          s.activeNodes = Math.max(1, s.totalNodes - 1);
          s.latencyMs = Math.round(rand(175, 245));
          s.errorRatePct = Number(rand(1.6, 3.4).toFixed(2));
          s.cpuPct = Math.round(rand(82, 92));
          s.memPct = Math.round(rand(76, 87));
        } else {
          s.activeNodes = s.totalNodes;
          s.latencyMs = Math.round(s.baseLatency + rand(-4, 8));
          s.errorRatePct = Number(rand(0.03, 0.18).toFixed(2));
          s.cpuPct = Math.round(rand(45, 65));
          s.memPct = Math.round(rand(42, 62));
        }

        s.status = evaluateInfraServiceHealth(s);
        recordInfraTransition(s, prevStatus, `Manual lifecycle change: ${getInfraHealthReason(s, s.status)}`, now);
        recordUptimeSample(s, now);
        s.lastChecked = now;
        s.checkCount += 1;
        renderInfra();
        showToast(`${s.name}: ${prevStatus} → ${s.status}`);
      }

      function updateInfraKPIs() {
        const regions = Array.from(new Set(infraServices.map((s) => s.region)));
        const activeRegions = regions.filter((reg) => infraServices.some((s) => s.region === reg && s.status !== 'Down'));
        const avgUptime = infraServices.reduce((sum, s) => sum + s.uptimePct, 0) / infraServices.length;
        const slaMetCount = infraServices.filter((s) => getInfraSlaStatus(s).met).length;
        const avgCpu = Math.round(infraServices.reduce((sum, s) => sum + s.cpuPct, 0) / infraServices.length);
        const avgMem = Math.round(infraServices.reduce((sum, s) => sum + s.memPct, 0) / infraServices.length);
        const degradedCount = infraServices.filter((s) => s.status === 'Degraded').length;
        const downCount = infraServices.filter((s) => s.status === 'Down').length;
        const incidentCount = degradedCount + downCount;

        document.getElementById('infraActiveRegions').textContent = `${activeRegions.length} / ${regions.length}`;
        document.getElementById('infraRegionsMeta').textContent = `${regions.join(' · ')} (${infraServices.length} services)`;
        document.getElementById('infraClusterUptime').textContent = `${avgUptime.toFixed(2)}%`;

        const uptimeMetaEl = document.getElementById('infraUptimeMeta');
        if (uptimeMetaEl) {
          uptimeMetaEl.textContent = `${slaMetCount} / ${infraServices.length} within SLA · Sim. 30d`;
          uptimeMetaEl.className = `text-[11px] mt-2 ${slaMetCount === infraServices.length ? 'text-nexus-accent' : 'text-nexus-amber'}`;
        }

        document.getElementById('infraComputeLoad').innerHTML = `${avgCpu}% <span class="text-lg text-nexus-muted font-semibold">/ ${avgMem}%</span>`;
        document.getElementById('infraComputeMeta').textContent = avgCpu >= 75 || avgMem >= 75 ? 'Elevated cluster load detected' : 'Balanced across nodes';

        const incEl = document.getElementById('infraOpenIncidents');
        const incMetaEl = document.getElementById('infraIncidentMeta');
        incEl.textContent = incidentCount;

        if (downCount > 0) {
          incEl.className = 'font-display font-bold text-2xl sm:text-3xl text-nexus-danger tabular-nums mt-2';
          incMetaEl.className = 'text-[11px] text-nexus-danger mt-2';
          incMetaEl.textContent = `${downCount} down${degradedCount ? ` · ${degradedCount} degraded` : ''}`;
        } else if (degradedCount > 0) {
          incEl.className = 'font-display font-bold text-2xl sm:text-3xl text-nexus-amber tabular-nums mt-2';
          incMetaEl.className = 'text-[11px] text-nexus-amber mt-2';
          incMetaEl.textContent = `${degradedCount} degraded ${degradedCount === 1 ? 'service' : 'services'} monitored`;
        } else {
          incEl.className = 'font-display font-bold text-2xl sm:text-3xl text-nexus-accent tabular-nums mt-2';
          incMetaEl.className = 'text-[11px] text-nexus-accent mt-2';
          incMetaEl.textContent = 'All services healthy';
        }

        const metaEl = document.getElementById('infraHealthMeta');
        if (metaEl) {
          const dotColor = infraAutoCheckEnabled ? 'bg-nexus-accent animate-pulse' : 'bg-slate-500';
          metaEl.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${dotColor}"></span><span>Simulated cluster check: ${infraLastCheckAt.toLocaleTimeString()} · Probe #${infraCheckCycle}</span>`;
        }
      }

      function renderInfraAvailability() {
        const total = infraServices.length;
        const healthyCount = infraServices.filter((s) => s.status === 'Healthy').length;
        const degradedCount = infraServices.filter((s) => s.status === 'Degraded').length;
        const downCount = infraServices.filter((s) => s.status === 'Down').length;
        const activeNodes = infraServices.reduce((sum, s) => sum + s.activeNodes, 0);
        const totalNodes = infraServices.reduce((sum, s) => sum + s.totalNodes, 0);
        const nodeAvailPct = totalNodes ? (activeNodes / totalNodes) * 100 : 0;

        const pctOf = (n) => total ? `${Math.round((n / total) * 100)}% of services` : '0% of services';

        const hCountEl = document.getElementById('infraAvailHealthyCount');
        if (hCountEl) hCountEl.textContent = healthyCount;
        const hPctEl = document.getElementById('infraAvailHealthyPct');
        if (hPctEl) hPctEl.textContent = pctOf(healthyCount);

        const dCountEl = document.getElementById('infraAvailDegradedCount');
        if (dCountEl) dCountEl.textContent = degradedCount;
        const dPctEl = document.getElementById('infraAvailDegradedPct');
        if (dPctEl) dPctEl.textContent = pctOf(degradedCount);

        const uCountEl = document.getElementById('infraAvailDownCount');
        if (uCountEl) uCountEl.textContent = downCount;
        const uPctEl = document.getElementById('infraAvailDownPct');
        if (uPctEl) uPctEl.textContent = pctOf(downCount);

        const badgeEl = document.getElementById('infraAvailOverallBadge');
        if (badgeEl) {
          const state = downCount > 0
            ? { label: `Service Outage · ${nodeAvailPct.toFixed(1)}%`, cls: 'bg-rose-500/15 text-nexus-danger border-rose-500/30', dot: 'bg-nexus-danger' }
            : (degradedCount > 0
              ? { label: `Partial Degradation · ${nodeAvailPct.toFixed(1)}%`, cls: 'bg-amber-500/15 text-nexus-amber border-amber-500/30', dot: 'bg-nexus-amber' }
              : { label: `Full Availability · ${nodeAvailPct.toFixed(1)}%`, cls: 'bg-emerald-500/15 text-nexus-accent border-emerald-500/30', dot: 'bg-nexus-accent' });
          badgeEl.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${state.cls}"><span class="w-1.5 h-1.5 rounded-full ${state.dot}"></span>${state.label}</span>`;
        }

        const nodeSumEl = document.getElementById('infraAvailNodeSummary');
        if (nodeSumEl) {
          nodeSumEl.textContent = `${activeNodes} / ${totalNodes} nodes online (${nodeAvailPct.toFixed(1)}%)`;
        }

        const nodeBarEl = document.getElementById('infraAvailNodeBar');
        if (nodeBarEl) {
          nodeBarEl.style.width = `${nodeAvailPct.toFixed(1)}%`;
          nodeBarEl.className = `h-full rounded-full transition-all duration-300 ${downCount > 0 || nodeAvailPct < 85 ? 'bg-nexus-danger' : (degradedCount > 0 ? 'bg-nexus-amber' : 'bg-nexus-accent')}`;
        }

        const regContainer = document.getElementById('infraRegionalAvailability');
        if (regContainer) {
          const activeFilter = document.getElementById('infraRegionFilter').value;
          const regions = Array.from(new Set(infraServices.map((s) => s.region)));
          regContainer.innerHTML = regions.map((reg) => {
            const list = infraServices.filter((s) => s.region === reg);
            const rActive = list.reduce((sum, s) => sum + s.activeNodes, 0);
            const rTotal = list.reduce((sum, s) => sum + s.totalNodes, 0);
            const rPct = rTotal ? (rActive / rTotal) * 100 : 0;
            const hasDown = list.some((s) => s.status === 'Down');
            const hasDegraded = list.some((s) => s.status === 'Degraded');
            const st = hasDown
              ? { label: 'Outage', cls: 'text-nexus-danger', dot: 'bg-nexus-danger', bar: 'bg-nexus-danger' }
              : (hasDegraded
                ? { label: 'Partial', cls: 'text-nexus-amber', dot: 'bg-nexus-amber', bar: 'bg-nexus-amber' }
                : { label: 'Available', cls: 'text-nexus-accent', dot: 'bg-nexus-accent', bar: 'bg-nexus-accent' });
            const isSelected = activeFilter === reg;
            return `
              <button
                type="button"
                data-avail-region="${reg}"
                aria-pressed="${isSelected}"
                class="p-3 rounded-xl border text-left transition ${isSelected ? 'bg-nexus-accent/10 border-nexus-accent/50' : 'bg-nexus-raised hover:bg-[#1a2535] border-nexus-border'}"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-bold text-nexus-text">${reg}</span>
                  <span class="inline-flex items-center gap-1 text-[10px] font-semibold ${st.cls}">
                    <span class="w-1.5 h-1.5 rounded-full ${st.dot}"></span>${st.label}
                  </span>
                </div>
                <div class="flex items-baseline justify-between gap-2 mt-1.5">
                  <strong class="font-display text-sm font-bold text-nexus-text tabular-nums">${rPct.toFixed(1)}%</strong>
                  <span class="text-[10px] font-mono text-nexus-muted tabular-nums">${rActive}/${rTotal} nodes</span>
                </div>
                <div class="h-1 mt-2 rounded-full bg-nexus-bg overflow-hidden">
                  <div class="h-full rounded-full transition-all duration-300 ${st.bar}" style="width:${rPct.toFixed(1)}%"></div>
                </div>
              </button>`;
          }).join('');
        }
      }

      function renderInfraDetails() {
        const s = infraServices.find((item) => item.id === selectedInfraServiceId) || infraServices[0];
        if (!s) return;
        selectedInfraServiceId = s.id;

        const avail = getInfraServiceAvailability(s);
        const rtMeta = getLatencyThresholdMeta(s.latencyMs);
        const errMeta = getErrorRateThresholdMeta(s.errorRatePct);

        document.getElementById('infraDetailName').textContent = s.name;
        document.getElementById('infraDetailStatus').innerHTML = infraStatusBadge(s.status);
        document.getElementById('infraDetailId').textContent = s.id;
        document.getElementById('infraDetailRegion').textContent = `${s.region} · ${s.zone}`;
        document.getElementById('infraDetailEndpoint').textContent = s.endpoint;
        document.getElementById('infraDetailNodes').textContent = `${s.activeNodes} / ${s.totalNodes} active · ${avail.pct.toFixed(1)}% (${avail.label})`;
        document.getElementById('infraDetailChecked').textContent = s.lastChecked.toLocaleTimeString();

        const latEl = document.getElementById('infraDetailLatency');
        latEl.textContent = `${s.latencyMs} ms`;
        latEl.className = `block font-display text-lg font-bold tabular-nums mt-1 ${rtMeta.textCls}`;

        const uptimeEl = document.getElementById('infraDetailUptime');
        uptimeEl.textContent = `${s.uptimePct.toFixed(2)}%`;
        uptimeEl.className = `block font-display text-lg font-bold tabular-nums mt-1 ${s.uptimePct < s.slaTarget || s.status === 'Down' ? 'text-nexus-danger' : 'text-nexus-accent'}`;

        const errEl = document.getElementById('infraDetailErrorRate');
        errEl.textContent = `${s.errorRatePct.toFixed(2)}%`;
        errEl.className = `block font-display text-lg font-bold tabular-nums mt-1 ${errMeta.textCls}`;

        document.getElementById('infraDetailProbes').textContent = `#${s.checkCount}`;

        document.getElementById('infraDetailCpu').textContent = `${s.cpuPct}%`;
        const cpuBar = document.getElementById('infraDetailCpuBar');
        cpuBar.style.width = `${s.cpuPct}%`;
        cpuBar.className = `h-full rounded-full transition-all duration-300 ${s.cpuPct >= 80 ? 'bg-nexus-amber' : 'bg-nexus-blue'}`;

        document.getElementById('infraDetailMem').textContent = `${s.memPct}%`;
        const memBar = document.getElementById('infraDetailMemBar');
        memBar.style.width = `${s.memPct}%`;
        memBar.className = `h-full rounded-full transition-all duration-300 ${s.memPct >= 80 ? 'bg-nexus-amber' : 'bg-nexus-accent'}`;

        const stageDefs = [
          { key: 'Healthy', desc: '<150 ms · <1% err · all nodes', activeCls: 'border-emerald-500/50 bg-emerald-500/15 text-nexus-accent', dot: 'bg-nexus-accent' },
          { key: 'Degraded', desc: '150–319 ms · 1–5% err / reduced nodes', activeCls: 'border-amber-500/50 bg-amber-500/15 text-nexus-amber', dot: 'bg-nexus-amber' },
          { key: 'Down', desc: '≥320 ms · ≥5% err / 0 nodes', activeCls: 'border-rose-500/50 bg-rose-500/15 text-nexus-danger', dot: 'bg-nexus-danger' }
        ];

        document.getElementById('infraLifecycleStages').innerHTML = stageDefs.map((st) => {
          const isCurrent = s.status === st.key;
          return `
            <div class="rounded-xl border px-3 py-2.5 transition ${isCurrent ? st.activeCls : 'border-nexus-border bg-nexus-raised/40 text-nexus-muted opacity-65'}">
              <div class="flex items-center justify-between gap-1.5">
                <span class="inline-flex items-center gap-1.5 text-xs font-bold">
                  <span class="w-2 h-2 rounded-full ${isCurrent ? st.dot : 'bg-slate-600'}"></span>
                  ${st.key}
                </span>
                ${isCurrent ? '<span class="text-[9px] font-bold uppercase tracking-wider">Active</span>' : ''}
              </div>
              <div class="text-[10px] mt-1 opacity-85">${st.desc}</div>
            </div>`;
        }).join('');

        document.getElementById('infraTransitionCount').textContent = `${s.statusHistory.length} ${s.statusHistory.length === 1 ? 'event' : 'events'}`;
        document.getElementById('infraLifecycleHistory').innerHTML = s.statusHistory.slice(0, 4).map((ev) => `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-1.5 border-b border-nexus-border/50 last:border-b-0">
            <div class="flex items-center flex-wrap gap-1.5">
              <span class="font-mono text-[10px] text-nexus-muted tabular-nums">${ev.at.toLocaleTimeString()}</span>
              <span class="text-nexus-muted">${ev.from}</span>
              <span class="text-nexus-muted">→</span>
              ${infraStatusBadge(ev.to)}
            </div>
            <span class="text-[11px] text-nexus-muted">${ev.reason}</span>
          </div>`).join('');

        // Uptime Monitoring Section
        const sla = getInfraSlaStatus(s);
        const slaBadgeEl = document.getElementById('infraDetailSlaBadge');
        if (slaBadgeEl) {
          slaBadgeEl.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${sla.cls}"><span class="w-1.5 h-1.5 rounded-full ${sla.dot}"></span>${sla.label}</span>`;
        }

        const durEl = document.getElementById('infraDetailUptimeDuration');
        if (durEl) {
          durEl.textContent = s.status === 'Down' ? '0m 00s (Offline)' : formatUptimeDuration(s.uptimeSeconds);
          durEl.className = `block font-mono text-xs sm:text-sm font-bold tabular-nums mt-1 ${s.status === 'Down' ? 'text-nexus-danger' : 'text-nexus-accent'}`;
        }

        const slaTargetEl = document.getElementById('infraDetailSlaTarget');
        if (slaTargetEl) slaTargetEl.textContent = `${s.slaTarget.toFixed(2)}%`;

        const downtimeEl = document.getElementById('infraDetailDowntime');
        if (downtimeEl) {
          downtimeEl.textContent = formatDowntimeDuration(s.downtimeMinutes30d);
          downtimeEl.className = `block font-display text-sm sm:text-base font-bold tabular-nums mt-1 ${s.downtimeMinutes30d >= 30 ? 'text-nexus-danger' : (s.downtimeMinutes30d > 10 ? 'text-nexus-amber' : 'text-nexus-text')}`;
        }

        const healthyCount = s.uptimeHistory.filter((item) => item.status === 'Healthy').length;
        const healthyWindowPct = s.uptimeHistory.length ? Math.round((healthyCount / s.uptimeHistory.length) * 100) : 0;
        const ratioEl = document.getElementById('infraDetailHealthyRatio');
        if (ratioEl) ratioEl.textContent = `${healthyCount} / ${s.uptimeHistory.length} (${healthyWindowPct}%)`;

        const stripEl = document.getElementById('infraUptimeHistoryStrip');
        if (stripEl) {
          stripEl.innerHTML = s.uptimeHistory.map((pt, idx) => {
            const barCls = pt.status === 'Down'
              ? 'bg-nexus-danger h-3.5'
              : (pt.status === 'Degraded' ? 'bg-nexus-amber h-5' : 'bg-nexus-accent h-8');
            return `<button type="button" data-bar-idx="${idx}" title="#${idx + 1} · ${pt.at.toLocaleTimeString()} · ${pt.status} (${pt.latencyMs} ms, ${pt.errorRatePct.toFixed(2)}% err)" aria-label="Probe ${idx + 1}: ${pt.status}, ${pt.latencyMs} ms, ${pt.errorRatePct.toFixed(2)}% error rate at ${pt.at.toLocaleTimeString()}" class="w-full rounded-sm opacity-85 hover:opacity-100 transition ${barCls}"></button>`;
          }).join('');
        }

        const stripMetaEl = document.getElementById('infraUptimeStripMeta');
        if (stripMetaEl) {
          const latest = s.uptimeHistory[s.uptimeHistory.length - 1];
          stripMetaEl.textContent = latest
            ? `Latest: ${latest.at.toLocaleTimeString()} · ${latest.status} (${latest.latencyMs} ms)`
            : 'Tap any bar to inspect interval';
        }

        // Response Time Monitoring Section
        const rtStats = getInfraLatencyStats(s);
        const rtBadgeEl = document.getElementById('infraDetailRtBadge');
        if (rtBadgeEl) {
          rtBadgeEl.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${rtMeta.cls}"><span class="w-1.5 h-1.5 rounded-full ${rtMeta.dot}"></span>${rtMeta.label}</span>`;
        }

        const rtCurrentEl = document.getElementById('infraDetailRtCurrent');
        if (rtCurrentEl) {
          rtCurrentEl.textContent = `${s.latencyMs} ms`;
          rtCurrentEl.className = `block font-display text-sm sm:text-base font-bold tabular-nums mt-1 ${rtMeta.textCls}`;
        }

        const rtDeltaEl = document.getElementById('infraDetailRtDelta');
        if (rtDeltaEl) {
          const sign = rtStats.delta > 0 ? '+' : '';
          rtDeltaEl.textContent = `${sign}${rtStats.delta} ms vs ${s.baseLatency} ms base`;
          rtDeltaEl.className = `block text-[10px] font-mono tabular-nums mt-0.5 ${rtStats.delta >= 40 ? 'text-nexus-amber' : (rtStats.delta <= 0 ? 'text-nexus-accent' : 'text-nexus-muted')}`;
        }

        const rtAvgEl = document.getElementById('infraDetailRtAvg');
        if (rtAvgEl) rtAvgEl.textContent = `${rtStats.avg} ms`;

        const rtP95El = document.getElementById('infraDetailRtP95');
        if (rtP95El) {
          const p95Meta = getLatencyThresholdMeta(rtStats.p95);
          rtP95El.textContent = `${rtStats.p95} ms`;
          rtP95El.className = `block font-display text-sm sm:text-base font-bold tabular-nums mt-1 ${p95Meta.textCls}`;
        }

        const rtRangeEl = document.getElementById('infraDetailRtRange');
        if (rtRangeEl) rtRangeEl.textContent = `${rtStats.min} / ${rtStats.peak} ms`;

        const rtChartEl = document.getElementById('infraResponseTimeChart');
        if (rtChartEl) {
          const maxScale = Math.max(220, rtStats.peak);
          const warnBottomPct = Math.min(92, Math.round((150 / maxScale) * 100));
          const warnLine = `<div class="pointer-events-none absolute inset-x-0 border-t border-dashed border-amber-500/45" style="bottom:${warnBottomPct}%"><span class="absolute right-0 -top-3.5 text-[9px] font-mono text-nexus-amber/80 bg-nexus-panel/80 px-1 rounded">150ms</span></div>`;
          const barsHtml = s.uptimeHistory.map((pt, idx) => {
            const ptMeta = getLatencyThresholdMeta(pt.latencyMs);
            const hPct = Math.max(8, Math.min(100, Math.round((pt.latencyMs / maxScale) * 100)));
            return `<button type="button" data-rt-idx="${idx}" title="#${idx + 1} · ${pt.at.toLocaleTimeString()} · ${pt.latencyMs} ms (${ptMeta.short})" aria-label="Probe ${idx + 1}: ${pt.latencyMs} ms (${ptMeta.short}) at ${pt.at.toLocaleTimeString()}" class="relative z-10 flex-1 min-w-0 rounded-t-sm opacity-85 hover:opacity-100 transition ${ptMeta.barCls}" style="height:${hPct}%"></button>`;
          }).join('');
          rtChartEl.innerHTML = warnLine + barsHtml;
        }

        const rtChartMetaEl = document.getElementById('infraRtChartMeta');
        if (rtChartMetaEl) {
          const latest = s.uptimeHistory[s.uptimeHistory.length - 1];
          rtChartMetaEl.textContent = latest
            ? `Latest: ${latest.at.toLocaleTimeString()} · ${latest.latencyMs} ms (${getLatencyThresholdMeta(latest.latencyMs).short})`
            : 'Tap any bar to inspect latency';
        }

        // Error Rate Monitoring Section
        const errStats = getInfraErrorStats(s);
        const errBadgeEl = document.getElementById('infraDetailErrBadge');
        if (errBadgeEl) {
          errBadgeEl.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${errMeta.cls}"><span class="w-1.5 h-1.5 rounded-full ${errMeta.dot}"></span>${errMeta.label}</span>`;
        }

        const errCurEl = document.getElementById('infraDetailErrCurrent');
        if (errCurEl) {
          errCurEl.textContent = `${s.errorRatePct.toFixed(2)}%`;
          errCurEl.className = `block font-display text-sm sm:text-base font-bold tabular-nums mt-1 ${errMeta.textCls}`;
        }

        const errDeltaEl = document.getElementById('infraDetailErrDelta');
        if (errDeltaEl) {
          const sign = errStats.delta > 0 ? '+' : '';
          errDeltaEl.textContent = `${sign}${errStats.delta.toFixed(2)} pp vs avg`;
          errDeltaEl.className = `block text-[10px] font-mono tabular-nums mt-0.5 ${errStats.delta > 0.5 ? 'text-nexus-amber' : (errStats.delta <= 0 ? 'text-nexus-accent' : 'text-nexus-muted')}`;
        }

        const errAvgEl = document.getElementById('infraDetailErrAvg');
        if (errAvgEl) errAvgEl.textContent = `${errStats.avg.toFixed(2)}%`;

        const errPeakEl = document.getElementById('infraDetailErrPeak');
        if (errPeakEl) {
          const peakMeta = getErrorRateThresholdMeta(errStats.peak);
          errPeakEl.textContent = `${errStats.peak.toFixed(2)}%`;
          errPeakEl.className = `block font-display text-sm sm:text-base font-bold tabular-nums mt-1 ${peakMeta.textCls}`;
        }

        const errSpikesEl = document.getElementById('infraDetailErrSpikes');
        if (errSpikesEl) {
          errSpikesEl.textContent = `${errStats.spikes} / ${errStats.total} probes`;
          errSpikesEl.className = `block font-display text-sm sm:text-base font-bold tabular-nums mt-1 ${errStats.spikes >= 5 ? 'text-nexus-danger' : (errStats.spikes > 0 ? 'text-nexus-amber' : 'text-nexus-accent')}`;
        }

        const errChartEl = document.getElementById('infraErrorRateChart');
        if (errChartEl) {
          const maxErrScale = Math.max(5, errStats.peak);
          const warnErrPct = Math.min(88, Math.max(8, Math.round((1 / maxErrScale) * 100)));
          const warnErrLine = `<div class="pointer-events-none absolute inset-x-0 border-t border-dashed border-amber-500/45" style="bottom:${warnErrPct}%"><span class="absolute right-0 -top-3.5 text-[9px] font-mono text-nexus-amber/80 bg-nexus-panel/80 px-1 rounded">1.0%</span></div>`;
          const errBarsHtml = s.uptimeHistory.map((pt, idx) => {
            const ptMeta = getErrorRateThresholdMeta(pt.errorRatePct);
            const hPct = Math.max(6, Math.min(100, Math.round((pt.errorRatePct / maxErrScale) * 100)));
            return `<button type="button" data-err-idx="${idx}" title="#${idx + 1} · ${pt.at.toLocaleTimeString()} · ${pt.errorRatePct.toFixed(2)}% (${ptMeta.short})" aria-label="Probe ${idx + 1}: ${pt.errorRatePct.toFixed(2)}% error rate (${ptMeta.short}) at ${pt.at.toLocaleTimeString()}" class="relative z-10 flex-1 min-w-0 rounded-t-sm opacity-85 hover:opacity-100 transition ${ptMeta.barCls}" style="height:${hPct}%"></button>`;
          }).join('');
          errChartEl.innerHTML = warnErrLine + errBarsHtml;
        }

        const errChartMetaEl = document.getElementById('infraErrChartMeta');
        if (errChartMetaEl) {
          const latest = s.uptimeHistory[s.uptimeHistory.length - 1];
          errChartMetaEl.textContent = latest
            ? `Latest: ${latest.at.toLocaleTimeString()} · ${latest.errorRatePct.toFixed(2)}% (${getErrorRateThresholdMeta(latest.errorRatePct).short})`
            : 'Tap any bar to inspect error rate';
        }
      }

      function renderInfra() {
        const reg = document.getElementById('infraRegionFilter').value;
        const list = infraServices.filter((s) => reg === 'all' || s.region === reg);
        if (list.length && !list.some((s) => s.id === selectedInfraServiceId)) {
          selectedInfraServiceId = list[0].id;
        }

        document.getElementById('infraTableBody').innerHTML = list.map((s) => {
          const sel = s.id === selectedInfraServiceId
            ? 'bg-nexus-accent/10 border-l-2 border-l-nexus-accent'
            : 'hover:bg-white/[0.02]';
          const sla = getInfraSlaStatus(s);
          const rtMeta = getLatencyThresholdMeta(s.latencyMs);
          const rtStats = getInfraLatencyStats(s);
          const avail = getInfraServiceAvailability(s);
          const errMeta = getErrorRateThresholdMeta(s.errorRatePct);
          const errStats = getInfraErrorStats(s);
          return `
            <tr class="cursor-pointer transition ${sel}" data-service-id="${s.id}" tabindex="0" role="button">
              <td class="px-5 py-3.5">
                <div class="font-semibold text-nexus-text">${s.name}</div>
                <div class="text-[10px] font-mono text-nexus-muted mt-0.5">${s.id} · Checked ${s.lastChecked.toLocaleTimeString()}</div>
              </td>
              <td class="px-5 py-3.5 text-nexus-muted">${s.region}</td>
              <td class="px-5 py-3.5">${infraStatusBadge(s.status)}</td>
              <td class="px-5 py-3.5 tabular-nums">
                <div class="font-semibold ${rtMeta.textCls}">${s.latencyMs} ms</div>
                <div class="text-[10px] font-mono text-nexus-muted mt-0.5">Avg ${rtStats.avg} · P95 ${rtStats.p95} ms</div>
              </td>
              <td class="px-5 py-3.5 tabular-nums">
                <div data-uptime-pct="${s.id}" class="font-semibold ${sla.met ? 'text-nexus-accent' : 'text-nexus-danger'}">${s.uptimePct.toFixed(2)}%</div>
                <div data-uptime-live="${s.id}" class="text-[10px] font-mono ${s.status === 'Down' ? 'text-nexus-danger' : 'text-nexus-muted'} mt-0.5">${s.status === 'Down' ? 'Offline · timer paused' : `Up ${formatUptimeDuration(s.uptimeSeconds)}`}</div>
              </td>
              <td class="px-5 py-3.5 tabular-nums">
                <div class="font-semibold ${avail.textCls}">${avail.pct.toFixed(1)}% · ${avail.label}</div>
                <div class="text-[10px] font-mono text-nexus-muted mt-0.5">${s.activeNodes} / ${s.totalNodes} nodes</div>
              </td>
              <td class="px-5 py-3.5 tabular-nums">
                <div class="font-semibold ${errMeta.textCls}">${s.errorRatePct.toFixed(2)}%</div>
                <div class="text-[10px] font-mono text-nexus-muted mt-0.5">Avg ${errStats.avg.toFixed(2)}% · ${errMeta.short}</div>
              </td>
            </tr>`;
        }).join('');
        updateInfraKPIs();
        renderInfraAvailability();
        renderInfraDetails();
      }

      function tickInfraUptime() {
        const now = new Date();
        infraServices.forEach((s) => accrueInfraElapsedTime(s, now));

        infraServices.forEach((s) => {
          const sla = getInfraSlaStatus(s);
          const pctCell = document.querySelector(`[data-uptime-pct="${s.id}"]`);
          if (pctCell) {
            pctCell.textContent = `${s.uptimePct.toFixed(2)}%`;
            pctCell.className = `font-semibold ${sla.met ? 'text-nexus-accent' : 'text-nexus-danger'}`;
          }
          const liveCell = document.querySelector(`[data-uptime-live="${s.id}"]`);
          if (liveCell) {
            liveCell.textContent = s.status === 'Down'
              ? 'Offline · timer paused'
              : `Up ${formatUptimeDuration(s.uptimeSeconds)}`;
          }
        });

        const avgUptime = infraServices.reduce((sum, s) => sum + s.uptimePct, 0) / infraServices.length;
        const clusterUptimeEl = document.getElementById('infraClusterUptime');
        if (clusterUptimeEl) clusterUptimeEl.textContent = `${avgUptime.toFixed(2)}%`;

        const selected = infraServices.find((item) => item.id === selectedInfraServiceId);
        if (selected) {
          const detailDurEl = document.getElementById('infraDetailUptimeDuration');
          if (detailDurEl) {
            detailDurEl.textContent = selected.status === 'Down'
              ? '0m 00s (Offline)'
              : formatUptimeDuration(selected.uptimeSeconds);
          }
          const detailDownEl = document.getElementById('infraDetailDowntime');
          if (detailDownEl) {
            detailDownEl.textContent = formatDowntimeDuration(selected.downtimeMinutes30d);
            detailDownEl.className = `block font-display text-sm sm:text-base font-bold tabular-nums mt-1 ${selected.downtimeMinutes30d >= 30 ? 'text-nexus-danger' : (selected.downtimeMinutes30d > 10 ? 'text-nexus-amber' : 'text-nexus-text')}`;
          }
          const detailUpEl = document.getElementById('infraDetailUptime');
          if (detailUpEl) {
            detailUpEl.textContent = `${selected.uptimePct.toFixed(2)}%`;
            detailUpEl.className = `block font-display text-lg font-bold tabular-nums mt-1 ${selected.uptimePct < selected.slaTarget || selected.status === 'Down' ? 'text-nexus-danger' : 'text-nexus-accent'}`;
          }
        }
      }

      function runInfraHealthChecks(isManual = false) {
        const now = new Date();
        infraCheckCycle += 1;
        infraLastCheckAt = now;
        infraServices.forEach((s) => probeInfraService(s, now));
        renderInfra();

        if (isManual) {
          showToast(`Health check #${infraCheckCycle} completed (${infraServices.length} services)`);
        }
      }

      function syncInfraAutoCheck() {
        clearInterval(infraAutoCheckTimer);
        const btn = document.getElementById('infraAutoCheckBtn');
        if (btn) {
          btn.setAttribute('aria-pressed', String(infraAutoCheckEnabled));
          if (infraAutoCheckEnabled) {
            btn.className = 'h-10 px-3.5 rounded-xl bg-[#14251f] border border-[#28453b] text-nexus-accent font-semibold text-xs inline-flex items-center gap-2 transition';
            btn.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-nexus-accent"></span>Auto-Check: ON (10s)';
          } else {
            btn.className = 'h-10 px-3.5 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-muted font-semibold text-xs inline-flex items-center gap-2 transition';
            btn.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-slate-500"></span>Auto-Check: PAUSED';
          }
        }
        if (infraAutoCheckEnabled) {
          infraAutoCheckTimer = setInterval(() => {
            if (!document.hidden) runInfraHealthChecks(false);
          }, 10000);
        }
        updateInfraKPIs();
      }

      const infraTableBodyEl = document.getElementById('infraTableBody');
      infraTableBodyEl.addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-service-id]');
        if (!row) return;
        selectedInfraServiceId = row.dataset.serviceId;
        renderInfra();
      });
      infraTableBodyEl.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const row = e.target.closest('tr[data-service-id]');
        if (!row) return;
        e.preventDefault();
        selectedInfraServiceId = row.dataset.serviceId;
        renderInfra();
      });

      const infraRegionalEl = document.getElementById('infraRegionalAvailability');
      if (infraRegionalEl) {
        infraRegionalEl.addEventListener('click', (e) => {
          const btn = e.target.closest('button[data-avail-region]');
          if (!btn) return;
          const filterEl = document.getElementById('infraRegionFilter');
          const reg = btn.dataset.availRegion;
          filterEl.value = filterEl.value === reg ? 'all' : reg;
          renderInfra();
        });
      }

      const infraStripEl = document.getElementById('infraUptimeHistoryStrip');
      if (infraStripEl) {
        const showStripPoint = (e) => {
          const bar = e.target.closest('button[data-bar-idx]');
          if (!bar) return;
          const s = infraServices.find((item) => item.id === selectedInfraServiceId);
          const idx = Number(bar.dataset.barIdx);
          const pt = s && s.uptimeHistory[idx];
          const stripMetaEl = document.getElementById('infraUptimeStripMeta');
          if (pt && stripMetaEl) {
            stripMetaEl.textContent = `Interval #${idx + 1} · ${pt.at.toLocaleTimeString()} · ${pt.status} (${pt.latencyMs} ms · ${pt.errorRatePct.toFixed(2)}% err)`;
          }
        };
        infraStripEl.addEventListener('click', showStripPoint);
        infraStripEl.addEventListener('mouseover', showStripPoint);
        infraStripEl.addEventListener('focusin', showStripPoint);
      }

      const infraRtChartEl = document.getElementById('infraResponseTimeChart');
      if (infraRtChartEl) {
        const showRtPoint = (e) => {
          const bar = e.target.closest('button[data-rt-idx]');
          if (!bar) return;
          const s = infraServices.find((item) => item.id === selectedInfraServiceId);
          const idx = Number(bar.dataset.rtIdx);
          const pt = s && s.uptimeHistory[idx];
          const rtMetaEl = document.getElementById('infraRtChartMeta');
          if (pt && rtMetaEl) {
            rtMetaEl.textContent = `Interval #${idx + 1} · ${pt.at.toLocaleTimeString()} · ${pt.latencyMs} ms (${getLatencyThresholdMeta(pt.latencyMs).short})`;
          }
        };
        infraRtChartEl.addEventListener('click', showRtPoint);
        infraRtChartEl.addEventListener('mouseover', showRtPoint);
        infraRtChartEl.addEventListener('focusin', showRtPoint);
      }

      const infraErrChartEl = document.getElementById('infraErrorRateChart');
      if (infraErrChartEl) {
        const showErrPoint = (e) => {
          const bar = e.target.closest('button[data-err-idx]');
          if (!bar) return;
          const s = infraServices.find((item) => item.id === selectedInfraServiceId);
          const idx = Number(bar.dataset.errIdx);
          const pt = s && s.uptimeHistory[idx];
          const errMetaEl = document.getElementById('infraErrChartMeta');
          if (pt && errMetaEl) {
            errMetaEl.textContent = `Interval #${idx + 1} · ${pt.at.toLocaleTimeString()} · ${pt.errorRatePct.toFixed(2)}% (${getErrorRateThresholdMeta(pt.errorRatePct).short})`;
          }
        };
        infraErrChartEl.addEventListener('click', showErrPoint);
        infraErrChartEl.addEventListener('mouseover', showErrPoint);
        infraErrChartEl.addEventListener('focusin', showErrPoint);
      }

      document.getElementById('infraProbeSingleBtn').addEventListener('click', () => {
        const s = infraServices.find((item) => item.id === selectedInfraServiceId);
        if (!s) return;
        const now = new Date();
        probeInfraService(s, now);
        renderInfra();
        showToast(`Probed ${s.name}: ${s.status} (${s.latencyMs} ms · ${s.errorRatePct.toFixed(2)}% err)`);
      });

      document.getElementById('infraLifecycleControls').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-target-status]');
        if (!btn) return;
        transitionInfraService(btn.dataset.targetStatus);
      });

      document.getElementById('infraRegionFilter').addEventListener('change', renderInfra);
      document.getElementById('infraRunCheckBtn').addEventListener('click', () => {
        const btn = document.getElementById('infraRunCheckBtn');
        btn.disabled = true;
        btn.textContent = 'Checking...';
        runInfraHealthChecks(true);
        setTimeout(() => {
          btn.disabled = false;
          btn.textContent = '↻ Run Health Check';
        }, 250);
      });
      document.getElementById('infraAutoCheckBtn').addEventListener('click', () => {
        infraAutoCheckEnabled = !infraAutoCheckEnabled;
        syncInfraAutoCheck();
        showToast(infraAutoCheckEnabled ? 'Auto health checks resumed (every 10s)' : 'Auto health checks paused');
      });

      renderInfra();
      syncInfraAutoCheck();
      setInterval(tickInfraUptime, 1000);


      // -------------------------------------------------------------------
      // 5B. INCIDENT MANAGEMENT MODULE (ALL 7 CAPABILITIES)
      // -------------------------------------------------------------------
      const INC_WORKFLOW_STEPS = ['Open', 'Investigating', 'Identified', 'Resolved'];
      const escInc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[ch]));

      const fmtIncDateTime = (d) => d
        ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(d)
        : '—';

      const incNowMs = Date.now();
      let incSeqCounter = 1005;

      const infraIncidents = [
        {
          id: 'INC-1004',
          title: 'Elevated query latency on Analytics Engine APAC',
          description: 'Read replica saturation in Singapore zone caused p95 query latency to exceed 180 ms and 1 node to drop offline. Traffic rerouting and auto-scaling are underway.',
          severity: 'Critical',
          status: 'Investigating',
          serviceId: 'SVC-ANL-03',
          createdAt: new Date(incNowMs - 24 * 60000),
          updatedAt: new Date(incNowMs - 8 * 60000),
          resolvedAt: null,
          timeline: [
            { type: 'created', label: 'Incident Created', detail: 'Automated health alert triggered (184 ms latency, 11/12 active nodes).', at: new Date(incNowMs - 24 * 60000) },
            { type: 'status', label: 'Open → Investigating', detail: 'On-call SRE acknowledged alert and began Singapore read-replica diagnostics.', at: new Date(incNowMs - 18 * 60000) },
            { type: 'note', label: 'Investigation Update', detail: 'Auto-scaling initiated for two additional read replicas; partial traffic shifted to backup pool.', at: new Date(incNowMs - 8 * 60000) }
          ]
        },
        {
          id: 'INC-1003',
          title: 'Intermittent spike in ingestion queue lag (US-West)',
          description: 'Batch ingestion workers experienced brief backlog growth during peak telemetry flush window. Root cause traced to worker memory ceiling.',
          severity: 'High',
          status: 'Identified',
          serviceId: 'SVC-PIP-05',
          createdAt: new Date(incNowMs - 95 * 60000),
          updatedAt: new Date(incNowMs - 32 * 60000),
          resolvedAt: null,
          timeline: [
            { type: 'created', label: 'Incident Created', detail: 'Queue lag threshold crossed 45s on US-West ingestion pipeline.', at: new Date(incNowMs - 95 * 60000) },
            { type: 'status', label: 'Open → Investigating', detail: 'Telemetry team inspected partition throughput and consumer memory metrics.', at: new Date(incNowMs - 70 * 60000) },
            { type: 'status', label: 'Investigating → Identified', detail: 'Root cause identified: memory limit throttling batch worker concurrency; patch queued.', at: new Date(incNowMs - 32 * 60000) }
          ]
        },
        {
          id: 'INC-1002',
          title: 'Transient gateway rate-limit counter drift',
          description: 'Short-lived Redis sync delay caused minor rate-limit header drift on secondary US-East gateway pods without dropping valid traffic.',
          severity: 'Medium',
          status: 'Open',
          serviceId: 'SVC-GW-02',
          createdAt: new Date(incNowMs - 140 * 60000),
          updatedAt: new Date(incNowMs - 140 * 60000),
          resolvedAt: null,
          timeline: [
            { type: 'created', label: 'Incident Created', detail: 'Detected minor quota counter sync delay across US-East edge pods.', at: new Date(incNowMs - 140 * 60000) }
          ]
        },
        {
          id: 'INC-1001',
          title: 'Scheduled TLS certificate rotation verification',
          description: 'Zero-downtime TLS certificate rotation across 12 global edge PoPs completed with brief synthetic probe jitter during reload.',
          severity: 'Low',
          status: 'Resolved',
          serviceId: 'SVC-EDG-06',
          createdAt: new Date(incNowMs - 22 * 3600000),
          updatedAt: new Date(incNowMs - 20 * 3600000),
          resolvedAt: new Date(incNowMs - 20 * 3600000),
          timeline: [
            { type: 'created', label: 'Incident Created', detail: 'Logged synthetic handshake jitter during TLS rotation rollout.', at: new Date(incNowMs - 22 * 3600000) },
            { type: 'status', label: 'Open → Investigating', detail: 'Verified handshake metrics across EU, US, and APAC edge nodes.', at: new Date(incNowMs - 21.5 * 3600000) },
            { type: 'status', label: 'Investigating → Identified', detail: 'Confirmed expected 2-second certificate cache refresh behavior.', at: new Date(incNowMs - 21 * 3600000) },
            { type: 'status', label: 'Identified → Resolved', detail: 'Zero-downtime rotation verified healthy across all 36 global edge nodes.', at: new Date(incNowMs - 20 * 3600000) }
          ]
        }
      ];

      let selectedIncidentId = infraIncidents[0].id;
      let incTimelineExpanded = false;

      const INC_STORAGE_KEY = 'nexusCoreInfraIncidents_v1';

      function getAllowedNextIncStatus(currentStatus) {
        const idx = INC_WORKFLOW_STEPS.indexOf(currentStatus);
        if (idx === -1) return 'Open';
        return idx < INC_WORKFLOW_STEPS.length - 1 ? INC_WORKFLOW_STEPS[idx + 1] : 'Open';
      }

      function isStrictIncTransitionAllowed(currentStatus, targetStatus) {
        return targetStatus === getAllowedNextIncStatus(currentStatus);
      }

      function saveIncidentsToStorage() {
        try {
          localStorage.setItem(INC_STORAGE_KEY, JSON.stringify({
            seq: incSeqCounter,
            incidents: infraIncidents
          }));
        } catch (err) {
          // Ignore storage write errors
        }
      }

      function loadIncidentsFromStorage() {
        try {
          const raw = localStorage.getItem(INC_STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (!parsed || !Array.isArray(parsed.incidents)) return;
          const toDate = (v) => {
            if (!v) return null;
            const d = new Date(v);
            return Number.isNaN(d.getTime()) ? null : d;
          };
          const validSevs = ['Critical', 'High', 'Medium', 'Low'];
          const restored = parsed.incidents
            .filter((item) => item && item.id && item.title)
            .map((item) => ({
              id: String(item.id),
              title: String(item.title),
              description: String(item.description || ''),
              severity: validSevs.includes(item.severity) ? item.severity : 'Medium',
              status: INC_WORKFLOW_STEPS.includes(item.status) ? item.status : 'Open',
              serviceId: String(item.serviceId || infraServices[0].id),
              createdAt: toDate(item.createdAt) || new Date(),
              updatedAt: toDate(item.updatedAt) || new Date(),
              resolvedAt: item.status === 'Resolved' ? (toDate(item.resolvedAt) || new Date()) : null,
              timeline: Array.isArray(item.timeline)
                ? item.timeline.map((ev) => ({
                    type: String(ev.type || 'note'),
                    label: String(ev.label || 'Update'),
                    detail: String(ev.detail || ''),
                    at: toDate(ev.at) || new Date()
                  }))
                : []
            }));
          infraIncidents.splice(0, infraIncidents.length, ...restored);
          const maxNum = infraIncidents.reduce((mx, item) => {
            const m = String(item.id).match(/(\d+)$/);
            return m ? Math.max(mx, Number(m[1])) : mx;
          }, 1000);
          incSeqCounter = Math.max(Number(parsed.seq) || 1005, maxNum + 1);
          selectedIncidentId = infraIncidents[0] ? infraIncidents[0].id : null;
        } catch (err) {
          // Ignore storage read errors
        }
      }

      const defaultIncidentsSnapshot = JSON.stringify(infraIncidents);
      loadIncidentsFromStorage();

      function resetIncidentData() {
        try { localStorage.removeItem(INC_STORAGE_KEY); } catch (err) {}
        const fresh = JSON.parse(defaultIncidentsSnapshot).map((item) => ({
          ...item,
          createdAt: new Date(item.createdAt),
          updatedAt: new Date(item.updatedAt),
          resolvedAt: item.resolvedAt ? new Date(item.resolvedAt) : null,
          timeline: item.timeline.map((ev) => ({ ...ev, at: new Date(ev.at) }))
        }));
        infraIncidents.splice(0, infraIncidents.length, ...fresh);
        incSeqCounter = 1005;
        selectedIncidentId = infraIncidents[0] ? infraIncidents[0].id : null;
        incTimelineExpanded = false;
        document.getElementById('incSearchInput').value = '';
        document.getElementById('incSeverityFilter').value = 'all';
        document.getElementById('incStatusFilter').value = 'all';
        document.getElementById('incServiceFilter').value = 'all';
        renderIncidents();
        showToast('Incident data reset');
      }

      function getIncServiceLabel(serviceId) {
        const svc = infraServices.find((item) => item.id === serviceId);
        return svc ? `${svc.name} (${svc.id})` : (serviceId || 'Unknown Service');
      }

      function populateIncServiceSelects() {
        const filterEl = document.getElementById('incServiceFilter');
        const formEl = document.getElementById('incServiceInput');
        if (filterEl) {
          filterEl.innerHTML = '<option value="all">All Services</option>' +
            infraServices.map((s) => `<option value="${escInc(s.id)}">${escInc(s.name)}</option>`).join('');
        }
        if (formEl) {
          formEl.innerHTML = infraServices.map((s) => `<option value="${escInc(s.id)}">${escInc(s.name)} (${escInc(s.region)})</option>`).join('');
        }
      }

      function incSeverityBadge(sev) {
        if (sev === 'Critical') {
          return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-500/15 text-nexus-danger border border-rose-500/35">Critical</span>';
        }
        if (sev === 'High') {
          return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/15 text-nexus-amber border border-amber-500/35">High</span>';
        }
        if (sev === 'Medium') {
          return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-500/15 text-nexus-blue border border-blue-500/35">Medium</span>';
        }
        return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-500/15 text-nexus-muted border border-nexus-border">Low</span>';
      }

      function incStatusBadge(st) {
        if (st === 'Open') {
          return '<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-nexus-danger border border-rose-500/30"><span class="w-1.5 h-1.5 rounded-full bg-nexus-danger"></span>Open</span>';
        }
        if (st === 'Investigating') {
          return '<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-nexus-amber border border-amber-500/30"><span class="w-1.5 h-1.5 rounded-full bg-nexus-amber"></span>Investigating</span>';
        }
        if (st === 'Identified') {
          return '<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/15 text-nexus-blue border border-blue-500/30"><span class="w-1.5 h-1.5 rounded-full bg-nexus-blue"></span>Identified</span>';
        }
        return '<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-nexus-accent border border-emerald-500/30"><span class="w-1.5 h-1.5 rounded-full bg-nexus-accent"></span>Resolved</span>';
      }

      function getFilteredIncidents() {
        const q = (document.getElementById('incSearchInput')?.value || '').trim().toLowerCase();
        const sev = document.getElementById('incSeverityFilter')?.value || 'all';
        const st = document.getElementById('incStatusFilter')?.value || 'all';
        const svc = document.getElementById('incServiceFilter')?.value || 'all';

        return infraIncidents.filter((inc) => {
          const svcLabel = getIncServiceLabel(inc.serviceId).toLowerCase();
          const matchQ = !q || `${inc.id} ${inc.title} ${inc.description} ${svcLabel}`.toLowerCase().includes(q);
          const matchSev = sev === 'all' || inc.severity === sev;
          const matchSt = st === 'all' || inc.status === st;
          const matchSvc = svc === 'all' || inc.serviceId === svc;
          return matchQ && matchSev && matchSt && matchSvc;
        });
      }

      function renderIncidentKPIs() {
        const total = infraIncidents.length;
        const active = infraIncidents.filter((i) => i.status !== 'Resolved').length;
        const critActive = infraIncidents.filter((i) => i.status !== 'Resolved' && i.severity === 'Critical').length;
        const resolved = total - active;

        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('incCountTotal', total);
        setTxt('incCountActive', active);
        setTxt('incCountCritical', critActive);
        setTxt('incCountResolved', resolved);
      }

      function renderIncidentDetails(filteredList) {
        const inc = filteredList.find((item) => item.id === selectedIncidentId)
          || filteredList[0]
          || null;

        const editBtn = document.getElementById('incDetailEditBtn');
        const advBtn = document.getElementById('incAdvanceStatusBtn');
        const noteForm = document.getElementById('incNoteForm');
        

        if (!inc) {
          const isFilterEmpty = infraIncidents.length > 0;
          selectedIncidentId = null;
          document.getElementById('incDetailId').textContent = '—';
          document.getElementById('incDetailTitle').textContent = isFilterEmpty ? 'No matching incidents' : 'No incidents recorded';
          document.getElementById('incDetailDescription').textContent = isFilterEmpty
            ? 'No incidents match your current search or filters. Reset filters to inspect existing incidents.'
            : 'Create a new incident to start tracking workflow and timeline events.';
          document.getElementById('incDetailSeverity').innerHTML = '';
          document.getElementById('incDetailStatus').innerHTML = '';
          document.getElementById('incDetailService').textContent = '—';
          document.getElementById('incDetailCreated').textContent = '—';
          document.getElementById('incDetailUpdated').textContent = '—';
          document.getElementById('incDetailResolved').textContent = '—';
          document.getElementById('incWorkflowStages').innerHTML = '';
          document.getElementById('incTimelineCount').textContent = '0 updates';
          document.getElementById('incTimelineList').innerHTML = '';
          document.getElementById('incTimelineToggleBtn')?.classList.add('hidden');
          if (editBtn) {
            editBtn.disabled = true;
            editBtn.classList.add('opacity-40', 'cursor-not-allowed');
          }
          if (advBtn) {
            advBtn.disabled = true;
            advBtn.textContent = 'Advance Status';
            delete advBtn.dataset.nextStatus;
            advBtn.classList.add('opacity-40', 'cursor-not-allowed');
          }
          if (noteForm) noteForm.classList.add('hidden');
          
          return;
        }

        selectedIncidentId = inc.id;
        if (editBtn) {
          editBtn.disabled = false;
          editBtn.classList.remove('opacity-40', 'cursor-not-allowed');
        }
        if (advBtn) advBtn.classList.remove('opacity-40', 'cursor-not-allowed');
        if (noteForm) noteForm.classList.remove('hidden');
        

        document.getElementById('incDetailId').textContent = inc.id;
        document.getElementById('incDetailTitle').textContent = inc.title;
        document.getElementById('incDetailDescription').textContent = inc.description;
        document.getElementById('incDetailSeverity').innerHTML = incSeverityBadge(inc.severity);
        document.getElementById('incDetailStatus').innerHTML = incStatusBadge(inc.status);
        document.getElementById('incDetailService').textContent = getIncServiceLabel(inc.serviceId);
        document.getElementById('incDetailCreated').textContent = fmtIncDateTime(inc.createdAt);
        document.getElementById('incDetailUpdated').textContent = fmtIncDateTime(inc.updatedAt);

        const resolvedEl = document.getElementById('incDetailResolved');
        if (resolvedEl) {
          resolvedEl.textContent = inc.resolvedAt ? fmtIncDateTime(inc.resolvedAt) : 'Not resolved yet';
          resolvedEl.className = `block font-mono text-[11px] tabular-nums mt-1 ${inc.resolvedAt ? 'text-nexus-accent' : 'text-nexus-muted'}`;
        }

        // Workflow stepper
        const curIdx = INC_WORKFLOW_STEPS.indexOf(inc.status);
        if (advBtn) {
          if (curIdx >= 0 && curIdx < INC_WORKFLOW_STEPS.length - 1) {
            const nextStep = INC_WORKFLOW_STEPS[curIdx + 1];
            advBtn.disabled = false;
            advBtn.textContent = `Move to ${nextStep} →`;
            advBtn.dataset.nextStatus = nextStep;
          } else {
            advBtn.disabled = false;
            advBtn.textContent = '↺ Reopen Incident';
            advBtn.dataset.nextStatus = 'Open';
          }
        }

        const stageStyles = {
          Open: 'border-rose-500/45 bg-rose-500/15 text-nexus-danger',
          Investigating: 'border-amber-500/45 bg-amber-500/15 text-nexus-amber',
          Identified: 'border-blue-500/45 bg-blue-500/15 text-nexus-blue',
          Resolved: 'border-emerald-500/45 bg-emerald-500/15 text-nexus-accent'
        };

        const allowedNext = getAllowedNextIncStatus(inc.status);
        document.getElementById('incWorkflowStages').innerHTML = INC_WORKFLOW_STEPS.map((step, idx) => {
          const isCurrent = idx === curIdx;
          const isDone = idx < curIdx;
          const canMove = step === allowedNext;
          const cls = isCurrent
            ? `${stageStyles[step]} ring-1 ring-nexus-accent cursor-default`
            : (canMove
              ? 'border-nexus-border bg-nexus-panel hover:border-nexus-accent text-nexus-text cursor-pointer'
              : (isDone ? 'border-emerald-500/30 bg-emerald-500/5 text-nexus-text/80 cursor-default' : 'border-nexus-border bg-nexus-panel/40 text-nexus-muted opacity-50 cursor-not-allowed'));
          const prefix = isDone ? '✓' : `${idx + 1}.`;
          const tip = isCurrent
            ? `Current status: ${step}`
            : (canMove ? (inc.status === 'Resolved' ? 'Reopen incident to Open' : `Move to ${step}`) : `Next allowed step: ${allowedNext}`);
          return `
            <button type="button" data-inc-status="${step}" ${canMove ? '' : 'disabled'} aria-pressed="${isCurrent}" title="${tip}" class="rounded-lg border px-2.5 py-2 text-[11px] font-semibold flex items-center justify-between gap-1 text-left transition ${cls}">
              <span class="truncate">${prefix} ${step}</span>
              ${isCurrent ? '<span class="text-[9px] uppercase tracking-wider shrink-0">Now</span>' : ''}
            </button>`;
        }).join('');

        // Chronological Timeline (Newest -> Oldest, default top 5)
        const orderedEvents = [...inc.timeline]
          .sort((a, b) => a.at - b.at)
          .map((ev, idx) => ({ ...ev, num: idx + 1 }))
          .reverse();
        const visibleEvents = incTimelineExpanded ? orderedEvents : orderedEvents.slice(0, 5);
        document.getElementById('incTimelineCount').textContent = `${orderedEvents.length} ${orderedEvents.length === 1 ? 'event' : 'events'}`;
        document.getElementById('incTimelineList').innerHTML = visibleEvents.map((ev) => {
          const isReopen = /reopened/i.test(ev.label);
          const isResolved = /→\s*resolved/i.test(ev.label);
          const dotCls = ev.type === 'created' || isReopen
            ? 'bg-nexus-danger'
            : (isResolved
              ? 'bg-nexus-accent'
              : (ev.type === 'status' || ev.type === 'edit' ? 'bg-nexus-blue' : 'bg-nexus-amber'));
          return `
            <li class="p-3 rounded-xl bg-nexus-panel border border-nexus-border">
              <div class="flex flex-col gap-1">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2 h-2 rounded-full shrink-0 ${dotCls}"></span>
                  <strong class="text-nexus-text text-xs">${ev.num}. ${escInc(ev.label)}</strong>
                </div>
                <span class="font-mono text-[10px] text-nexus-muted tabular-nums">${fmtIncDateTime(ev.at)}</span>
              </div>
              <p class="text-[11px] text-nexus-muted mt-1.5 leading-relaxed">${escInc(ev.detail)}</p>
            </li>`;
        }).join('');

        const toggleBtn = document.getElementById('incTimelineToggleBtn');
        if (toggleBtn) {
          if (orderedEvents.length > 5) {
            toggleBtn.classList.remove('hidden');
            toggleBtn.textContent = incTimelineExpanded
              ? 'Show latest 5 events'
              : `Show all ${orderedEvents.length} events`;
          } else {
            toggleBtn.classList.add('hidden');
          }
        }
      }

      function renderIncidents() {
        renderIncidentKPIs();
        const filtered = getFilteredIncidents();
        const listEl = document.getElementById('incListContainer');

        if (filtered.length && !filtered.some((i) => i.id === selectedIncidentId)) {
          selectedIncidentId = filtered[0].id;
        }

        if (listEl) {
          listEl.innerHTML = filtered.length
            ? filtered.map((inc) => {
                const isSel = inc.id === selectedIncidentId;
                const cardCls = isSel
                  ? 'bg-nexus-accent/10 border-nexus-accent/50'
                  : 'bg-nexus-raised hover:bg-[#1a2535] border-nexus-border';
                return `
                  <button
                    type="button"
                    data-inc-id="${escInc(inc.id)}"
                    aria-pressed="${isSel}"
                    class="w-full text-left p-3.5 rounded-xl border transition ${cardCls}"
                  >
                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                      <span class="font-mono text-[11px] font-bold text-nexus-accent">${escInc(inc.id)}</span>
                      <div class="flex items-center gap-1.5">
                        ${incSeverityBadge(inc.severity)}
                        ${incStatusBadge(inc.status)}
                      </div>
                    </div>
                    <div class="font-semibold text-xs sm:text-sm text-nexus-text mt-2 leading-snug">${escInc(inc.title)}</div>
                    <div class="flex flex-col gap-1 mt-2 text-[10px] text-nexus-muted">
                      <span class="leading-snug">${escInc(getIncServiceLabel(inc.serviceId))}</span>
                      <span class="font-mono tabular-nums text-slate-400">${fmtIncDateTime(inc.createdAt)}</span>
                    </div>
                  </button>`;
              }).join('')
            : '<div class="p-6 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-muted">No incidents match the active filters.</div>';
        }

        const countEl = document.getElementById('incResultCount');
        if (countEl) {
          countEl.textContent = `Showing ${filtered.length} of ${infraIncidents.length} ${infraIncidents.length === 1 ? 'incident' : 'incidents'}`;
        }

        const resetBtn = document.getElementById('incResetFiltersBtn');
        if (resetBtn) {
          const hasFilter = Boolean(
            (document.getElementById('incSearchInput')?.value || '').trim() ||
            (document.getElementById('incSeverityFilter')?.value || 'all') !== 'all' ||
            (document.getElementById('incStatusFilter')?.value || 'all') !== 'all' ||
            (document.getElementById('incServiceFilter')?.value || 'all') !== 'all'
          );
          resetBtn.disabled = !hasFilter;
        }

        renderIncidentDetails(filtered);
      }

      function updateIncidentWorkflowStatus(inc, nextStatus, customNote = '') {
        if (!inc || !INC_WORKFLOW_STEPS.includes(nextStatus)) return;
        if (inc.status === nextStatus) {
          showToast(`${inc.id} is already ${nextStatus}`);
          return;
        }

        if (!isStrictIncTransitionAllowed(inc.status, nextStatus)) {
          showToast(`Strict workflow: next allowed step is ${getAllowedNextIncStatus(inc.status)}`);
          return;
        }

        const prevStatus = inc.status;
        const now = new Date();
        inc.status = nextStatus;
        inc.updatedAt = now;
        inc.resolvedAt = nextStatus === 'Resolved' ? now : null;

        const isReopen = prevStatus === 'Resolved' && nextStatus !== 'Resolved';
        const label = isReopen ? `Reopened (${prevStatus} → ${nextStatus})` : `${prevStatus} → ${nextStatus}`;
        const detail = customNote || (
          nextStatus === 'Resolved'
            ? 'Incident marked resolved; service stability verified.'
            : (isReopen
              ? 'Incident reopened for further investigation.'
              : `Workflow progressed from ${prevStatus} to ${nextStatus}.`)
        );

        inc.timeline.push({ type: 'status', label, detail, at: now });
        saveIncidentsToStorage();
        renderIncidents();
        showToast(`${inc.id}: ${prevStatus} → ${nextStatus}`);
      }

      function openIncidentModalFor(inc = null) {
        const titleHeading = document.getElementById('incidentModalTitle');
        const submitBtn = document.getElementById('incSubmitBtn');
        const editIdInput = document.getElementById('incEditIdInput');
        const titleInput = document.getElementById('incTitleInput');
        const sevInput = document.getElementById('incSeverityInput');
        const statusInput = document.getElementById('incStatusInput');
        const serviceInput = document.getElementById('incServiceInput');
        const descInput = document.getElementById('incDescInput');

        if (inc) {
          titleHeading.textContent = `Edit Incident · ${inc.id}`;
          submitBtn.textContent = 'Save Changes';
          editIdInput.value = inc.id;
          titleInput.value = inc.title;
          sevInput.value = inc.severity;
          statusInput.value = inc.status;
          serviceInput.value = inc.serviceId;
          descInput.value = inc.description;
        } else {
          titleHeading.textContent = 'Create New Incident';
          submitBtn.textContent = 'Create Incident';
          editIdInput.value = '';
          titleInput.value = '';
          sevInput.value = 'High';
          statusInput.value = 'Open';
          serviceInput.value = selectedInfraServiceId || infraServices[0].id;
          descInput.value = '';
        }

        const allowedModalStatuses = inc
          ? [inc.status, getAllowedNextIncStatus(inc.status)]
          : ['Open'];
        Array.from(statusInput.options).forEach((opt) => {
          opt.disabled = !allowedModalStatuses.includes(opt.value);
        });

        openModal('incidentModal');
      }

      // Event Wiring for Section 5B
      populateIncServiceSelects();

      document.getElementById('incOpenCreateBtn')?.addEventListener('click', () => openIncidentModalFor(null));
      document.getElementById('incResetDataBtn')?.addEventListener('click', resetIncidentData);

      document.getElementById('incDetailEditBtn')?.addEventListener('click', () => {
        const inc = infraIncidents.find((item) => item.id === selectedIncidentId);
        if (inc) openIncidentModalFor(inc);
      });

      document.getElementById('incListContainer')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-inc-id]');
        if (!btn) return;
        selectedIncidentId = btn.dataset.incId;
        incTimelineExpanded = false;
        renderIncidents();
      });

      document.getElementById('incTimelineToggleBtn')?.addEventListener('click', () => {
        incTimelineExpanded = !incTimelineExpanded;
        renderIncidents();
      });

      document.getElementById('incAdvanceStatusBtn')?.addEventListener('click', (e) => {
        const inc = infraIncidents.find((item) => item.id === selectedIncidentId);
        const nextStatus = e.currentTarget.dataset.nextStatus;
        if (inc && nextStatus) updateIncidentWorkflowStatus(inc, nextStatus);
      });

      document.getElementById('incWorkflowStages')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-inc-status]');
        if (!btn) return;
        const inc = infraIncidents.find((item) => item.id === selectedIncidentId);
        if (inc) updateIncidentWorkflowStatus(inc, btn.dataset.incStatus);
      });

      document.getElementById('incNoteForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const inc = infraIncidents.find((item) => item.id === selectedIncidentId);
        const input = document.getElementById('incNoteInput');
        const note = (input?.value || '').trim();
        if (!inc || !note) return;
        const now = new Date();
        inc.updatedAt = now;
        inc.timeline.push({ type: 'note', label: 'Investigation Update', detail: note, at: now });
        input.value = '';
        saveIncidentsToStorage();
        renderIncidents();
        showToast(`Update added to ${inc.id}`);
      });

      ['incSearchInput', 'incSeverityFilter', 'incStatusFilter', 'incServiceFilter'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderIncidents);
      });

      document.getElementById('incResetFiltersBtn')?.addEventListener('click', () => {
        document.getElementById('incSearchInput').value = '';
        document.getElementById('incSeverityFilter').value = 'all';
        document.getElementById('incStatusFilter').value = 'all';
        document.getElementById('incServiceFilter').value = 'all';
        renderIncidents();
        showToast('Incident filters reset');
      });

      document.getElementById('incidentForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('incEditIdInput').value.trim();
        const title = document.getElementById('incTitleInput').value.trim();
        const severity = document.getElementById('incSeverityInput').value;
        const status = document.getElementById('incStatusInput').value;
        const serviceId = document.getElementById('incServiceInput').value;
        const description = document.getElementById('incDescInput').value.trim();
        if (!title || !description) return;

        const now = new Date();

        if (editId) {
          const inc = infraIncidents.find((item) => item.id === editId);
          if (!inc) return;
          const changes = [];
          if (inc.title !== title) changes.push(`Title updated`);
          if (inc.description !== description) changes.push(`Description updated`);
          if (inc.severity !== severity) changes.push(`Severity: ${inc.severity} → ${severity}`);
          if (inc.serviceId !== serviceId) changes.push(`Affected service changed to ${getIncServiceLabel(serviceId)}`);
          const statusChanged = inc.status !== status;
          const prevStatus = inc.status;

          if (statusChanged && !isStrictIncTransitionAllowed(prevStatus, status)) {
            showToast(`Strict workflow: next allowed step is ${getAllowedNextIncStatus(prevStatus)}`);
            return;
          }

          inc.title = title;
          inc.description = description;
          inc.severity = severity;
          inc.serviceId = serviceId;
          inc.status = status;
          inc.updatedAt = now;
          if (status === 'Resolved' && !inc.resolvedAt) inc.resolvedAt = now;
          if (status !== 'Resolved') inc.resolvedAt = null;

          if (changes.length) {
            inc.timeline.push({ type: 'edit', label: 'Incident Details Updated', detail: changes.join(' · '), at: now });
          }
          if (statusChanged) {
            inc.timeline.push({ type: 'status', label: `${prevStatus} → ${status}`, detail: 'Status updated via incident editor.', at: now });
          }

          saveIncidentsToStorage();
          closeModal('incidentModal');
          renderIncidents();
          showToast(`Updated ${inc.id}`);
        } else {
          const newId = `INC-${incSeqCounter++}`;
          const newInc = {
            id: newId,
            title,
            description,
            severity,
            status: 'Open',
            serviceId,
            createdAt: now,
            updatedAt: now,
            resolvedAt: null,
            timeline: [
              { type: 'created', label: 'Incident Created', detail: `Logged as ${severity} severity affecting ${getIncServiceLabel(serviceId)}.`, at: now }
            ]
          };
          
          infraIncidents.unshift(newInc);
          selectedIncidentId = newId;

          // Clear filters if they would hide the newly created incident
          if (!getFilteredIncidents().some((item) => item.id === newId)) {
            document.getElementById('incSearchInput').value = '';
            document.getElementById('incSeverityFilter').value = 'all';
            document.getElementById('incStatusFilter').value = 'all';
            document.getElementById('incServiceFilter').value = 'all';
          }

          saveIncidentsToStorage();
          closeModal('incidentModal');
          renderIncidents();
          showToast(`Incident ${newId} created`);
        }
      });

      const incidentModalEl = document.getElementById('incidentModal');
      if (incidentModalEl) {
        incidentModalEl.addEventListener('click', (e) => {
          if (e.target === incidentModalEl) closeModal('incidentModal');
        });
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && incidentModalEl && !incidentModalEl.classList.contains('hidden')) {
          closeModal('incidentModal');
        }
      });

      renderIncidents();
            

      // -------------------------------------------------------------------
      // 6. AI INTELLIGENCE
      // -------------------------------------------------------------------
      const aiModels = [
        { id: 'NXC-MOD-001', name: 'Nexus Language Core', provider: 'Northstar AI', version: '2.4.1', type: 'Language', status: 'Active', deployment: 'Production', description: 'General-purpose language model for platform workloads.', requests: 128450, responseTime: 168, latency: 142, success: 99.4, error: 0.6, utilization: 72, strategy: 'balanced' },
        { id: 'NXC-MOD-002', name: 'Nexus Vision Engine', provider: 'Google', version: '1.8.2', type: 'Vision', status: 'Active', deployment: 'Production', description: 'Image understanding and visual analysis workloads.', requests: 96420, responseTime: 214, latency: 186, success: 98.9, error: 1.1, utilization: 81, strategy: 'high-throughput' },
        { id: 'NXC-MOD-003', name: 'Claude Reasoning', provider: 'Anthropic', version: '3.2.0', type: 'Reasoning', status: 'Active', deployment: 'Production', description: 'Advanced reasoning and complex task processing.', requests: 87310, responseTime: 247, latency: 215, success: 99.1, error: 0.9, utilization: 64, strategy: 'balanced' },
        { id: 'NXC-MOD-004', name: 'GPT Intelligence', provider: 'OpenAI', version: '5.1.0', type: 'Language', status: 'Active', deployment: 'Staging', description: 'Language generation and intelligent task assistance.', requests: 112680, responseTime: 156, latency: 128, success: 99.7, error: 0.3, utilization: 76, strategy: 'low-latency' },
        { id: 'NXC-MOD-005', name: 'Nexus Embedding', provider: 'Northstar AI', version: '1.2.0', type: 'Embedding', status: 'Inactive', deployment: 'Development', description: 'Semantic vector representation for data retrieval.', requests: 45200, responseTime: 121, latency: 94, success: 97.8, error: 2.2, utilization: 0, strategy: 'high-throughput' },
        { id: 'NXC-MOD-006', name: 'Gemini Data Analyst', provider: 'Google', version: '2.0.1', type: 'Analytics', status: 'Inactive', deployment: 'Development', description: 'Structured data interpretation and analytical workloads.', requests: 38250, responseTime: 205, latency: 173, success: 98.2, error: 1.8, utilization: 0, strategy: 'balanced' }
      ];
      let selectedModelId = aiModels[0].id;

            const providerStatus = {
        'Northstar AI': 'Operational',
        'Google': 'Operational',
        'Anthropic': 'Operational',
        'OpenAI': 'Operational'
      };
      const providerCycle = ['Operational', 'Degraded', 'Outage'];

            const getProviderStatus = (provider) =>
        Object.prototype.hasOwnProperty.call(providerStatus, provider)
          ? providerStatus[provider]
          : 'Unknown';

      const getAvailability = (m) => {
        if (m.status !== 'Active') return 'Unavailable';
        const pStatus = getProviderStatus(m.provider);
        if (pStatus === 'Outage' || pStatus === 'Unknown') return 'Unavailable';
        if (pStatus === 'Degraded' || m.deployment !== 'Production') return 'Limited';
        return 'Available';
      };


      function renderProviderMonitor() {
        const availCard = document.getElementById('aiAvailableModels')?.closest('.rounded-2xl');
        if (!availCard) return;

        let wrap = document.getElementById('aiProviderMonitorWrap');
        if (!wrap) {
          wrap = document.createElement('div');
          wrap.id = 'aiProviderMonitorWrap';
          wrap.className = 'mt-5 pt-4 border-t border-nexus-border';
          wrap.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span class="text-[11px] font-semibold text-nexus-text">Provider Availability Monitor</span>
              <span class="text-[10px] text-nexus-muted">Simulated · Tap provider to test status</span>
            </div>
            <div id="aiProviderMonitorList" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"></div>
          `;
          availCard.appendChild(wrap);

                    wrap.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-provider-toggle]');
            if (!btn) return;
            const prov = btn.dataset.providerToggle;
            if (!Object.prototype.hasOwnProperty.call(providerStatus, prov)) return;
            const currentIndex = providerCycle.indexOf(providerStatus[prov]);
            const nextStatus = currentIndex === -1
              ? providerCycle[0]
              : providerCycle[(currentIndex + 1) % providerCycle.length];
            providerStatus[prov] = nextStatus;
            updateAIOverview();
            renderAIModels();
            updateAIDetails();
            showToast(`${prov} status set to ${nextStatus}`);
          });

        }

        const listEl = document.getElementById('aiProviderMonitorList');
        if (!listEl) return;
                listEl.innerHTML = Object.entries(providerStatus).map(([prov, st]) => `
          <button
            type="button"
            data-provider-toggle="${prov}"
            aria-label="${prov} status: ${st}. Activate to change simulated provider status"
            class="p-3 rounded-xl bg-nexus-raised hover:bg-[#1a2535] border border-nexus-border flex items-center justify-between gap-2 text-left transition"
          >
            <span class="text-xs font-semibold text-nexus-text truncate">${prov}</span>
            ${statusBadge(st)}
          </button>
        `).join('');

      }


            const clampVal = (val, min, max) => Math.min(max, Math.max(min, val));
            function getModelHealthScore(m) {
        const successScore = clampVal(Number(m.success) || 0, 0, 100);
        const responseTimeScore = clampVal(100 - ((Number(m.responseTime) || 0) / 500) * 100, 0, 100);
        const latencyScore = clampVal(100 - ((Number(m.latency) || 0) / 400) * 100, 0, 100);
        const errorScore = clampVal(100 - (Number(m.error) || 0) * 10, 0, 100);
        const avail = getAvailability(m);
        const availFactor = avail === 'Available' ? 1 : (avail === 'Limited' ? 0.75 : 0);
        const weighted =
          (successScore * 0.5) +
          (errorScore * 0.2) +
          (latencyScore * 0.15) +
          (responseTimeScore * 0.15);
        return weighted * availFactor;
      }


      function updateAIOverview() {
        const active = aiModels.filter((m) => m.status === 'Active');
        const counts = { Available: 0, Limited: 0, Unavailable: 0 };
        aiModels.forEach((m) => counts[getAvailability(m)]++);
        const health = active.length
          ? active.reduce((s, m) => s + getModelHealthScore(m), 0) / active.length
          : 0;


        document.getElementById('aiTotalModels').textContent = aiModels.length;
        document.getElementById('aiActiveModels').textContent = active.length;
        document.getElementById('aiInactiveModels').textContent = aiModels.length - active.length;
        document.getElementById('aiModelHealth').textContent = health.toFixed(1) + '%';
        document.getElementById('aiAvailableModels').textContent = counts.Available;
        document.getElementById('aiLimitedModels').textContent = counts.Limited;
        document.getElementById('aiUnavailableModels').textContent = counts.Unavailable;
        renderProviderMonitor();
      }

      function renderAIModels() {
        const q = document.getElementById('aiModelSearch').value.trim().toLowerCase();
        const st = document.getElementById('aiModelStatusFilter').value;
        const pr = document.getElementById('aiModelProviderFilter').value;

        const list = aiModels.filter((m) => {
          const text = `${m.name} ${m.id} ${m.provider} ${m.version} ${m.type} ${m.deployment}`.toLowerCase();
          return text.includes(q) && (st === 'all' || m.status === st) && (pr === 'all' || m.provider === pr);
        });

        document.getElementById('aiModelsTableBody').innerHTML = list.map((m) => {
          const sel = m.id === selectedModelId ? 'bg-nexus-accent/10 border-l-2 border-l-nexus-accent' : 'hover:bg-white/[0.02]';
          const avail = getAvailability(m);
          return `
            <tr class="cursor-pointer transition ${sel}" data-model-id="${m.id}">
              <td class="px-3.5 py-3.5 font-semibold text-nexus-text">${m.name}</td>
              <td class="px-3.5 py-3.5 font-mono text-nexus-muted">${m.id}</td>
              <td class="px-3.5 py-3.5 text-nexus-muted">${m.provider}</td>
              <td class="px-3.5 py-3.5 tabular-nums text-nexus-muted">${m.version}</td>
              <td class="px-3.5 py-3.5 text-nexus-muted">${m.type}</td>
              <td class="px-3.5 py-3.5">${statusBadge(m.status)}</td>
              <td class="px-3.5 py-3.5">${statusBadge(avail)}</td>
              <td class="px-3.5 py-3.5 text-nexus-text">${m.deployment}</td>
            </tr>`;
        }).join('');
        document.getElementById('aiModelRecordCount').textContent = `${list.length} of ${aiModels.length} models`;
      }

      function updateAIDetails() {
        const m = aiModels.find((x) => x.id === selectedModelId);
        if (!m) return;
        document.getElementById('aiDetailName').textContent = m.name;
        document.getElementById('aiDetailDescription').textContent = m.description;
        document.getElementById('aiDetailId').textContent = m.id;
        document.getElementById('aiDetailProvider').textContent = `${m.provider} (${getProviderStatus(m.provider)})`;
        document.getElementById('aiDetailVersion').textContent = m.version;
        document.getElementById('aiDetailType').textContent = m.type;
        document.getElementById('aiDetailDeployment').textContent = m.deployment;
        document.getElementById('aiDetailAvailability').textContent = getAvailability(m);
        const stEl = document.getElementById('aiDetailStatus');
        stEl.innerHTML = statusBadge(m.status);

        document.getElementById('aiDetailRequests').textContent = m.requests.toLocaleString('en-US');
        document.getElementById('aiDetailResponseTime').textContent = m.responseTime + ' ms';
        document.getElementById('aiDetailLatency').textContent = m.latency + ' ms';
        document.getElementById('aiDetailSuccess').textContent = m.success.toFixed(1) + '%';
        document.getElementById('aiDetailError').textContent = m.error.toFixed(1) + '%';
        document.getElementById('aiDetailUtilization').textContent = m.utilization + '%';
        document.getElementById('aiDetailUtilizationBar').style.width = m.utilization + '%';

        document.getElementById('aiModelStrategy').value = m.strategy;
        document.getElementById('aiModelDeploymentTarget').value = m.deployment;
        document.getElementById('aiToggleModelButton').textContent = m.status === 'Active' ? 'Deactivate Model' : 'Activate Model';
        document.getElementById('aiManagementMessage').textContent = `Selected model: ${m.name}`;
      }

      document.getElementById('aiModelsTableBody').addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-model-id]');
        if (!row) return;
        selectedModelId = row.dataset.modelId;
        renderAIModels();
        updateAIDetails();
      });
      ['aiModelSearch', 'aiModelStatusFilter', 'aiModelProviderFilter'].forEach((id) => {
        document.getElementById(id).addEventListener('input', renderAIModels);
        document.getElementById(id).addEventListener('change', renderAIModels);
      });
      document.getElementById('aiToggleModelButton').addEventListener('click', () => {
        const m = aiModels.find((x) => x.id === selectedModelId);
        if (!m) return;
        m.status = m.status === 'Active' ? 'Inactive' : 'Active';
        m.utilization = m.status === 'Inactive' ? 0 : (m.utilization || 65);
        updateAIOverview(); renderAIModels(); updateAIDetails();
        showToast(`${m.name} is now ${m.status}`);
      });
      document.getElementById('aiSaveModelConfig').addEventListener('click', () => {
        const m = aiModels.find((x) => x.id === selectedModelId);
        if (!m) return;
        m.strategy = document.getElementById('aiModelStrategy').value;
        m.deployment = document.getElementById('aiModelDeploymentTarget').value;
        updateAIOverview(); renderAIModels(); updateAIDetails();
        showToast(`Configuration saved for ${m.name}`);
      });

      // -------------------------------------------------------------------
      // 7. API & EVENT LOGS (20 SIMULATED LOGS + DIAGNOSTICS MODAL)
      // -------------------------------------------------------------------
      const apiEndpoints = ['/v1/inference/chat', '/v1/pipelines/ingest', '/v1/analytics/query', '/v1/models/status', '/v1/auth/token', '/v1/vectors/search'];
      const apiMethods = ['POST', 'GET', 'POST', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
      const apiClients = ['sdk-node-2.4', 'web-console', 'edge-worker-eu', 'python-client', 'cron-sync'];
      const apiCodes = [200, 200, 200, 201, 401, 403, 200, 400, 429, 404, 200, 500, 503];



      const apiLogs = Array.from({ length: 20 }, (_, i) => {
        const code = apiCodes[i % apiCodes.length];
        return {
          id: `REQ-${1040 + i}`,
          time: new Date(Date.now() - (i * 4 + 1) * 60000),
          method: apiMethods[i % apiMethods.length],
          endpoint: apiEndpoints[i % apiEndpoints.length],
          status: code,
          latency: Math.floor(rand(48, 285)),
          client: apiClients[i % apiClients.length]
        };
      });


      let apiCurrentPage = 1, apiPageSize = 5, apiSortKey = null, apiSortDir = 'asc', filteredApiLogs = [];

      function matchesApiStatus(code, filterVal) {
        if (filterVal === 'all') return true;
        if (filterVal === '2xx') return code >= 200 && code < 300;
        if (filterVal === '4xx') return code >= 400 && code < 500;
        if (filterVal === '5xx') return code >= 500 && code < 600;
        const exact = Number(filterVal);
        return !Number.isNaN(exact) && code === exact;
      }

      function renderApiLogs() {
        const q = (document.getElementById('apiLogSearch')?.value || '').trim().toLowerCase();
        const endpointVal = document.getElementById('apiEndpointFilter')?.value || 'all';
        const meth = document.getElementById('apiMethodFilter')?.value || 'all';
        const st = document.getElementById('apiStatusFilter')?.value || 'all';
        const timeRange = document.getElementById('apiTimeRangeFilter')?.value || 'all';
        const dateFromVal = document.getElementById('apiDateFrom')?.value || '';
        const dateToVal = document.getElementById('apiDateTo')?.value || '';

        const okCount = apiLogs.filter((l) => l.status < 300).length;
        const failCount = apiLogs.length - okCount;
        const avgLat = apiLogs.length ? Math.round(apiLogs.reduce((s, l) => s + l.latency, 0) / apiLogs.length) : 0;

        document.getElementById('apiTotalRequests').textContent = apiLogs.length;
        document.getElementById('apiSuccessfulRequests').textContent = okCount;
        document.getElementById('apiFailedRequests').textContent = failCount;
        document.getElementById('apiAverageResponseTime').textContent = avgLat + ' ms';

        const nowMs = Date.now();
        const rangeMsMap = {
          '15m': 15 * 60000,
          '30m': 30 * 60000,
          '1h': 60 * 60000,
          '24h': 24 * 60 * 60000
        };
        const cutoffMs = rangeMsMap[timeRange] ? nowMs - rangeMsMap[timeRange] : null;
        const parsedFrom = dateFromVal ? new Date(dateFromVal).getTime() : NaN;
        const parsedTo = dateToVal ? new Date(dateToVal).getTime() : NaN;
        const fromMs = Number.isNaN(parsedFrom) ? null : parsedFrom;
        const toMs = Number.isNaN(parsedTo)
          ? null
          : (dateToVal.length === 16 ? parsedTo + 59999 : parsedTo);
        const isInvalidRange = fromMs !== null && toMs !== null && fromMs > toMs;

        filteredApiLogs = apiLogs.filter((l) => {
          const logMs = l.time.getTime();
          const matchQ = `${l.id} ${l.endpoint} ${l.client} ${l.method} ${l.status}`.toLowerCase().includes(q);
          const matchE = endpointVal === 'all' || l.endpoint === endpointVal;
          const matchM = meth === 'all' || l.method === meth;
          const matchS = matchesApiStatus(l.status, st);
          const matchRange = cutoffMs === null || logMs >= cutoffMs;
          const matchFrom = fromMs === null || logMs >= fromMs;
          const matchTo = toMs === null || logMs <= toMs;
          return matchQ && matchE && matchM && matchS && matchRange && matchFrom && matchTo;
        });

        if (apiSortKey) {
          filteredApiLogs.sort((a, b) => {
            let cmp = 0;
            if (apiSortKey === 'time') cmp = a.time - b.time;
            else if (apiSortKey === 'status' || apiSortKey === 'latency') cmp = a[apiSortKey] - b[apiSortKey];
            else cmp = String(a[apiSortKey]).localeCompare(String(b[apiSortKey]), undefined, { numeric: true });
            return apiSortDir === 'asc' ? cmp : -cmp;
          });
        }

        const total = filteredApiLogs.length;
        const totalPages = Math.max(1, Math.ceil(total / apiPageSize));
        apiCurrentPage = Math.max(1, Math.min(apiCurrentPage, totalPages));
        const start = (apiCurrentPage - 1) * apiPageSize;
        const end = Math.min(start + apiPageSize, total);
        const slice = filteredApiLogs.slice(start, end);

        const emptyMsg = isInvalidRange
          ? 'Invalid date/time range: "From" is later than "To".'
          : 'No matching API logs found.';

        document.getElementById('apiLogsTableBody').innerHTML = slice.length
          ? slice.map((l) => {
              const mColor = l.method === 'GET'
                ? 'text-nexus-blue bg-nexus-blue/10 border-nexus-blue/30'
                : (l.method === 'POST'
                  ? 'text-nexus-accent bg-nexus-accent/10 border-nexus-accent/30'
                  : (l.method === 'DELETE'
                    ? 'text-nexus-danger bg-nexus-danger/10 border-nexus-danger/30'
                    : 'text-nexus-purple bg-nexus-purple/10 border-nexus-purple/30'));
              const sColor = l.status < 300
                ? 'text-nexus-accent bg-nexus-accent/10 border-nexus-accent/30'
                : (l.status < 500
                  ? 'text-nexus-amber bg-nexus-amber/10 border-nexus-amber/30'
                  : 'text-nexus-danger bg-nexus-danger/10 border-nexus-danger/30');
              return `
                <tr class="hover:bg-white/[0.03] cursor-pointer transition" data-log-id="${l.id}">
                  <td class="px-4 py-3.5 font-mono text-nexus-accent whitespace-nowrap">${l.id}</td>
                  <td class="px-4 py-3.5 text-nexus-muted tabular-nums whitespace-nowrap">${l.time.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                  <td class="px-4 py-3.5"><span class="px-2 py-0.5 rounded-md border text-[10px] font-bold ${mColor}">${l.method}</span></td>
                  <td class="px-4 py-3.5 font-mono text-nexus-text whitespace-nowrap">${l.endpoint}</td>
                  <td class="px-4 py-3.5"><span class="px-2 py-0.5 rounded-full border text-[10px] font-bold tabular-nums ${sColor}">${l.status}</span></td>
                  <td class="px-4 py-3.5 tabular-nums text-nexus-text whitespace-nowrap">${l.latency} ms</td>
                  <td class="px-4 py-3.5 text-nexus-muted whitespace-nowrap">${l.client}</td>
                </tr>`;
            }).join('')
          : `<tr><td colspan="7" class="px-4 py-8 text-center text-nexus-muted">${emptyMsg}</td></tr>`;

        document.getElementById('apiLogRecordCount').textContent = `${total} ${total === 1 ? 'log' : 'logs'}`;
        document.getElementById('apiPaginationInfo').textContent = total === 0 ? 'Showing 0–0 of 0 logs' : `Showing ${start + 1}–${end} of ${total} logs`;
        document.getElementById('apiCurrentPageInfo').textContent = `Page ${apiCurrentPage} of ${totalPages}`;
        document.getElementById('apiPrevPageBtn').disabled = apiCurrentPage === 1;
        document.getElementById('apiNextPageBtn').disabled = apiCurrentPage === totalPages;

        const resetBtn = document.getElementById('apiResetFiltersBtn');
        if (resetBtn) {
          const hasActive = Boolean(q || endpointVal !== 'all' || meth !== 'all' || st !== 'all' || timeRange !== 'all' || dateFromVal || dateToVal);
          resetBtn.disabled = !hasActive;
        }
      }

      ['apiLogSearch', 'apiEndpointFilter', 'apiMethodFilter', 'apiStatusFilter'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const onFilter = () => { apiCurrentPage = 1; renderApiLogs(); };
        el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', onFilter);
      });

      const apiTimeRangeEl = document.getElementById('apiTimeRangeFilter');
      const apiDateFromEl = document.getElementById('apiDateFrom');
      const apiDateToEl = document.getElementById('apiDateTo');

      if (apiTimeRangeEl) {
        apiTimeRangeEl.addEventListener('change', () => {
          if (apiTimeRangeEl.value !== 'all') {
            if (apiDateFromEl) apiDateFromEl.value = '';
            if (apiDateToEl) apiDateToEl.value = '';
          }
          apiCurrentPage = 1;
          renderApiLogs();
        });
      }

      [apiDateFromEl, apiDateToEl].forEach((el) => {
        if (!el) return;
        const onDateChange = () => {
          if (el.value && apiTimeRangeEl) apiTimeRangeEl.value = 'all';
          apiCurrentPage = 1;
          renderApiLogs();
        };
        el.addEventListener('change', onDateChange);
        el.addEventListener('input', onDateChange);
      });

      const apiResetBtn = document.getElementById('apiResetFiltersBtn');
      if (apiResetBtn) {
        apiResetBtn.addEventListener('click', () => {
          document.getElementById('apiLogSearch').value = '';
          document.getElementById('apiEndpointFilter').value = 'all';
          document.getElementById('apiMethodFilter').value = 'all';
          document.getElementById('apiStatusFilter').value = 'all';
          if (apiTimeRangeEl) apiTimeRangeEl.value = 'all';
          if (apiDateFromEl) apiDateFromEl.value = '';
          if (apiDateToEl) apiDateToEl.value = '';
          apiCurrentPage = 1;
          renderApiLogs();
          showToast('API log filters reset');
        });
      }


      document.getElementById('apiPageSizeSelect').addEventListener('change', (e) => {
        apiPageSize = Number(e.target.value) || 5;
        apiCurrentPage = 1;
        renderApiLogs();
      });
      document.getElementById('apiPrevPageBtn').addEventListener('click', () => {
        if (apiCurrentPage > 1) { apiCurrentPage--; renderApiLogs(); }
      });
      document.getElementById('apiNextPageBtn').addEventListener('click', () => {
        const totalPages = Math.max(1, Math.ceil(filteredApiLogs.length / apiPageSize));
        if (apiCurrentPage < totalPages) { apiCurrentPage++; renderApiLogs(); }
      });

      document.querySelectorAll('th.api-sortable').forEach((th) => {
        const triggerSort = () => {
          const k = th.dataset.apiSort;
          if (apiSortKey === k) apiSortDir = apiSortDir === 'asc' ? 'desc' : 'asc';
          else { apiSortKey = k; apiSortDir = 'asc'; }
          document.querySelectorAll('th.api-sortable').forEach((el) => {
            el.setAttribute('aria-sort', 'none');
            const ind = el.querySelector('.api-sort-indicator');
            if (ind) ind.textContent = '↕';
          });
          th.setAttribute('aria-sort', apiSortDir === 'asc' ? 'ascending' : 'descending');
          const activeInd = th.querySelector('.api-sort-indicator');
          if (activeInd) activeInd.textContent = apiSortDir === 'asc' ? '↑' : '↓';
          apiCurrentPage = 1;
          renderApiLogs();
        };
        th.addEventListener('click', triggerSort);
        th.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerSort();
          }
        });
      });

            function downloadApiFile(content, mime, filename) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }


      document.getElementById('exportApiLogsCSV').addEventListener('click', () => {
        if (!filteredApiLogs.length) {
          showToast('No matching logs to export');
          return;
        }
        const headers = ['Request ID', 'Timestamp', 'Method', 'Endpoint', 'HTTP Status', 'Latency (ms)', 'Client'];
        const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
        const rows = filteredApiLogs.map((l) => [l.id, l.time.toISOString(), l.method, l.endpoint, l.status, l.latency, l.client].map(esc).join(','));
        const csv = [headers.map(esc).join(','), ...rows].join('\r\n');
        downloadApiFile(csv, 'text/csv;charset=utf-8;', `nexus-api-logs-${new Date().toISOString().slice(0, 10)}.csv`);
        showToast(`Exported ${filteredApiLogs.length} logs as CSV`);
      });

      document.getElementById('exportApiLogsJSON').addEventListener('click', () => {
        if (!filteredApiLogs.length) {
          showToast('No matching logs to export');
          return;
        }
        const payload = filteredApiLogs.map((l) => ({
          request_id: l.id,
          timestamp: l.time.toISOString(),
          method: l.method,
          endpoint: l.endpoint,
          http_status: l.status,
          latency_ms: l.latency,
          client: l.client
        }));
        downloadApiFile(JSON.stringify(payload, null, 2), 'application/json;charset=utf-8;', `nexus-api-logs-${new Date().toISOString().slice(0, 10)}.json`);
        showToast(`Exported ${filteredApiLogs.length} logs as JSON`);
      });


            function splitDuration(total, weights) {
        const safeTotal = Math.max(0, Math.round(Number(total) || 0));
        if (safeTotal === 0 || !weights.length) return weights.map(() => 0);

        const weightSum = weights.reduce((sum, w) => sum + w, 0) || 1;
        const raw = weights.map((w) => (safeTotal * w) / weightSum);
        const parts = raw.map((v) => Math.floor(v));
        const remainder = safeTotal - parts.reduce((sum, v) => sum + v, 0);

        const order = raw
          .map((v, i) => ({ i, frac: v - parts[i] }))
          .sort((a, b) => b.frac - a.frac);

        for (let k = 0; k < remainder; k++) {
          parts[order[k % order.length].i] += 1;
        }
        return parts;
      }

      function buildRequestLifecycle(log) {
        const total = Math.max(0, Math.round(Number(log.latency) || 0));
        const s = log.status;

        if (s === 401 || s === 403) {
          const [edge, auth, resp] = splitDuration(total, [0.25, 0.55, 0.20]);
          return [
            { step: 'Edge Gateway & TLS', state: 'Completed', ms: edge, detail: 'HTTPS handshake verified at eu-west-1 edge' },
            { step: 'Auth & RBAC Check', state: 'Failed', ms: auth, detail: s === 401 ? 'HTTP 401 · Missing or expired bearer token' : 'HTTP 403 · Insufficient workspace role permissions' },
            { step: 'Rate Limit & Validation', state: 'Skipped', ms: 0, detail: 'Bypassed after authentication failure' },
            { step: 'Upstream Processing', state: 'Skipped', ms: 0, detail: 'Request blocked before reaching upstream service' },
            { step: 'Response Dispatched', state: 'Completed', ms: resp, detail: `Error response HTTP ${s} returned to ${log.client}` }
          ];
        }

        if (s === 400 || s === 429) {
          const [edge, auth, val, resp] = splitDuration(total, [0.18, 0.24, 0.43, 0.15]);
          return [
            { step: 'Edge Gateway & TLS', state: 'Completed', ms: edge, detail: 'HTTPS handshake verified at eu-west-1 edge' },
            { step: 'Auth & RBAC Check', state: 'Completed', ms: auth, detail: 'API token and workspace scope verified' },
            { step: 'Rate Limit & Validation', state: 'Failed', ms: val, detail: s === 400 ? 'HTTP 400 · Request schema validation failed' : 'HTTP 429 · Workspace rate limit quota exceeded' },
            { step: 'Upstream Processing', state: 'Skipped', ms: 0, detail: 'Aborted prior to upstream invocation' },
            { step: 'Response Dispatched', state: 'Completed', ms: resp, detail: `Error response HTTP ${s} returned to ${log.client}` }
          ];
        }

        const [edge, auth, val, upstream, resp] = splitDuration(total, [0.12, 0.15, 0.13, 0.50, 0.10]);
        const upstreamFailed = s >= 300;
        const upstreamDetail = s === 404
          ? `HTTP 404 · Resource not found on ${log.endpoint}`
          : (s === 503
            ? 'HTTP 503 · Service unavailable — upstream compute pool overloaded or undergoing failover'
            : (s >= 500
              ? `HTTP ${s} · Upstream worker exception during execution`
              : `Executed ${log.method} ${log.endpoint} successfully`));

        return [
          { step: 'Edge Gateway & TLS', state: 'Completed', ms: edge, detail: 'HTTPS handshake verified at eu-west-1 edge' },
          { step: 'Auth & RBAC Check', state: 'Completed', ms: auth, detail: 'API token and workspace scope verified' },
          { step: 'Rate Limit & Validation', state: 'Completed', ms: val, detail: 'Quota check and input schema passed' },
          { step: 'Upstream Processing', state: upstreamFailed ? 'Failed' : 'Completed', ms: upstream, detail: upstreamDetail },
          { step: 'Response Dispatched', state: 'Completed', ms: resp, detail: `HTTP ${s} payload serialized and sent to ${log.client}` }
        ];
      }

      function renderApiLifecycle(log) {
        const listEl = document.getElementById('apiModalLifecycle');
        const totalEl = document.getElementById('apiModalLifecycleTotal');
        if (!listEl) return;
        const stages = buildRequestLifecycle(log);
        const total = stages.reduce((sum, st) => sum + st.ms, 0);
        if (totalEl) totalEl.textContent = `${total} ms total`;

        listEl.innerHTML = stages.map((st, idx) => {
          const badgeCls = st.state === 'Completed'
            ? 'text-nexus-accent bg-nexus-accent/10 border-nexus-accent/30'
            : (st.state === 'Failed'
              ? 'text-nexus-danger bg-nexus-danger/10 border-nexus-danger/30'
              : 'text-nexus-muted bg-nexus-bg border-nexus-border');
          const barCls = st.state === 'Failed' ? 'bg-nexus-danger' : (st.state === 'Skipped' ? 'bg-slate-600' : 'bg-nexus-accent');
          const pct = total > 0 && st.ms > 0 ? Math.max(4, Math.min(100, Math.round((st.ms / total) * 100))) : 0;
          return `
            <li class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-5 h-5 rounded-md bg-nexus-bg border border-nexus-border text-[10px] font-mono text-nexus-muted flex items-center justify-center shrink-0">${idx + 1}</span>
                  <strong class="text-nexus-text text-xs truncate">${st.step}</strong>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="font-mono text-[11px] text-nexus-muted tabular-nums">${st.ms} ms</span>
                  <span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeCls}">${st.state}</span>
                </div>
              </div>
              <p class="text-[11px] text-nexus-muted mt-1.5">${st.detail}</p>
              <div class="h-1 mt-2 rounded-full bg-nexus-bg overflow-hidden">
                <div class="h-full rounded-full ${barCls}" style="width:${pct}%"></div>
              </div>
            </li>`;
        }).join('');
      }

              function getApiDiagnostics(log) {
        const s = Number(log.status) || 500;
        const numId = parseInt(String(log.id).replace(/\D/g, ''), 10) || 1040;
        const traceId = `trc_nxc_${(numId * 7919).toString(16).padStart(8, '0')}`;
        const edgeNode = `edge-fra-0${(numId % 4) + 1}`;
        const rateRemaining = s === 429 ? 0 : Math.max(12, 995 - ((numId % 19) * 14));

        const statusMap = {
          200: { text: 'OK', severity: 'Healthy', errorCode: null, retryable: false, cause: 'Request authenticated, validated, and processed normally by upstream service.', action: 'No action required.' },
          201: { text: 'Created', severity: 'Healthy', errorCode: null, retryable: false, cause: 'New resource or batch record created successfully.', action: 'No action required.' },
          400: { text: 'Bad Request', severity: 'Client Error', errorCode: 'VALIDATION_ERROR', retryable: false, cause: 'Payload schema or query parameters failed gateway validation.', action: 'Verify required JSON fields and parameter types before resending.' },
          401: { text: 'Unauthorized', severity: 'Auth Error', errorCode: 'AUTH_TOKEN_EXPIRED', retryable: false, cause: 'Missing, malformed, or expired Bearer API token.', action: 'Refresh workspace credentials or rotate API key in Settings.' },
          403: { text: 'Forbidden', severity: 'Access Error', errorCode: 'RBAC_PERMISSION_DENIED', retryable: false, cause: 'Authenticated client lacks required role scope for this endpoint.', action: 'Grant endpoint scope or update member role in Teams & Access.' },
          404: { text: 'Not Found', severity: 'Client Error', errorCode: 'RESOURCE_NOT_FOUND', retryable: false, cause: `Requested resource on ${log.endpoint} does not exist in active workspace.`, action: 'Check resource identifier and API version path.' },
          429: { text: 'Too Many Requests', severity: 'Rate Limit', errorCode: 'RATE_LIMIT_EXCEEDED', retryable: true, cause: 'Client exceeded workspace burst quota (1,000 req/min).', action: 'Implement exponential backoff and honor Retry-After header (30s).' },
          500: { text: 'Internal Server Error', severity: 'Server Error', errorCode: 'UPSTREAM_WORKER_ERROR', retryable: true, cause: 'Unhandled exception in upstream compute worker during execution.', action: 'Retry with idempotency key and inspect regional cluster health.' },
          503: { text: 'Service Unavailable', severity: 'Service Outage', errorCode: 'UPSTREAM_UNAVAILABLE', retryable: true, cause: 'Upstream service or regional compute pool is temporarily overloaded or undergoing failover.', action: 'Retry with exponential backoff after Retry-After window and check Infrastructure status.' }
        };

        const info = statusMap[s] || {
          text: s < 300 ? 'OK' : (s < 500 ? 'Client Error' : 'Server Error'),
          severity: s < 300 ? 'Healthy' : (s < 500 ? 'Client Error' : 'Server Error'),
          errorCode: s < 300 ? null : `HTTP_${s}_ERROR`,
          retryable: s >= 500 || s === 429,
          cause: s < 300 ? 'Request completed normally.' : `Request failed with HTTP ${s}.`,
          action: s < 300 ? 'No action required.' : 'Inspect headers and upstream logs.'
        };

                const authHeader = s === 401
          ? 'Bearer [expired_token]'
          : (s === 403 ? 'Bearer nxc_ro_••••••••4a19' : 'Bearer nxc_live_••••••••7c21');

        const reqHeaders = {
          'host': 'api.nexuscore.northstarlabs.io',
          'x-request-id': log.id,
          'x-trace-id': traceId,
          'x-client-id': log.client,
          'authorization': authHeader,
          'accept': 'application/json'
        };
        if (s === 403) {
          reqHeaders['x-auth-role'] = 'Analyst';
          reqHeaders['x-token-scope'] = 'read:only';
        }
        if (log.method !== 'GET') {
          reqHeaders['content-type'] = 'application/json';
        }


        const resHeaders = {
          'x-request-id': log.id,
          'x-trace-id': traceId,
          'content-type': 'application/json',
          'x-nexus-region': 'eu-west-1',
          'x-edge-node': edgeNode,
          'x-ratelimit-limit': '1000',
          'x-ratelimit-remaining': String(rateRemaining),
          'cache-control': 'no-store'
        };
        if (s === 401) resHeaders['www-authenticate'] = 'Bearer realm="nexus-core", error="invalid_token"';
        if (s === 429) resHeaders['retry-after'] = '30';
        if (s === 503) resHeaders['retry-after'] = '15';

        const payload = s < 300
          ? {
              request_id: log.id,
              trace_id: traceId,
              workspace: 'Northstar Labs',
              endpoint: log.endpoint,
              status: 'ok',
              latency_ms: log.latency,
              message: info.cause
            }
          : {
              request_id: log.id,
              trace_id: traceId,
              workspace: 'Northstar Labs',
              endpoint: log.endpoint,
              status: 'error',
              error_code: info.errorCode,
              retryable: info.retryable,
              latency_ms: log.latency,
              message: info.cause,
              recommended_action: info.action
            };

        return {
          statusText: info.text,
          severity: info.severity,
          errorCode: info.errorCode,
          retryable: info.retryable,
          cause: info.cause,
          action: info.action,
          traceId,
          region: 'eu-west-1',
          edgeNode,
          protocol: 'HTTP/2 · TLS 1.3',
          rateRemaining,
          reqHeaders,
          resHeaders,
          payload
        };
      }

      function renderApiDiagnostics(log, diag) {
        const box = document.getElementById('apiModalDiagnostics');
        if (!box) return;
        const badgeCls = log.status < 300
          ? 'text-nexus-accent bg-nexus-accent/10 border-nexus-accent/30'
          : (log.status < 500
            ? 'text-nexus-amber bg-nexus-amber/10 border-nexus-amber/30'
            : 'text-nexus-danger bg-nexus-danger/10 border-nexus-danger/30');

        box.innerHTML = `
          <div class="p-3.5 rounded-xl bg-nexus-raised border border-nexus-border space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="px-2 py-0.5 rounded-full border text-[10px] font-bold ${badgeCls}">${diag.severity}</span>
              <span class="font-mono text-[10px] text-nexus-muted">${diag.errorCode || 'NO_ERROR'}</span>
            </div>
            <p class="text-xs text-nexus-text leading-relaxed"><strong class="text-nexus-muted font-semibold">Root Cause:</strong> ${diag.cause}</p>
            <p class="text-[11px] text-nexus-muted leading-relaxed"><strong class="text-nexus-text font-semibold">Action:</strong> ${diag.action}</p>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div class="p-2.5 rounded-xl bg-nexus-raised border border-nexus-border">
              <span class="block text-[10px] text-nexus-muted">Request / Trace ID</span>
              <strong class="block font-mono text-[11px] text-nexus-accent mt-0.5 truncate">${log.id} · ${diag.traceId}</strong>
            </div>
            <div class="p-2.5 rounded-xl bg-nexus-raised border border-nexus-border">
              <span class="block text-[10px] text-nexus-muted">Region &amp; Edge Node</span>
              <strong class="block font-mono text-[11px] text-nexus-text mt-0.5 truncate">${diag.region} · ${diag.edgeNode}</strong>
            </div>
            <div class="p-2.5 rounded-xl bg-nexus-raised border border-nexus-border">
              <span class="block text-[10px] text-nexus-muted">Protocol &amp; Retry</span>
              <strong class="block text-[11px] text-nexus-text mt-0.5">${diag.protocol} · ${diag.retryable ? 'Retryable' : 'Non-retryable'}</strong>
            </div>
            <div class="p-2.5 rounded-xl bg-nexus-raised border border-nexus-border">
              <span class="block text-[10px] text-nexus-muted">Recorded At</span>
              <strong class="block text-[11px] text-nexus-text tabular-nums mt-0.5">${log.time.toLocaleString()}</strong>
            </div>
          </div>
        `;
      }

      document.getElementById('apiLogsTableBody').addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-log-id]');
        if (!row) return;
        const log = apiLogs.find((l) => l.id === row.dataset.logId);
        if (!log) return;
        const diag = getApiDiagnostics(log);
        const statusColor = log.status < 300 ? 'text-nexus-accent' : (log.status < 500 ? 'text-nexus-amber' : 'text-nexus-danger');

        document.getElementById('apiModalTitle').textContent = `${log.method} ${log.endpoint}`;
        const statusEl = document.getElementById('apiModalStatus');
        statusEl.textContent = `${log.status} ${diag.statusText}`;
        statusEl.className = statusColor;
        document.getElementById('apiModalLatency').textContent = `${log.latency} ms`;
        document.getElementById('apiModalClient').textContent = log.client;

        renderApiLifecycle(log);
        renderApiDiagnostics(log, diag);

        const reqHeadersEl = document.getElementById('apiModalReqHeaders');
        if (reqHeadersEl) reqHeadersEl.textContent = JSON.stringify(diag.reqHeaders, null, 2);
        document.getElementById('apiModalHeaders').textContent = JSON.stringify(diag.resHeaders, null, 2);
        const payloadEl = document.getElementById('apiModalPayload');
        payloadEl.textContent = JSON.stringify(diag.payload, null, 2);
        payloadEl.className = `p-3.5 rounded-xl bg-nexus-bg border border-nexus-border text-[11px] ${statusColor} overflow-x-auto font-mono`;
        openModal('apiLogModal');
      });


      // -------------------------------------------------------------------
      // 8. TEAMS & ACCESS
      // -------------------------------------------------------------------
      const teamMembers = [
        { name: 'Mohd Arif', email: 'arif@northstarlabs.io', role: 'Owner', status: 'Active', lastActive: 'Online now' },
        { name: 'Sarah Jenkins', email: 'sarah@northstarlabs.io', role: 'Admin', status: 'Active', lastActive: '12 min ago' },
        { name: 'Marcus Chen', email: 'marcus@northstarlabs.io', role: 'Engineer', status: 'Active', lastActive: '1 hr ago' },
        { name: 'Priya Nair', email: 'priya@northstarlabs.io', role: 'Analyst', status: 'Active', lastActive: '3 hrs ago' },
        { name: 'Daniel Morales', email: 'daniel@northstarlabs.io', role: 'Engineer', status: 'Pending', lastActive: 'Invite sent' }
      ];

      function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch]));
      }

      function renderTeam() {
        const q = document.getElementById('teamSearchInput').value.trim().toLowerCase();
        const role = document.getElementById('teamRoleFilter').value;

        document.getElementById('teamTotalMembers').textContent = teamMembers.length;
        document.getElementById('teamActiveAdmins').textContent = teamMembers.filter((m) => m.status === 'Active' && (m.role === 'Owner' || m.role === 'Admin')).length;
        document.getElementById('teamPendingInvites').textContent = teamMembers.filter((m) => m.status === 'Pending').length;

        const list = teamMembers.filter((m) => `${m.name} ${m.email}`.toLowerCase().includes(q) && (role === 'all' || m.role === role));
        document.getElementById('teamTableBody').innerHTML = list.map((m) => `
          <tr class="hover:bg-white/[0.02] transition">
            <td class="px-5 py-3.5">
              <div class="font-semibold text-nexus-text">${escapeHtml(m.name)}</div>
              <div class="text-[11px] text-nexus-muted">${escapeHtml(m.email)}</div>
            </td>
            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded-full bg-nexus-raised border border-nexus-border text-nexus-text text-[11px] font-semibold">${escapeHtml(m.role)}</span></td>
            <td class="px-5 py-3.5">${statusBadge(escapeHtml(m.status))}</td>
            <td class="px-5 py-3.5 text-nexus-muted">${escapeHtml(m.lastActive)}</td>
          </tr>`).join('');
      }


      document.getElementById('teamSearchInput').addEventListener('input', renderTeam);
      document.getElementById('teamRoleFilter').addEventListener('change', renderTeam);
      document.getElementById('openInviteModalBtn').addEventListener('click', () => openModal('inviteModal'));
      document.getElementById('inviteMemberForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('inviteName').value.trim();
        const email = document.getElementById('inviteEmail').value.trim();
        const role = document.getElementById('inviteRole').value;
        teamMembers.unshift({ name, email, role, status: 'Pending', lastActive: 'Just invited' });
        e.target.reset();
        closeModal('inviteModal');
        renderTeam();
        showToast(`Invitation sent to ${name}`);
      });

      // -------------------------------------------------------------------
      // 9. SETTINGS
      // -------------------------------------------------------------------
      const SETTINGS_STORAGE_KEY = 'nexusCoreWorkspaceSettings';
      const settingsNameInput = document.getElementById('settingsWorkspaceName');
      const settingsRegionSelect = document.getElementById('settingsRegion');
      const settingsApiKeyInput = document.getElementById('apiKeyInput');
      const settingsToggles = Array.from(document.querySelectorAll('#page-settings .toggle-checkbox'));

      function loadWorkspaceSettings() {
        try {
          const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
          if (!raw) return;
          const saved = JSON.parse(raw);
          if (saved.workspaceName && typeof saved.workspaceName === 'string') {
            settingsNameInput.value = saved.workspaceName;
            document.getElementById('sidebarWorkspaceName').textContent = saved.workspaceName;
            document.querySelectorAll('.workspace-name-label').forEach((el) => {
              el.textContent = saved.workspaceName;
            });
          }
          if (saved.region && Array.from(settingsRegionSelect.options).some((opt) => opt.value === saved.region)) {
            settingsRegionSelect.value = saved.region;
          }
          if (Array.isArray(saved.notifications)) {
            settingsToggles.forEach((toggle, idx) => {
              if (typeof saved.notifications[idx] === 'boolean') {
                toggle.checked = saved.notifications[idx];
              }
            });
          }
          if (saved.apiKey && typeof saved.apiKey === 'string') {
            settingsApiKeyInput.value = saved.apiKey;
          }
        } catch (err) {
          // Ignore storage read errors in restricted environments
        }
      }

      function saveWorkspaceSettings() {
        const newName = settingsNameInput.value.trim() || 'Northstar Labs';
        settingsNameInput.value = newName;
        document.getElementById('sidebarWorkspaceName').textContent = newName;
        document.querySelectorAll('.workspace-name-label').forEach((el) => {
          el.textContent = newName;
        });

        const payload = {
          workspaceName: newName,
          region: settingsRegionSelect.value,
          notifications: settingsToggles.map((toggle) => toggle.checked),
          apiKey: settingsApiKeyInput.value
        };

        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
          return { ok: true };
        } catch (err) {
          return { ok: false, reason: 'storage' };
        }
      }

      document.getElementById('copyApiKeyBtn').addEventListener('click', () => {
        settingsApiKeyInput.select();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(settingsApiKeyInput.value).catch(() => document.execCommand('copy'));
        } else {
          document.execCommand('copy');
        }
        showToast('API key copied to clipboard');
      });
      document.getElementById('regenApiKeyBtn').addEventListener('click', () => {
        const randHex = () => Math.random().toString(16).substring(2, 6);
        settingsApiKeyInput.value = `nxc_live_${randHex()}••••••••••••${randHex()}`;
        showToast('New API key generated — click Save Changes to save');
      });
      document.getElementById('saveSettingsBtn').addEventListener('click', () => {
        const res = saveWorkspaceSettings();
        if (res && res.ok) {
          showToast('All workspace settings saved');
        } else if (res && res.reason === 'duplicate') {
          showToast(`Workspace "${res.name}" already exists`, 'error');
        } else {
          showToast('Save failed: browser storage unavailable or full', 'error');
        }
      });

      loadWorkspaceSettings();


      // -------------------------------------------------------------------
      // INITIALIZE ALL MODULES
      // -------------------------------------------------------------------
      updateOverviewAndAnalytics();
      isInitialLoad = false;
      renderDataExplorer();
      updateAIOverview();
      renderAIModels();
      updateAIDetails();
      renderApiLogs();
      renderTeam();

      // -------------------------------------------------------------------
      // 10. ACCESSIBILITY PATCH (NAVIGATION, MODALS, FOCUS & MOTION)
      // -------------------------------------------------------------------

      // Keyboard vs Touch/Mouse detection (no thick border on tap/click)
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') document.body.classList.add('keyboard-navigation');
      });
      document.addEventListener('pointerdown', () => {
        document.body.classList.remove('keyboard-navigation');
      });
            
      const prefersReducedMotion = () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const FOCUSABLE_SELECTOR =
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

      // A. Reduced Motion + Clean Focus in Page Navigation
      navigateTo = function (pageName, activeBtn) {
        const target = document.getElementById('page-' + pageName);
        if (!target || !activeBtn) return;
        pages.forEach((p) => p.classList.toggle('active', p === target));
        navButtons.forEach((btn) => {
          const isAct = btn === activeBtn;
          btn.classList.toggle('active', isAct);
          if (isAct) {
            btn.className = 'nav-btn active w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[13.5px] font-medium transition-all border border-[#24463e] bg-[#142722] text-nexus-accent';
            btn.setAttribute('aria-current', 'page');
          } else {
            btn.className = 'nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[13.5px] font-medium transition-all border border-transparent text-slate-400 hover:bg-nexus-raised hover:text-nexus-text';
            btn.removeAttribute('aria-current');
          }
        });
        breadcrumb.textContent = activeBtn.querySelector('span:last-child').textContent.trim();
        closeSidebar();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        const heading = target.querySelector('h1');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
        }
      };

      // B. Sidebar ARIA & Focus Management (Open -> Active Nav / Close -> Menu Button)
      let sidebarWasOpen = !sidebar.classList.contains('-translate-x-full');
      new MutationObserver(() => {
        const isNowOpen = !sidebar.classList.contains('-translate-x-full');
        if (isNowOpen === sidebarWasOpen) return;
        sidebarWasOpen = isNowOpen;

        menuToggle.setAttribute('aria-expanded', String(isNowOpen));
        menuToggle.setAttribute('aria-label', isNowOpen ? 'Close navigation' : 'Open navigation');
        sidebarOverlay.setAttribute('aria-hidden', String(!isNowOpen));

        if (isNowOpen && window.innerWidth < 1024) {
          const activeNav = sidebar.querySelector('.nav-btn[aria-current="page"]');
          if (activeNav) activeNav.focus();
        } else if (!isNowOpen && window.innerWidth < 1024 && !activeModalId) {
          if (sidebar.contains(document.activeElement) || document.activeElement === document.body) {
            menuToggle.focus();
          }
        }
      }).observe(sidebar, { attributes: true, attributeFilter: ['class'] });

      // C. Modal Accessibility (ARIA + Focus Trap + Focus Restore)
      const modalIds = ['helpModal', 'recordModal', 'apiLogModal', 'inviteModal'];
      let activeModalId = null;
      let lastModalTrigger = null;

      modalIds.forEach((id) => {
        const modal = document.getElementById(id);
        if (!modal) return;
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        const heading = modal.querySelector('h3');
        if (heading) {
          if (!heading.id) heading.id = id + 'Title';
          modal.setAttribute('aria-labelledby', heading.id);
        }
        modal.querySelectorAll('[data-close-modal]').forEach((btn) => {
          btn.setAttribute('type', 'button');
          if (!btn.getAttribute('aria-label') && btn.textContent.trim() === '×') {
            btn.setAttribute('aria-label', 'Close modal');
          }
        });
      });

      openModal = function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        lastModalTrigger = document.activeElement;
        activeModalId = id;
        el.classList.remove('hidden');
        el.classList.add('flex');
        document.body.classList.add('overflow-hidden');

        requestAnimationFrame(() => {
          const firstFocus =
            el.querySelector('input:not([readonly]), select, textarea') ||
            el.querySelector(FOCUSABLE_SELECTOR);
          if (firstFocus) firstFocus.focus();
        });
      };

      closeModal = function (id) {
        const el = document.getElementById(id);
        if (!el || el.classList.contains('hidden')) return;
        el.classList.add('hidden');
        el.classList.remove('flex');
        if (sidebar.classList.contains('-translate-x-full')) {
          document.body.classList.remove('overflow-hidden');
        }
        if (activeModalId === id) {
          activeModalId = null;
          if (lastModalTrigger && typeof lastModalTrigger.focus === 'function' && document.contains(lastModalTrigger)) {
            lastModalTrigger.focus();
          }
          lastModalTrigger = null;
        }
      };

      // Focus Trap inside active Modal (Tab / Shift+Tab)
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab' || !activeModalId) return;
        const modal = document.getElementById(activeModalId);
        if (!modal) return;
        const focusables = Array.from(modal.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      });

      // D. Keyboard Accessibility for Tables, Sort Headers, Charts & Distribution Bars
      function enhanceKeyboardElements() {
        document.querySelectorAll(
          'th.sortable, #dataTableBody tr[data-record-id], #aiModelsTableBody tr[data-model-id], #apiLogsTableBody tr[data-log-id], .overview-bar, .dist-item'
        ).forEach((el) => {
          if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
          if (!el.hasAttribute('role') && el.tagName !== 'TH') el.setAttribute('role', 'button');
        });
      }

      enhanceKeyboardElements();

      ['dataTableBody', 'aiModelsTableBody', 'apiLogsTableBody', 'analyticsEventsByType', 'analyticsEventsBySource'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          new MutationObserver(enhanceKeyboardElements).observe(el, { childList: true });
        }
      });

      // Enter / Space activation for keyboard-accessible rows, headers & chart items
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const target = e.target.closest(
          'th.sortable, tr[data-record-id], tr[data-model-id], tr[data-log-id], .overview-bar, .dist-item'
        );
        if (!target) return;
        e.preventDefault();
        target.click();
      });

      // Keyboard focus shows chart/distribution details automatically
      document.addEventListener('focusin', (e) => {
        const bar = e.target.closest('.overview-bar, .trend-col, .dist-item');
        if (bar) bar.dispatchEvent(new Event('mouseenter'));
      });
      document.addEventListener('focusout', (e) => {
        if (e.target.closest('.overview-bar')) {
          chartTooltip.classList.add('hidden');
        }
      });

      // -------------------------------------------------------------------
      // 11. CONSOLIDATED OPERATIONAL VIEW (LIVE SYNC IN OVERVIEW)
      // -------------------------------------------------------------------
      let opsHealthFilter = 'all';
      let opsEventFilter = 'all';
      let opsEventsExpanded = false;

      const prevOpsProviderStatus = { ...providerStatus };
      const prevOpsAiModels = Object.fromEntries(
        aiModels.map((m) => [m.id, { status: m.status, deployment: m.deployment, strategy: m.strategy }])
      );
      const opsAiEvents = [
        {
          source: 'ai',
          sourceLabel: 'AI Providers',
          tone: 'accent',
          title: `AI Providers ready (${Object.keys(providerStatus).length} Operational)`,
          detail: Object.keys(providerStatus).join(' · ') + ' verified nominal.',
          at: new Date(Date.now() - 6 * 60000),
          page: 'ai'
        },
        ...aiModels.slice(0, 4).map((m, idx) => ({
          source: 'ai',
          sourceLabel: `AI Model · ${m.id}`,
          tone: getAvailability(m) === 'Available' ? 'accent' : (getAvailability(m) === 'Limited' ? 'amber' : 'danger'),
          title: `${m.name} (${m.status} · ${m.deployment})`,
          detail: `${m.provider} · Availability: ${getAvailability(m)} · Utilization: ${m.utilization}%`,
          at: new Date(Date.now() - (idx * 5 + 3) * 60000),
          page: 'ai',
          modelId: m.id
        }))
      ];

      function trackAiOpsChanges() {
        const now = new Date();
        Object.entries(providerStatus).forEach(([prov, st]) => {
          const prev = prevOpsProviderStatus[prov];
          if (prev !== st) {
            opsAiEvents.unshift({
              source: 'ai',
              sourceLabel: 'AI Provider',
              tone: st === 'Outage' ? 'danger' : (st === 'Degraded' ? 'amber' : 'accent'),
              title: `${prov}: ${prev} → ${st}`,
              detail: `Simulated provider status changed to ${st}.`,
              at: now,
              page: 'ai'
            });
            prevOpsProviderStatus[prov] = st;
          }
        });
        aiModels.forEach((m) => {
          const prev = prevOpsAiModels[m.id];
          if (!prev) return;
          if (prev.status !== m.status) {
            opsAiEvents.unshift({
              source: 'ai',
              sourceLabel: `AI Model · ${m.id}`,
              tone: m.status === 'Active' ? 'accent' : 'amber',
              title: `${m.name}: ${prev.status} → ${m.status}`,
              detail: `${m.provider} · Deployment: ${m.deployment} · Availability: ${getAvailability(m)}`,
              at: now,
              page: 'ai',
              modelId: m.id
            });
          } else if (prev.deployment !== m.deployment || prev.strategy !== m.strategy) {
            opsAiEvents.unshift({
              source: 'ai',
              sourceLabel: `AI Model · ${m.id}`,
              tone: 'blue',
              title: `${m.name} configuration updated`,
              detail: `Deployment: ${m.deployment} · Strategy: ${m.strategy} · Availability: ${getAvailability(m)}`,
              at: now,
              page: 'ai',
              modelId: m.id
            });
          }
          prevOpsAiModels[m.id] = { status: m.status, deployment: m.deployment, strategy: m.strategy };
        });
        if (opsAiEvents.length > 20) opsAiEvents.length = 20;
      }

      function jumpToOpsPage(pageName, scrollTargetId = null) {
        const btn = Array.from(navButtons).find((b) => b.dataset.page === pageName);
        if (!btn) return;
        navigateTo(pageName, btn);
        if (scrollTargetId) {
          setTimeout(() => {
            const target = document.getElementById(scrollTargetId);
            if (target) {
              target.scrollIntoView({
                behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                block: 'start'
              });
            }
          }, 80);
        }
      }

      function buildConsolidatedEvents() {
        const events = [];

        // 1. Infrastructure service state transitions
        infraServices.forEach((s) => {
          (s.statusHistory || []).forEach((ev) => {
            events.push({
              source: 'infra',
              sourceLabel: 'Infrastructure',
              tone: ev.to === 'Down' ? 'danger' : (ev.to === 'Degraded' ? 'amber' : 'accent'),
              title: `${s.name}: ${ev.from} → ${ev.to}`,
              detail: ev.reason || `${s.activeNodes}/${s.totalNodes} nodes · ${s.latencyMs} ms`,
              at: ev.at instanceof Date ? ev.at : new Date(ev.at),
              page: 'infrastructure',
              serviceId: s.id
            });
          });
        });

        // 2. Incident timeline updates
        infraIncidents.forEach((inc) => {
          (inc.timeline || []).forEach((ev) => {
            const isReopen = /reopened/i.test(ev.label);
            const isResolved = /→\s*resolved/i.test(ev.label);
            const tone = ev.type === 'created' || isReopen
              ? 'danger'
              : (isResolved ? 'accent' : (ev.type === 'note' ? 'amber' : 'blue'));
            events.push({
              source: 'incident',
              sourceLabel: `Incident · ${inc.id}`,
              tone,
              title: `${inc.id} · ${ev.label}`,
              detail: `${inc.title} — ${ev.detail}`,
              at: ev.at instanceof Date ? ev.at : new Date(ev.at),
              page: 'infrastructure',
              incidentId: inc.id
            });
          });
        });

        // 3. API logs (prioritize errors + latest calls)
        apiLogs.slice(0, 12).forEach((l) => {
          const tone = l.status >= 500 ? 'danger' : (l.status >= 400 ? 'amber' : 'blue');
          events.push({
            source: 'api',
            sourceLabel: 'API Gateway',
            tone,
            title: `${l.method} ${l.endpoint} · HTTP ${l.status}`,
            detail: `${l.id} · Client: ${l.client} · Latency: ${l.latency} ms`,
            at: l.time instanceof Date ? l.time : new Date(l.time),
            page: 'logs'
          });
        });

        opsAiEvents.forEach((ev) => events.push(ev));
        return events.sort((a, b) => b.at - a.at);
      }

      function renderOpsConsolidatedView() {
        if (!document.getElementById('opsConsolidatedHub')) return;

        // --- A. Infrastructure Summary ---
        const totalSvc = infraServices.length;
        const healthySvc = infraServices.filter((s) => s.status === 'Healthy').length;
        const degradedSvc = infraServices.filter((s) => s.status === 'Degraded').length;
        const downSvc = infraServices.filter((s) => s.status === 'Down').length;
        const activeNodes = infraServices.reduce((sum, s) => sum + s.activeNodes, 0);
        const totalNodes = infraServices.reduce((sum, s) => sum + s.totalNodes, 0);
        const avgUptime = totalSvc ? infraServices.reduce((sum, s) => sum + s.uptimePct, 0) / totalSvc : 0;
        const avgCpu = totalSvc ? Math.round(infraServices.reduce((sum, s) => sum + s.cpuPct, 0) / totalSvc) : 0;
        const avgMem = totalSvc ? Math.round(infraServices.reduce((sum, s) => sum + s.memPct, 0) / totalSvc) : 0;
        const nodeCapPct = totalNodes ? Math.round((activeNodes / totalNodes) * 100) : 0;

        document.getElementById('opsSumInfraHealth').textContent = `${healthySvc} / ${totalSvc} Healthy`;
        document.getElementById('opsSumInfraMeta').textContent = downSvc > 0
          ? `${downSvc} down · ${degradedSvc} degraded · Probe #${infraCheckCycle}`
          : (degradedSvc > 0 ? `${degradedSvc} degraded monitored · Probe #${infraCheckCycle}` : `All regional clusters nominal · Probe #${infraCheckCycle}`);
        document.getElementById('opsSumInfraNodes').textContent = `${activeNodes} / ${totalNodes} (${nodeCapPct}%)`;
        document.getElementById('opsSumInfraUptime').textContent = `${avgUptime.toFixed(2)}%`;

        // --- B. AI Intelligence Summary ---
        const activeModels = aiModels.filter((m) => m.status === 'Active');
        const availModels = aiModels.filter((m) => getAvailability(m) === 'Available').length;
        const aiHealth = activeModels.length
          ? activeModels.reduce((sum, m) => sum + getModelHealthScore(m), 0) / activeModels.length
          : 0;
        const provEntries = Object.entries(providerStatus);
        const provUp = provEntries.filter(([, st]) => st === 'Operational').length;
        const avgAiUtil = activeModels.length
          ? Math.round(activeModels.reduce((sum, m) => sum + (Number(m.utilization) || 0), 0) / activeModels.length)
          : 0;

        document.getElementById('opsSumAiHealth').textContent = `${aiHealth.toFixed(1)}% Health`;
        document.getElementById('opsSumAiMeta').textContent = `${activeModels.length} active · ${aiModels.length - activeModels.length} inactive of ${aiModels.length} models`;
        document.getElementById('opsSumAiAvail').textContent = `${availModels} / ${aiModels.length} Ready`;
        document.getElementById('opsSumAiProviders').textContent = `${provUp} / ${provEntries.length} Operational`;

        // --- C. API Gateway Summary ---
        const totalApi = apiLogs.length;
        const okApi = apiLogs.filter((l) => l.status < 300).length;
        const failApi = totalApi - okApi;
        const apiSuccessPct = totalApi ? ((okApi / totalApi) * 100).toFixed(1) : '0.0';
        const apiAvgLat = totalApi ? Math.round(apiLogs.reduce((sum, l) => sum + l.latency, 0) / totalApi) : 0;

        document.getElementById('opsSumApiSuccess').textContent = `${apiSuccessPct}% Success`;
        document.getElementById('opsSumApiMeta').textContent = `${okApi} of ${totalApi} recorded requests returned 2xx`;
        document.getElementById('opsSumApiFailed').textContent = `${failApi} ${failApi === 1 ? 'error' : 'errors'}`;
        document.getElementById('opsSumApiLatency').textContent = `${apiAvgLat} ms`;

        // --- D. Consolidated Service Health (Infra + AI Providers) ---
        const mapProvHealth = (st) => (st === 'Operational' ? 'Healthy' : (st === 'Degraded' ? 'Degraded' : 'Down'));
        const provHealthy = provEntries.filter(([, st]) => mapProvHealth(st) === 'Healthy').length;
        const provDegraded = provEntries.filter(([, st]) => mapProvHealth(st) === 'Degraded').length;
        const provDown = provEntries.filter(([, st]) => mapProvHealth(st) === 'Down').length;
        const totalHealthy = healthySvc + provHealthy;
        const totalDegraded = degradedSvc + provDegraded;
        const totalDown = downSvc + provDown;

        document.getElementById('opsHealthHealthyCount').textContent = totalHealthy;
        document.getElementById('opsHealthDegradedCount').textContent = totalDegraded;
        document.getElementById('opsHealthDownCount').textContent = totalDown;

        const healthBadgeEl = document.getElementById('opsHealthBadge');
        if (healthBadgeEl) {
          const overall = totalDown > 0
            ? { label: 'Critical Outage', cls: 'bg-rose-500/15 text-nexus-danger border-rose-500/30', dot: 'bg-nexus-danger' }
            : (totalDegraded > 0
              ? { label: 'Partial Degradation', cls: 'bg-amber-500/15 text-nexus-amber border-amber-500/30', dot: 'bg-nexus-amber' }
              : { label: 'All Systems Operational', cls: 'bg-emerald-500/15 text-nexus-accent border-emerald-500/30', dot: 'bg-nexus-accent' });
          healthBadgeEl.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${overall.cls}"><span class="w-1.5 h-1.5 rounded-full ${overall.dot}"></span>${overall.label}</span>`;
        }

        const svcFiltered = infraServices.filter((s) => opsHealthFilter === 'all' || s.status === opsHealthFilter);
        const svcGridEl = document.getElementById('opsServiceHealthGrid');
        svcGridEl.innerHTML = svcFiltered.length
          ? svcFiltered.map((s) => `
              <button
                type="button"
                data-ops-service="${escInc(s.id)}"
                class="w-full text-left p-3 rounded-xl bg-nexus-raised hover:bg-[#1a2535] border border-nexus-border hover:border-nexus-accent/45 transition"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-semibold text-nexus-text truncate">${escInc(s.name)}</div>
                    <div class="text-[10px] font-mono text-nexus-muted mt-0.5">${escInc(s.region)} · ${s.activeNodes}/${s.totalNodes} nodes</div>
                  </div>
                  <div class="shrink-0">${infraStatusBadge(s.status)}</div>
                </div>
                <div class="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-nexus-border/50 text-[10px] font-mono text-nexus-muted tabular-nums">
                  <span>${s.latencyMs} ms</span>
                  <span>${s.uptimePct.toFixed(2)}% up</span>
                  <span>${s.errorRatePct.toFixed(2)}% err</span>
                </div>
              </button>`).join('')
          : `<div class="sm:col-span-2 p-5 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-muted">No services currently in ${escInc(opsHealthFilter)} state.</div>`;

        const provStripEl = document.getElementById('opsProviderHealthStrip');
        if (provStripEl) {
          const provFiltered = provEntries.filter(([, st]) => opsHealthFilter === 'all' || mapProvHealth(st) === opsHealthFilter);
          provStripEl.innerHTML = provFiltered.length
            ? provFiltered.map(([prov, st]) => `
              <div class="p-2.5 rounded-xl bg-nexus-raised border border-nexus-border flex flex-col gap-1.5">
                <span class="text-[11px] font-semibold text-nexus-text truncate">${escInc(prov)}</span>
                <div>${statusBadge(st)}</div>
              </div>`).join('')
            : `<div class="col-span-2 sm:col-span-4 p-3 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-[11px] text-nexus-muted">No AI providers currently in ${escInc(opsHealthFilter)} state.</div>`;
        }

        // --- E. Consolidated Incident Summary ---
        const totalInc = infraIncidents.length;
        const activeIncList = infraIncidents.filter((i) => i.status !== 'Resolved');
        const resolvedInc = totalInc - activeIncList.length;

        document.getElementById('opsIncTotal').textContent = totalInc;
        document.getElementById('opsIncActive').textContent = activeIncList.length;
        document.getElementById('opsIncResolved').textContent = resolvedInc;

        const sevDefs = [
          { key: 'Critical', textCls: 'text-nexus-danger', barCls: 'bg-nexus-danger' },
          { key: 'High', textCls: 'text-nexus-amber', barCls: 'bg-nexus-amber' },
          { key: 'Medium', textCls: 'text-nexus-blue', barCls: 'bg-nexus-blue' },
          { key: 'Low', textCls: 'text-nexus-muted', barCls: 'bg-slate-400' }
        ];
        document.getElementById('opsIncSeverityBars').innerHTML = sevDefs.map((sv) => {
          const allCount = infraIncidents.filter((i) => i.severity === sv.key).length;
          const actCount = activeIncList.filter((i) => i.severity === sv.key).length;
          const pct = totalInc ? Math.round((allCount / totalInc) * 100) : 0;
          return `
            <div>
              <div class="flex items-center justify-between text-xs mb-1">
                <span class="font-semibold ${sv.textCls}">${sv.key}</span>
                <span class="font-mono text-[11px] text-nexus-muted tabular-nums">${actCount} active / ${allCount} total</span>
              </div>
              <div class="h-1.5 rounded-full bg-nexus-raised overflow-hidden">
                <div class="h-full rounded-full transition-all duration-300 ${sv.barCls}" style="width:${pct}%"></div>
              </div>
            </div>`;
        }).join('');

        const activeIncContainer = document.getElementById('opsActiveIncList');
        activeIncContainer.innerHTML = activeIncList.length
          ? activeIncList.slice(0, 3).map((inc) => `
              <button
                type="button"
                data-ops-incident="${escInc(inc.id)}"
                class="w-full text-left p-3 rounded-xl bg-nexus-raised hover:bg-[#1a2535] border border-nexus-border hover:border-nexus-accent/45 transition"
              >
                <div class="flex flex-wrap items-center justify-between gap-1.5">
                  <span class="font-mono text-[10px] font-bold text-nexus-accent">${escInc(inc.id)}</span>
                  <div class="flex items-center gap-1">${incSeverityBadge(inc.severity)}${incStatusBadge(inc.status)}</div>
                </div>
                <div class="text-xs font-semibold text-nexus-text mt-1.5 truncate">${escInc(inc.title)}</div>
                <div class="text-[10px] text-nexus-muted mt-0.5 truncate">${escInc(getIncServiceLabel(inc.serviceId))}</div>
              </button>`).join('')
          : '<div class="p-4 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-accent">All incidents are currently resolved.</div>';

        // --- F. Dedicated Resource Utilization View ---
        document.getElementById('opsResAvgCpu').textContent = `${avgCpu}%`;
        document.getElementById('opsResAvgMem').textContent = `${avgMem}%`;
        document.getElementById('opsResNodeCap').textContent = `${nodeCapPct}%`;
        document.getElementById('opsResAiUtil').textContent = `${avgAiUtil}%`;

        document.getElementById('opsInfraResourceList').innerHTML = infraServices.map((s) => {
          const cpuCls = s.cpuPct >= 80 ? 'bg-nexus-amber' : 'bg-nexus-blue';
          const memCls = s.memPct >= 80 ? 'bg-nexus-danger' : 'bg-nexus-accent';
          return `
            <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border">
              <div class="flex items-center justify-between gap-2 text-xs mb-2">
                <span class="font-semibold text-nexus-text truncate">${escInc(s.name)}</span>
                <span class="font-mono text-[10px] text-nexus-muted tabular-nums shrink-0">${s.activeNodes}/${s.totalNodes} nodes</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <div class="flex justify-between text-[10px] mb-1">
                    <span class="text-nexus-muted">CPU</span>
                    <span class="font-mono text-nexus-text tabular-nums">${s.cpuPct}%</span>
                  </div>
                  <div class="h-1.5 rounded-full bg-nexus-bg overflow-hidden">
                    <div class="h-full rounded-full transition-all duration-300 ${cpuCls}" style="width:${s.cpuPct}%"></div>
                  </div>
                </div>
                <div>
                  <div class="flex justify-between text-[10px] mb-1">
                    <span class="text-nexus-muted">Memory</span>
                    <span class="font-mono text-nexus-text tabular-nums">${s.memPct}%</span>
                  </div>
                  <div class="h-1.5 rounded-full bg-nexus-bg overflow-hidden">
                    <div class="h-full rounded-full transition-all duration-300 ${memCls}" style="width:${s.memPct}%"></div>
                  </div>
                </div>
              </div>
            </div>`;
        }).join('');

        document.getElementById('opsAiResourceList').innerHTML = activeModels.length
          ? activeModels.map((m) => `
              <div>
                <div class="flex items-center justify-between text-xs mb-1">
                  <span class="text-nexus-text font-medium truncate">${escInc(m.name)} <span class="text-[10px] text-nexus-muted">(${escInc(m.provider)})</span></span>
                  <span class="font-mono text-[11px] text-nexus-purple tabular-nums shrink-0">${m.utilization}%</span>
                </div>
                <div class="h-1.5 rounded-full bg-nexus-raised overflow-hidden">
                  <div class="h-full rounded-full bg-nexus-purple transition-all duration-300" style="width:${m.utilization}%"></div>
                </div>
              </div>`).join('')
          : '<div class="text-xs text-nexus-muted">No active AI models currently consuming compute.</div>';

        // --- G. Dedicated Operational Events View ---
        const allEvents = buildConsolidatedEvents();
        const filteredEvents = allEvents.filter((ev) => opsEventFilter === 'all' || ev.source === opsEventFilter);
        const visibleEvents = opsEventsExpanded ? filteredEvents.slice(0, 24) : filteredEvents.slice(0, 6);

        document.getElementById('opsEventsCount').textContent = `${filteredEvents.length} ${filteredEvents.length === 1 ? 'event' : 'events'}`;
        const eventsListEl = document.getElementById('opsEventsList');
        eventsListEl.innerHTML = visibleEvents.length
          ? visibleEvents.map((ev) => {
              const dotCls = ev.tone === 'danger'
                ? 'bg-nexus-danger'
                : (ev.tone === 'amber' ? 'bg-nexus-amber' : (ev.tone === 'accent' ? 'bg-nexus-accent' : 'bg-nexus-blue'));
              const tagCls = ev.source === 'incident'
                ? 'text-nexus-amber bg-amber-500/10 border-amber-500/30'
                : (ev.source === 'api'
                  ? 'text-nexus-purple bg-purple-500/10 border-purple-500/30'
                  : (ev.source === 'ai'
                    ? 'text-nexus-blue bg-blue-500/10 border-blue-500/30'
                    : 'text-nexus-accent bg-emerald-500/10 border-emerald-500/30'));
              const navAttr = ev.incidentId
                ? `data-ops-incident="${escInc(ev.incidentId)}"`
                : (ev.serviceId
                  ? `data-ops-service="${escInc(ev.serviceId)}"`
                  : (ev.modelId
                    ? `data-ops-model="${escInc(ev.modelId)}"`
                    : `data-ops-jump="${escInc(ev.page || 'overview')}"`));
              return `
                <li>
                  <button type="button" ${navAttr} class="w-full text-left p-3 rounded-xl bg-nexus-raised hover:bg-[#1a2535] border border-nexus-border hover:border-nexus-accent/45 transition">
                    <div class="flex flex-col gap-1">
                      <div class="flex flex-wrap items-center justify-between gap-1.5">
                        <span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ${tagCls}">${escInc(ev.sourceLabel)}</span>
                        <span class="font-mono text-[10px] text-nexus-muted tabular-nums">${fmtIncDateTime(ev.at)}</span>
                      </div>
                      <div class="flex items-center gap-2 mt-1 min-w-0">
                        <span class="w-2 h-2 rounded-full shrink-0 ${dotCls}"></span>
                        <strong class="text-nexus-text text-xs leading-snug">${escInc(ev.title)}</strong>
                      </div>
                    </div>
                    <p class="text-[11px] text-nexus-muted mt-1 leading-relaxed">${escInc(ev.detail)}</p>
                  </button>
                </li>`;
            }).join('')
          : '<li class="p-5 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-muted">No operational events match this filter.</li>';

        const evToggleBtn = document.getElementById('opsEventsToggleBtn');
        if (evToggleBtn) {
          if (filteredEvents.length > 6) {
            evToggleBtn.classList.remove('hidden');
            const maxCap = Math.min(24, filteredEvents.length);
            evToggleBtn.textContent = opsEventsExpanded
              ? 'Show latest 6 events'
              : `Show latest ${maxCap} events`;
          } else {
            evToggleBtn.classList.add('hidden');
          }
        }

        const syncEl = document.getElementById('opsLastSync');
        if (syncEl) syncEl.textContent = `Synced ${new Date().toLocaleTimeString()}`;
      }

      // Interactive Controls for Consolidated Operational View
      document.getElementById('opsSyncNowBtn')?.addEventListener('click', () => {
        runInfraHealthChecks(false);
        showToast('Consolidated operational state synced');
      });

      document.getElementById('opsConsolidatedHub')?.addEventListener('click', (e) => {
        const jumpBtn = e.target.closest('[data-ops-jump]');
        if (jumpBtn) {
          jumpToOpsPage(jumpBtn.dataset.opsJump, jumpBtn.dataset.opsScroll || null);
          return;
        }
        const svcBtn = e.target.closest('[data-ops-service]');
        if (svcBtn) {
          const regEl = document.getElementById('infraRegionFilter');
          if (regEl) regEl.value = 'all';
          selectedInfraServiceId = svcBtn.dataset.opsService;
          renderInfra();
          jumpToOpsPage('infrastructure', 'infraServiceDetails');
          return;
        }
        const incBtn = e.target.closest('[data-ops-incident]');
        if (incBtn) {
          document.getElementById('incSearchInput').value = '';
          document.getElementById('incSeverityFilter').value = 'all';
          document.getElementById('incStatusFilter').value = 'all';
          document.getElementById('incServiceFilter').value = 'all';
          selectedIncidentId = incBtn.dataset.opsIncident;
          incTimelineExpanded = false;
          renderIncidents();
          jumpToOpsPage('infrastructure', 'infraIncidentModule');
          return;
        }
        const modelBtn = e.target.closest('[data-ops-model]');
        if (modelBtn) {
          document.getElementById('aiModelSearch').value = '';
          document.getElementById('aiModelStatusFilter').value = 'all';
          document.getElementById('aiModelProviderFilter').value = 'all';
          selectedModelId = modelBtn.dataset.opsModel;
          renderAIModels();
          updateAIDetails();
          jumpToOpsPage('ai');
        }
      });

      document.getElementById('opsHealthFilterBtns')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-ops-health-filter]');
        if (!btn) return;
        opsHealthFilter = btn.dataset.opsHealthFilter;
        document.querySelectorAll('#opsHealthFilterBtns button[data-ops-health-filter]').forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-pressed', String(active));
          b.className = active
            ? 'h-7 px-2.5 rounded-lg border border-nexus-accent/50 bg-nexus-accent/15 text-nexus-accent text-[11px] font-semibold transition'
            : 'h-7 px-2.5 rounded-lg border border-nexus-border bg-nexus-raised text-nexus-muted hover:text-nexus-text text-[11px] font-semibold transition';
        });
        renderOpsConsolidatedView();
      });

      document.getElementById('opsEventFilterBtns')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-ops-event-filter]');
        if (!btn) return;
        opsEventFilter = btn.dataset.opsEventFilter;
        opsEventsExpanded = false;
        document.querySelectorAll('#opsEventFilterBtns button[data-ops-event-filter]').forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-pressed', String(active));
          b.className = active
            ? 'h-7 px-2.5 rounded-lg border border-nexus-accent/50 bg-nexus-accent/15 text-nexus-accent text-[11px] font-semibold transition'
            : 'h-7 px-2.5 rounded-lg border border-nexus-border bg-nexus-raised text-nexus-muted hover:text-nexus-text text-[11px] font-semibold transition';
        });
        renderOpsConsolidatedView();
      });

      document.getElementById('opsEventsToggleBtn')?.addEventListener('click', () => {
        opsEventsExpanded = !opsEventsExpanded;
        renderOpsConsolidatedView();
      });

      // Automatic Live Sync Hooks (Zero edits to existing module functions)
      const _origRenderInfra = renderInfra;
      renderInfra = function () {
        _origRenderInfra.apply(this, arguments);
        renderOpsConsolidatedView();
      };

      const _origRenderIncidents = renderIncidents;
      renderIncidents = function () {
        _origRenderIncidents.apply(this, arguments);
        renderOpsConsolidatedView();
      };

      const _origUpdateAIOverview = updateAIOverview;
      updateAIOverview = function () {
        _origUpdateAIOverview.apply(this, arguments);
        trackAiOpsChanges();
        renderOpsConsolidatedView();
      };

      const _origRenderApiLogs = renderApiLogs;
      renderApiLogs = function () {
        _origRenderApiLogs.apply(this, arguments);
        renderOpsConsolidatedView();
      };

      const _origNavigateTo = navigateTo;
      navigateTo = function (pageName, activeBtn) {
        _origNavigateTo.apply(this, arguments);
        if (pageName === 'overview') renderOpsConsolidatedView();
      };

      renderOpsConsolidatedView();

      // -------------------------------------------------------------------
      // 12. WORKSPACE MANAGEMENT (LIST · CREATE · SWITCH · EDIT · STATUS)
      // -------------------------------------------------------------------
      const WS_STORAGE_KEY = 'nexusCoreWorkspaces_v1';
      const WS_REGION_LABELS = {
        'eu-west-1': 'EU-West (Frankfurt)',
        'us-east-1': 'US-East (Virginia)',
        'ap-south-1': 'APAC (Singapore)'
      };

      const wsInitName = (settingsNameInput?.value || 'Northstar Labs').trim() || 'Northstar Labs';
      const wsInitRegion = settingsRegionSelect?.value || 'eu-west-1';
      const wsNowIso = new Date().toISOString();

      const defaultWorkspacesData = [
        {
          id: 'ws_northstar_9f42a',
          name: wsInitName,
          description: 'Primary enterprise intelligence workspace for production AI inference, telemetry pipelines, and core API operations.',
          region: wsInitRegion,
          status: 'Active',
          members: 5,
          createdAt: '2026-08-14T09:00:00.000Z',
          updatedAt: wsNowIso
        },
        {
          id: 'ws_atlas_4d81e',
          name: 'Atlas Core AI',
          description: 'Dedicated model evaluation, vector indexing, and high-throughput GPU inference workloads across US-East clusters.',
          region: 'us-east-1',
          status: 'Active',
          members: 12,
          createdAt: '2026-09-22T11:30:00.000Z',
          updatedAt: '2026-12-03T15:20:00.000Z'
        },
        {
          id: 'ws_horizon_7c19b',
          name: 'Horizon Edge Cloud',
          description: 'Regional APAC analytics ingestion, low-latency gateway routing, and edge observability environment.',
          region: 'ap-south-1',
          status: 'Active',
          members: 8,
          createdAt: '2026-10-10T07:45:00.000Z',
          updatedAt: '2026-12-01T10:15:00.000Z'
        },
        {
          id: 'ws_meridian_2a65f',
          name: 'Meridian Archive',
          description: 'Legacy staging environment kept offline for compliance audits and historical schema validation.',
          region: 'eu-west-1',
          status: 'Inactive',
          members: 3,
          createdAt: '2026-06-05T14:10:00.000Z',
          updatedAt: '2026-11-18T18:05:00.000Z'
        }
      ];

      let wsList = defaultWorkspacesData.map((w) => ({ ...w }));
      let activeWorkspaceId = wsList[0].id;

      const WS_CONTEXT_STORAGE_KEY = 'nexusCoreWorkspaceContexts_v1';
      let wsContexts = {};
      let isSwitchingWorkspace = false;

      const wsBaseTeamSnapshot = JSON.stringify(teamMembers);
      const wsBaseAiSnapshot = JSON.stringify({
        models: aiModels.map((m) => ({ id: m.id, status: m.status, deployment: m.deployment, strategy: m.strategy, utilization: m.utilization })),
        providers: { ...providerStatus }
      });
      const wsBaseInfraSnapshot = JSON.stringify(
        infraServices.map((s) => ({ id: s.id, status: s.status, latencyMs: s.latencyMs, activeNodes: s.activeNodes, cpuPct: s.cpuPct, memPct: s.memPct, errorRatePct: s.errorRatePct, downtimeMinutes30d: s.downtimeMinutes30d, uptimePct: s.uptimePct }))
      );

      function captureCurrentContext() {
        return {
          incSeqCounter,
          incidents: infraIncidents.map((item) => ({
            ...item,
            createdAt: item.createdAt instanceof Date ? item.createdAt.toISOString() : item.createdAt,
            updatedAt: item.updatedAt instanceof Date ? item.updatedAt.toISOString() : item.updatedAt,
            resolvedAt: item.resolvedAt ? (item.resolvedAt instanceof Date ? item.resolvedAt.toISOString() : item.resolvedAt) : null,
            timeline: (item.timeline || []).map((ev) => ({
              ...ev,
              at: ev.at instanceof Date ? ev.at.toISOString() : ev.at
            }))
          })),
          team: teamMembers.map((m) => ({ ...m })),
          aiModels: aiModels.map((m) => ({ id: m.id, status: m.status, deployment: m.deployment, strategy: m.strategy, utilization: m.utilization })),
          providers: { ...providerStatus },
          infra: infraServices.map((s) => ({
            id: s.id,
            status: s.status,
            latencyMs: s.latencyMs,
            activeNodes: s.activeNodes,
            cpuPct: s.cpuPct,
            memPct: s.memPct,
            errorRatePct: s.errorRatePct,
            downtimeMinutes30d: s.downtimeMinutes30d,
            uptimePct: s.uptimePct
          })),
          notifications: settingsToggles.map((t) => t.checked),
          apiKey: settingsApiKeyInput ? settingsApiKeyInput.value : 'nxc_live_98a4••••••••••••7c21'
        };
      }

      function createSeedContextForWorkspace(ws) {
        const now = Date.now();
        const domain = String(ws.name || 'workspace').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'workspace';
        const keyPart = String(ws.id || '0000').slice(-4);
        const baseAi = JSON.parse(wsBaseAiSnapshot);
        const baseInfra = JSON.parse(wsBaseInfraSnapshot);

        if (ws.id === 'ws_atlas_4d81e') {
          return {
            incSeqCounter: 2003,
            incidents: [
              {
                id: 'INC-2002',
                title: 'GPU memory saturation on Inference Cluster EU-West',
                description: 'High batch concurrency in Atlas Core AI spiked inference latency above 170 ms.',
                severity: 'High',
                status: 'Investigating',
                serviceId: 'SVC-INF-01',
                createdAt: new Date(now - 35 * 60000).toISOString(),
                updatedAt: new Date(now - 10 * 60000).toISOString(),
                resolvedAt: null,
                timeline: [
                  { type: 'created', label: 'Incident Created', detail: 'Inference cluster crossed 88% GPU/CPU load.', at: new Date(now - 35 * 60000).toISOString() },
                  { type: 'status', label: 'Open → Investigating', detail: 'Atlas SRE team rebalancing inference shards.', at: new Date(now - 10 * 60000).toISOString() }
                ]
              },
              {
                id: 'INC-2001',
                title: 'Vector index compaction completed',
                description: 'Scheduled re-indexing finished across US-East vector replicas.',
                severity: 'Low',
                status: 'Resolved',
                serviceId: 'SVC-VEC-04',
                createdAt: new Date(now - 5 * 3600000).toISOString(),
                updatedAt: new Date(now - 4 * 3600000).toISOString(),
                resolvedAt: new Date(now - 4 * 3600000).toISOString(),
                timeline: [
                  { type: 'created', label: 'Incident Created', detail: 'Compaction window logged.', at: new Date(now - 5 * 3600000).toISOString() },
                  { type: 'status', label: 'Identified → Resolved', detail: 'Index latency returned to 24 ms.', at: new Date(now - 4 * 3600000).toISOString() }
                ]
              }
            ],
            team: [
              { name: 'Mohd Arif', email: 'arif@atlascore.ai', role: 'Owner', status: 'Active', lastActive: 'Online now' },
              { name: 'Liam O\'Connor', email: 'liam@atlascore.ai', role: 'Admin', status: 'Active', lastActive: '5 min ago' },
              { name: 'Aisha Khan', email: 'aisha@atlascore.ai', role: 'Engineer', status: 'Active', lastActive: '22 min ago' },
              { name: 'Kenji Sato', email: 'kenji@atlascore.ai', role: 'Analyst', status: 'Pending', lastActive: 'Invite sent' }
            ],
            aiModels: baseAi.models.map((m, idx) => ({ ...m, status: idx < 5 ? 'Active' : 'Inactive', utilization: idx < 5 ? Math.min(92, 68 + idx * 5) : 0 })),
            providers: { 'Northstar AI': 'Operational', 'Google': 'Operational', 'Anthropic': 'Operational', 'OpenAI': 'Degraded' },
            infra: baseInfra.map((s) => s.id === 'SVC-INF-01'
              ? { ...s, status: 'Degraded', latencyMs: 176, activeNodes: 23, cpuPct: 88, memPct: 82, errorRatePct: 1.45 }
              : { ...s, status: 'Healthy', latencyMs: Math.max(18, s.latencyMs - 10), cpuPct: Math.min(72, s.cpuPct), memPct: Math.min(68, s.memPct), errorRatePct: 0.06 }),
            notifications: [true, false, true],
            apiKey: `nxc_live_at${keyPart}••••••••••••91c4`
          };
        }

        if (ws.id === 'ws_horizon_7c19b') {
          return {
            incSeqCounter: 3002,
            incidents: [
              {
                id: 'INC-3001',
                title: 'APAC edge proxy cache warm-up delay',
                description: 'Regional edge nodes in Singapore observed brief cache misses during traffic shift.',
                severity: 'Medium',
                status: 'Open',
                serviceId: 'SVC-EDG-06',
                createdAt: new Date(now - 50 * 60000).toISOString(),
                updatedAt: new Date(now - 50 * 60000).toISOString(),
                resolvedAt: null,
                timeline: [
                  { type: 'created', label: 'Incident Created', detail: 'Cache miss ratio rose to 4.2% on APAC edge.', at: new Date(now - 50 * 60000).toISOString() }
                ]
              }
            ],
            team: [
              { name: 'Mohd Arif', email: 'arif@horizonedge.io', role: 'Owner', status: 'Active', lastActive: 'Online now' },
              { name: 'Neha Verma', email: 'neha@horizonedge.io', role: 'Admin', status: 'Active', lastActive: '18 min ago' },
              { name: 'David Park', email: 'david@horizonedge.io', role: 'Engineer', status: 'Active', lastActive: '1 hr ago' }
            ],
            aiModels: baseAi.models.map((m, idx) => ({ ...m, status: idx < 3 ? 'Active' : 'Inactive', utilization: idx < 3 ? 52 + idx * 8 : 0 })),
            providers: { 'Northstar AI': 'Operational', 'Google': 'Operational', 'Anthropic': 'Operational', 'OpenAI': 'Operational' },
            infra: baseInfra.map((s) => ({ ...s, status: 'Healthy', latencyMs: Math.max(16, Math.round(s.latencyMs * 0.8)), cpuPct: Math.max(32, s.cpuPct - 12), memPct: Math.max(30, s.memPct - 10), errorRatePct: 0.04 })),
            notifications: [true, true, true],
            apiKey: `nxc_live_hz${keyPart}••••••••••••4e82`
          };
        }

        // Fresh context for Meridian Archive or any newly created workspace
        return {
          incSeqCounter: 4002,
          incidents: [
            {
              id: 'INC-4001',
              title: `Initial workspace health verification (${ws.name})`,
              description: `Automated provisioning check for ${ws.name} across ${WS_REGION_LABELS[ws.region] || ws.region}.`,
              severity: 'Low',
              status: 'Resolved',
              serviceId: 'SVC-GW-02',
              createdAt: new Date(now - 15 * 60000).toISOString(),
              updatedAt: new Date(now - 5 * 60000).toISOString(),
              resolvedAt: new Date(now - 5 * 60000).toISOString(),
              timeline: [
                { type: 'created', label: 'Incident Created', detail: 'Provisioning probe started.', at: new Date(now - 15 * 60000).toISOString() },
                { type: 'status', label: 'Identified → Resolved', detail: 'Workspace endpoints verified healthy.', at: new Date(now - 5 * 60000).toISOString() }
              ]
            }
          ],
          team: [
            { name: 'Mohd Arif', email: `arif@${domain}.io`, role: 'Owner', status: 'Active', lastActive: 'Online now' }
          ],
          aiModels: baseAi.models.map((m, idx) => ({ ...m, status: idx < 2 ? 'Active' : 'Inactive', utilization: idx < 2 ? 42 + idx * 10 : 0 })),
          providers: { 'Northstar AI': 'Operational', 'Google': 'Operational', 'Anthropic': 'Operational', 'OpenAI': 'Operational' },
          infra: baseInfra.map((s) => ({ ...s, status: 'Healthy', latencyMs: Math.min(55, s.latencyMs), cpuPct: 38, memPct: 35, errorRatePct: 0.03 })),
          notifications: [true, true, false],
          apiKey: `nxc_live_${keyPart}••••••••••••${Math.random().toString(16).slice(2, 6)}`
        };
      }

      function saveActiveWorkspaceContext() {
        if (isSwitchingWorkspace || !activeWorkspaceId) return true;
        wsContexts[activeWorkspaceId] = captureCurrentContext();
        try {
          localStorage.setItem(WS_CONTEXT_STORAGE_KEY, JSON.stringify(wsContexts));
          return true;
        } catch (err) {
          return false;
        }
      }

      function loadWorkspaceContextsFromStorage() {
        try {
          const raw = localStorage.getItem(WS_CONTEXT_STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') wsContexts = parsed;
        } catch (err) {
          // Ignore storage read errors
        }
      }

      function applyWorkspaceContext(ws) {
        if (!ws) return;
        if (!wsContexts[ws.id]) {
          wsContexts[ws.id] = ws.id === 'ws_northstar_9f42a'
            ? captureCurrentContext()
            : createSeedContextForWorkspace(ws);
        }
        const ctx = wsContexts[ws.id];
        isSwitchingWorkspace = true;
        try {
          // 1. Incidents
          const restoredInc = (ctx.incidents || []).map((item) => ({
            ...item,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            resolvedAt: item.resolvedAt ? new Date(item.resolvedAt) : null,
            timeline: (item.timeline || []).map((ev) => ({ ...ev, at: new Date(ev.at) }))
          }));
          infraIncidents.splice(0, infraIncidents.length, ...restoredInc);
          incSeqCounter = Number(ctx.incSeqCounter) || 1005;
          selectedIncidentId = infraIncidents[0] ? infraIncidents[0].id : null;
          incTimelineExpanded = false;

          // 2. Team Members
          const restoredTeam = Array.isArray(ctx.team) && ctx.team.length
            ? ctx.team.map((m) => ({ ...m }))
            : JSON.parse(wsBaseTeamSnapshot);
          teamMembers.splice(0, teamMembers.length, ...restoredTeam);
          ws.members = teamMembers.length;

          // 3. AI Models & Providers
          if (Array.isArray(ctx.aiModels)) {
            ctx.aiModels.forEach((savedM) => {
              const target = aiModels.find((m) => m.id === savedM.id);
              if (!target) return;
              target.status = savedM.status;
              target.deployment = savedM.deployment;
              target.strategy = savedM.strategy;
              target.utilization = savedM.utilization;
            });
          }
          if (ctx.providers && typeof ctx.providers === 'object') {
            Object.keys(providerStatus).forEach((k) => {
              if (ctx.providers[k]) providerStatus[k] = ctx.providers[k];
              prevOpsProviderStatus[k] = providerStatus[k];
            });
          }
          aiModels.forEach((m) => {
            prevOpsAiModels[m.id] = { status: m.status, deployment: m.deployment, strategy: m.strategy };
          });

          // 4. Infrastructure Services
          if (Array.isArray(ctx.infra)) {
            ctx.infra.forEach((savedS) => {
              const target = infraServices.find((s) => s.id === savedS.id);
              if (!target) return;
              target.status = savedS.status;
              target.latencyMs = savedS.latencyMs;
              target.activeNodes = savedS.activeNodes;
              target.cpuPct = savedS.cpuPct;
              target.memPct = savedS.memPct;
              target.errorRatePct = savedS.errorRatePct;
              target.downtimeMinutes30d = savedS.downtimeMinutes30d;
              target.uptimePct = savedS.uptimePct;
            });
          }

          // 5. Settings (Notifications & API Key)
          if (Array.isArray(ctx.notifications)) {
            settingsToggles.forEach((t, i) => {
              if (typeof ctx.notifications[i] === 'boolean') t.checked = ctx.notifications[i];
            });
          }
          if (ctx.apiKey && settingsApiKeyInput) {
            settingsApiKeyInput.value = ctx.apiKey;
          }

          renderInfra();
          renderIncidents();
          updateAIOverview();
          renderAIModels();
          updateAIDetails();
          renderTeam();
          updateOverviewAndAnalytics();
          renderOpsConsolidatedView();
        } finally {
          isSwitchingWorkspace = false;
        }
        saveActiveWorkspaceContext();
      }
            
      function fmtWsDate(iso) {
        const d = iso ? new Date(iso) : null;
        if (!d || Number.isNaN(d.getTime())) return '—';
        return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
      }

      function isDuplicateWorkspaceName(name, excludeId = null) {
        const norm = String(name || '').trim().toLowerCase();
        return wsList.some((w) => w.id !== excludeId && w.name.trim().toLowerCase() === norm);
      }
            
      function generateWorkspaceId(name) {
        const slug = String(name || 'workspace')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 12) || 'workspace';
        const suffix = Math.random().toString(16).slice(2, 7);
        return `ws_${slug}_${suffix}`;
      }

      function saveWorkspacesToStorage() {
        try {
          localStorage.setItem(WS_STORAGE_KEY, JSON.stringify({
            activeId: activeWorkspaceId,
            workspaces: wsList
          }));
          return true;
        } catch (err) {
          return false;
        }
      }

      function loadWorkspacesFromStorage() {
        try {
          const raw = localStorage.getItem(WS_STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (!parsed || !Array.isArray(parsed.workspaces) || !parsed.workspaces.length) return;

          const restored = parsed.workspaces
            .filter((item) => item && item.id && item.name)
            .map((item) => ({
              id: String(item.id),
              name: String(item.name),
              description: String(item.description || 'Enterprise intelligence workspace.'),
              region: Object.prototype.hasOwnProperty.call(WS_REGION_LABELS, item.region) ? item.region : 'eu-west-1',
              status: item.status === 'Inactive' ? 'Inactive' : 'Active',
              members: Math.max(1, Number(item.members) || 1),
              createdAt: item.createdAt || wsNowIso,
              updatedAt: item.updatedAt || wsNowIso
            }));

          if (!restored.length) return;
          if (!restored.some((w) => w.status === 'Active')) {
            restored[0].status = 'Active';
          }
          wsList = restored;
          const matchedActive = wsList.find((w) => w.id === parsed.activeId && w.status === 'Active');
          activeWorkspaceId = matchedActive ? matchedActive.id : wsList.find((w) => w.status === 'Active').id;
        } catch (err) {
          // Ignore storage read errors
        }
      }

      function getActiveWorkspace() {
        return wsList.find((w) => w.id === activeWorkspaceId) || wsList.find((w) => w.status === 'Active') || wsList[0];
      }

      function applyActiveWorkspaceToUI(ws, persistSettings = true) {
        if (!ws) return;
        activeWorkspaceId = ws.id;

        const sidebarNameEl = document.getElementById('sidebarWorkspaceName');
        if (sidebarNameEl) sidebarNameEl.textContent = ws.name;
        document.querySelectorAll('.workspace-name-label').forEach((el) => {
          el.textContent = ws.name;
        });

        if (settingsNameInput) settingsNameInput.value = ws.name;
        const wsIdInput = document.getElementById('settingsWorkspaceId');
        if (wsIdInput) wsIdInput.value = ws.id;
        if (settingsRegionSelect && Object.prototype.hasOwnProperty.call(WS_REGION_LABELS, ws.region)) {
          settingsRegionSelect.value = ws.region;
        }

        if (persistSettings) {
          try {
            const payload = {
              workspaceName: ws.name,
              region: ws.region,
              notifications: settingsToggles.map((toggle) => toggle.checked),
              apiKey: settingsApiKeyInput ? settingsApiKeyInput.value : ''
            };
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
          } catch (err) {
            // Ignore storage write errors
          }
        }
      }

      function renderWorkspaces() {
        const listEl = document.getElementById('wsListContainer');
        if (!listEl) return;

        const activeWs = getActiveWorkspace();
        const total = wsList.length;
        const activeCount = wsList.filter((w) => w.status === 'Active').length;
        const inactiveCount = total - activeCount;

        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('wsCountTotal', total);
        setTxt('wsCountActive', activeCount);
        setTxt('wsCountInactive', inactiveCount);
        setTxt('wsCurrentNameKpi', activeWs ? activeWs.name : '—');

        const q = (document.getElementById('wsSearchInput')?.value || '').trim().toLowerCase();
        const stFilter = document.getElementById('wsStatusFilter')?.value || 'all';

        const filtered = wsList.filter((w) => {
          const text = `${w.name} ${w.id} ${w.description} ${WS_REGION_LABELS[w.region] || w.region}`.toLowerCase();
          return (!q || text.includes(q)) && (stFilter === 'all' || w.status === stFilter);
        });

        listEl.innerHTML = filtered.length
          ? filtered.map((w) => {
              const isCurrent = w.id === activeWorkspaceId;
              const isActive = w.status === 'Active';
              const cardBorder = isCurrent
                ? 'bg-nexus-accent/10 border-nexus-accent/50'
                : 'bg-nexus-raised border-nexus-border hover:border-[#3b4a60]';
              const regionLabel = WS_REGION_LABELS[w.region] || w.region;

              const switchBtnHtml = isCurrent
                ? '<span class="h-8 px-3 rounded-lg bg-[#142722] border border-[#24463e] text-nexus-accent text-[11px] font-bold inline-flex items-center justify-center">✓ Current</span>'
                : `<button type="button" data-ws-switch="${escapeHtml(w.id)}" ${isActive ? '' : 'disabled'} title="${isActive ? 'Switch to this workspace' : 'Activate workspace first to switch'}" class="h-8 px-3 rounded-lg bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-[11px] transition disabled:opacity-35 disabled:cursor-not-allowed">Switch</button>`;

              const statusBtnHtml = isActive
                ? `<button type="button" data-ws-toggle="${escapeHtml(w.id)}" class="h-8 px-3 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-nexus-amber font-semibold text-[11px] transition">Deactivate</button>`
                : `<button type="button" data-ws-toggle="${escapeHtml(w.id)}" class="h-8 px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-nexus-accent font-semibold text-[11px] transition">Activate</button>`;

              return `
                <article class="p-4 rounded-xl border transition ${cardBorder}">
                  <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <h3 class="font-display font-bold text-sm text-nexus-text">${escapeHtml(w.name)}</h3>
                        ${statusBadge(w.status)}
                        ${isCurrent ? '<span class="px-2 py-0.5 rounded-full bg-nexus-blue/15 border border-nexus-blue/35 text-nexus-blue text-[10px] font-bold uppercase tracking-wider">Selected</span>' : ''}
                      </div>
                      <p class="text-xs text-nexus-muted mt-1.5 leading-relaxed">${escapeHtml(w.description)}</p>
                      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-[10px] font-mono text-slate-400">
                        <span class="text-nexus-accent">${escapeHtml(w.id)}</span>
                        <span>${escapeHtml(regionLabel)}</span>
                        <span>${w.members} ${w.members === 1 ? 'member' : 'members'}</span>
                        <span>Updated ${fmtWsDate(w.updatedAt)}</span>
                      </div>
                    </div>

                    <div class="flex flex-wrap items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-nexus-border/60">
                      ${switchBtnHtml}
                      <button type="button" data-ws-edit="${escapeHtml(w.id)}" class="h-8 px-3 rounded-lg bg-nexus-panel hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-[11px] transition">Edit</button>
                      ${statusBtnHtml}
                    </div>
                  </div>
                </article>`;
            }).join('')
          : '<div class="p-6 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-muted">No workspaces match the active filters.</div>';

        setTxt('wsResultCount', `Showing ${filtered.length} of ${total} ${total === 1 ? 'workspace' : 'workspaces'}`);
        const resetBtn = document.getElementById('wsResetFiltersBtn');
        if (resetBtn) resetBtn.disabled = !Boolean(q || stFilter !== 'all');
      }

      function switchWorkspaceById(wsId) {
        const ws = wsList.find((w) => w.id === wsId);
        if (!ws) return;
        if (ws.id === activeWorkspaceId) {
          showToast(`${ws.name} is already active`);
          return;
        }
        if (ws.status !== 'Active') {
          showToast(`Activate "${ws.name}" first before switching`);
          return;
        }
        saveActiveWorkspaceContext();
        applyActiveWorkspaceToUI(ws, true);
        applyWorkspaceContext(ws);
        saveWorkspacesToStorage();
        renderWorkspaces();
        showToast(`Switched workspace to ${ws.name}`);
      }

      function toggleWorkspaceStatusById(wsId) {
        const ws = wsList.find((w) => w.id === wsId);
        if (!ws) return;

        if (ws.status === 'Active') {
          const otherActive = wsList.find((w) => w.id !== ws.id && w.status === 'Active');
          if (!otherActive) {
            showToast('At least one workspace must remain Active');
            return;
          }
          ws.status = 'Inactive';
          ws.updatedAt = new Date().toISOString();

          if (ws.id === activeWorkspaceId) {
            saveActiveWorkspaceContext();
            applyActiveWorkspaceToUI(otherActive, true);
            applyWorkspaceContext(otherActive);
            saveWorkspacesToStorage();
            renderWorkspaces();
            showToast(`${ws.name} set to Inactive · Switched to ${otherActive.name}`);
            return;
          }
        } else {
          ws.status = 'Active';
          ws.updatedAt = new Date().toISOString();
        }

        saveWorkspacesToStorage();
        renderWorkspaces();
        showToast(`${ws.name} is now ${ws.status}`);
      }

      function openWorkspaceModalFor(ws = null) {
        const titleEl = document.getElementById('workspaceModalTitle');
        const submitBtn = document.getElementById('wsSubmitBtn');
        const editIdEl = document.getElementById('wsEditIdInput');
        const nameEl = document.getElementById('wsNameInput');
        const descEl = document.getElementById('wsDescInput');
        const regionEl = document.getElementById('wsRegionInput');
        const statusEl = document.getElementById('wsStatusInput');

        if (ws) {
          titleEl.textContent = `Edit Workspace · ${ws.name}`;
          submitBtn.textContent = 'Save Changes';
          editIdEl.value = ws.id;
          nameEl.value = ws.name;
          descEl.value = ws.description;
          regionEl.value = ws.region;
          statusEl.value = ws.status;
        } else {
          titleEl.textContent = 'Create New Workspace';
          submitBtn.textContent = 'Create Workspace';
          editIdEl.value = '';
          nameEl.value = '';
          descEl.value = '';
          regionEl.value = 'eu-west-1';
          statusEl.value = 'Active';
        }
        openModal('workspaceModal');
      }

      function resetWorkspaceData() {
        try {
          localStorage.removeItem(WS_STORAGE_KEY);
          localStorage.removeItem(WS_CONTEXT_STORAGE_KEY);
          localStorage.removeItem(INC_STORAGE_KEY);
        } catch (err) {}
        wsContexts = {};
        wsList = defaultWorkspacesData.map((w) => ({
          ...w,
          name: w.id === 'ws_northstar_9f42a' ? 'Northstar Labs' : w.name,
          region: w.id === 'ws_northstar_9f42a' ? 'eu-west-1' : w.region,
          updatedAt: new Date().toISOString()
        }));
        activeWorkspaceId = wsList[0].id;
        const baseAi = JSON.parse(wsBaseAiSnapshot);
        wsContexts[activeWorkspaceId] = {
          incSeqCounter: 1005,
          incidents: JSON.parse(defaultIncidentsSnapshot),
          team: JSON.parse(wsBaseTeamSnapshot),
          aiModels: baseAi.models,
          providers: baseAi.providers,
          infra: JSON.parse(wsBaseInfraSnapshot),
          notifications: [true, true, false],
          apiKey: 'nxc_live_98a4••••••••••••7c21'
        };
        const searchEl = document.getElementById('wsSearchInput');
        const filterEl = document.getElementById('wsStatusFilter');
        if (searchEl) searchEl.value = '';
        if (filterEl) filterEl.value = 'all';
        applyActiveWorkspaceToUI(wsList[0], true);
        applyWorkspaceContext(wsList[0]);
        renderWorkspaces();
        showToast('All workspace data reset');
      }

      // Event Listeners for Workspace Management
      document.getElementById('wsOpenCreateBtn')?.addEventListener('click', () => openWorkspaceModalFor(null));
      let wsResetArmed = false;
      let wsResetArmTimer = null;
      const wsResetBtnEl = document.getElementById('wsResetDataBtn');
      function disarmWsReset() {
        wsResetArmed = false;
        clearTimeout(wsResetArmTimer);
        if (wsResetBtnEl) {
          wsResetBtnEl.textContent = '↺ Reset Data';
          wsResetBtnEl.className = 'px-2 py-0.5 rounded-full bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border hover:border-nexus-accent/50 text-[10px] font-semibold text-nexus-muted hover:text-nexus-accent transition';
        }
      }
      wsResetBtnEl?.addEventListener('click', () => {
        if (!wsResetArmed) {
          wsResetArmed = true;
          wsResetBtnEl.textContent = '⚠ Confirm Reset?';
          wsResetBtnEl.className = 'px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-[10px] font-bold text-nexus-danger transition';
          showToast('Tap "Confirm Reset?" within 4s to reset all workspaces');
          clearTimeout(wsResetArmTimer);
          wsResetArmTimer = setTimeout(disarmWsReset, 4000);
          return;
        }
        disarmWsReset();
        resetWorkspaceData();
      });

      ['wsSearchInput', 'wsStatusFilter'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', renderWorkspaces);
      });

      document.getElementById('wsResetFiltersBtn')?.addEventListener('click', () => {
        document.getElementById('wsSearchInput').value = '';
        document.getElementById('wsStatusFilter').value = 'all';
        renderWorkspaces();
        showToast('Workspace filters reset');
      });

      document.getElementById('wsListContainer')?.addEventListener('click', (e) => {
        const switchBtn = e.target.closest('button[data-ws-switch]');
        if (switchBtn) {
          switchWorkspaceById(switchBtn.dataset.wsSwitch);
          return;
        }
        const editBtn = e.target.closest('button[data-ws-edit]');
        if (editBtn) {
          const ws = wsList.find((w) => w.id === editBtn.dataset.wsEdit);
          if (ws) openWorkspaceModalFor(ws);
          return;
        }
        const toggleBtn = e.target.closest('button[data-ws-toggle]');
        if (toggleBtn) {
          toggleWorkspaceStatusById(toggleBtn.dataset.wsToggle);
        }
      });

      document.getElementById('workspaceForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('wsEditIdInput').value.trim();
        const name = document.getElementById('wsNameInput').value.trim();
        const description = document.getElementById('wsDescInput').value.trim();
        const region = document.getElementById('wsRegionInput').value;
        const status = document.getElementById('wsStatusInput').value === 'Inactive' ? 'Inactive' : 'Active';
        if (!name || !description) return;

        if (isDuplicateWorkspaceName(name, editId || null)) {
          showToast(`Workspace "${name}" already exists`);
          document.getElementById('wsNameInput')?.focus();
          return;
        }
        
        const nowIso = new Date().toISOString();

        if (editId) {
          const ws = wsList.find((w) => w.id === editId);
          if (!ws) return;

          if (ws.status === 'Active' && status === 'Inactive') {
            const otherActive = wsList.find((w) => w.id !== ws.id && w.status === 'Active');
            if (!otherActive) {
              showToast('At least one workspace must remain Active');
              return;
            }
            ws.name = name;
            ws.description = description;
            ws.region = region;
            ws.status = 'Inactive';
            ws.updatedAt = nowIso;

            if (ws.id === activeWorkspaceId) {
              saveActiveWorkspaceContext();
              applyActiveWorkspaceToUI(otherActive, true);
              applyWorkspaceContext(otherActive);
              saveWorkspacesToStorage();
              closeModal('workspaceModal');
              renderWorkspaces();
              showToast(`Updated ${ws.name} · Switched to ${otherActive.name}`);
              return;
            }
          } else {
            ws.name = name;
            ws.description = description;
            ws.region = region;
            ws.status = status;
            ws.updatedAt = nowIso;
          }

          if (ws.id === activeWorkspaceId) {
            applyActiveWorkspaceToUI(ws, true);
          }
          saveWorkspacesToStorage();
          closeModal('workspaceModal');
          renderWorkspaces();
          renderOpsConsolidatedView();
          showToast(`Workspace "${ws.name}" updated`);
        } else {
          const newWs = {
            id: generateWorkspaceId(name),
            name,
            description,
            region,
            status,
            members: 1,
            createdAt: nowIso,
            updatedAt: nowIso
          };
          wsList.unshift(newWs);

          // Reset filters if they would hide the new workspace
          const stFilterEl = document.getElementById('wsStatusFilter');
          const searchEl = document.getElementById('wsSearchInput');
          if ((stFilterEl && stFilterEl.value !== 'all' && stFilterEl.value !== status) || (searchEl && searchEl.value.trim())) {
            if (searchEl) searchEl.value = '';
            if (stFilterEl) stFilterEl.value = 'all';
          }

          saveWorkspacesToStorage();
          closeModal('workspaceModal');
          renderWorkspaces();
          showToast(`Workspace "${name}" created`);
        }
      });

      const workspaceModalEl = document.getElementById('workspaceModal');
      if (workspaceModalEl) {
        workspaceModalEl.addEventListener('click', (e) => {
          if (e.target === workspaceModalEl) closeModal('workspaceModal');
        });
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && workspaceModalEl && !workspaceModalEl.classList.contains('hidden')) {
          closeModal('workspaceModal');
        }
      });

      // Make Sidebar Active Workspace Card clickable to switch workspaces quickly
      const sidebarWsCard = document.getElementById('sidebarWorkspaceName')?.parentElement;
      if (sidebarWsCard) {
        sidebarWsCard.classList.add('cursor-pointer', 'hover:border-nexus-accent/50', 'transition');
        sidebarWsCard.setAttribute('role', 'button');
        sidebarWsCard.setAttribute('tabindex', '0');
        sidebarWsCard.setAttribute('title', 'Click to manage or switch workspaces');
        const openWsSection = () => jumpToOpsPage('settings', 'wsManagementSection');
        sidebarWsCard.addEventListener('click', openWsSection);
        sidebarWsCard.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openWsSection();
          }
        });
      }

      // Sync changes made in existing Settings "Workspace Profile" back into Workspace Listing
      function syncActiveWorkspaceFromProfile() {
        const ws = getActiveWorkspace();
        if (!ws) return true;
        ws.name = (settingsNameInput?.value || ws.name).trim() || ws.name;
        if (settingsRegionSelect && Object.prototype.hasOwnProperty.call(WS_REGION_LABELS, settingsRegionSelect.value)) {
          ws.region = settingsRegionSelect.value;
        }
        ws.updatedAt = new Date().toISOString();
        const saved = saveWorkspacesToStorage();
        renderWorkspaces();
        return saved;
      }

      const _origSaveWorkspaceSettings = saveWorkspaceSettings;
      saveWorkspaceSettings = function () {
        const ws = getActiveWorkspace();
        const nextName = (settingsNameInput?.value || '').trim() || 'Northstar Labs';
        if (ws && isDuplicateWorkspaceName(nextName, ws.id)) {
          settingsNameInput.value = ws.name;
          return { ok: false, reason: 'duplicate', name: nextName };
        }
        const baseRes = _origSaveWorkspaceSettings.apply(this, arguments);
        const profileOk = syncActiveWorkspaceFromProfile();
        const contextOk = saveActiveWorkspaceContext();
        if ((baseRes && !baseRes.ok) || !profileOk || !contextOk) {
          return { ok: false, reason: 'storage' };
        }
        return { ok: true };
      };

      const _origRenderIncidentsWs = renderIncidents;
      renderIncidents = function () {
        _origRenderIncidentsWs.apply(this, arguments);
        if (!isSwitchingWorkspace) saveActiveWorkspaceContext();
      };

      const _origUpdateAIOverviewWs = updateAIOverview;
      updateAIOverview = function () {
        _origUpdateAIOverviewWs.apply(this, arguments);
        if (!isSwitchingWorkspace) saveActiveWorkspaceContext();
      };

      const _origRenderTeamWs = renderTeam;
      renderTeam = function () {
        _origRenderTeamWs.apply(this, arguments);
        if (!isSwitchingWorkspace) {
          const activeWs = getActiveWorkspace();
          if (activeWs && activeWs.members !== teamMembers.length) {
            activeWs.members = teamMembers.length;
            saveWorkspacesToStorage();
            renderWorkspaces();
          }
          saveActiveWorkspaceContext();
        }
      };

      loadWorkspacesFromStorage();
      loadWorkspaceContextsFromStorage();
      applyActiveWorkspaceToUI(getActiveWorkspace(), false);
      applyWorkspaceContext(getActiveWorkspace());
      renderWorkspaces();

      // -------------------------------------------------------------------
      // 13. TEAMS, RBAC, PERMISSION MATRIX & INVITATION MANAGEMENT
      // -------------------------------------------------------------------
      const RBAC_STORAGE_KEY = 'nexusCoreRbac_v1';
      const RBAC_ROLES = ['Owner', 'Admin', 'Manager', 'Analyst', 'Viewer'];
      const RBAC_ROLE_DESC = {
        Owner: 'Unrestricted workspace ownership, billing/settings control, and full access to all 8 modules.',
        Admin: 'Full operational and governance access across infrastructure, AI, team access, and settings.',
        Manager: 'Manages daily operations across Overview, Infrastructure, AI, Data, and API Logs; view-only on Teams.',
        Analyst: 'Full analytics and data exploration access with read-only visibility into operational telemetry.',
        Viewer: 'Read-only visibility across core monitoring modules; no access to Teams or Settings.'
      };
      const RBAC_MODULES = [
        { id: 'overview', name: 'Overview', scope: 'Command Center & Operational View' },
        { id: 'analytics', name: 'Analytics', scope: 'Trends, KPIs & Comparative Insights' },
        { id: 'data', name: 'Data Explorer', scope: 'Records, Search & CSV Export' },
        { id: 'infrastructure', name: 'Infrastructure', scope: 'Health Checks, SLA & Incidents' },
        { id: 'ai', name: 'AI Intelligence', scope: 'Model Registry & Provider Control' },
        { id: 'logs', name: 'API & Event Logs', scope: 'Traffic Diagnostics & Export' },
        { id: 'team', name: 'Teams & Access', scope: 'Members, Roles & Invitations' },
        { id: 'settings', name: 'Settings', scope: 'Workspace Profile & API Keys' }
      ];
      const RBAC_PERM_CYCLE = ['Full', 'View', 'None'];

      function createDefaultRbacMatrix() {
        return {
          Owner:   { overview: 'Full', analytics: 'Full', data: 'Full', infrastructure: 'Full', ai: 'Full', logs: 'Full', team: 'Full', settings: 'Full' },
          Admin:   { overview: 'Full', analytics: 'Full', data: 'Full', infrastructure: 'Full', ai: 'Full', logs: 'Full', team: 'Full', settings: 'Full' },
          Manager: { overview: 'Full', analytics: 'Full', data: 'Full', infrastructure: 'Full', ai: 'Full', logs: 'Full', team: 'View', settings: 'None' },
          Analyst: { overview: 'View', analytics: 'Full', data: 'Full', infrastructure: 'View', ai: 'View', logs: 'View', team: 'None', settings: 'None' },
          Viewer:  { overview: 'View', analytics: 'View', data: 'View', infrastructure: 'View', ai: 'View', logs: 'View', team: 'None', settings: 'None' }
        };
      }

      let rbacStore = {};
      let rbacLastWsId = activeWorkspaceId;
      let selectedMemberEmail = null;
      let rbacRemoveArmed = false;
      let rbacRemoveTimer = null;
      let rbacResetMatrixArmed = false;
      let rbacResetMatrixTimer = null;

      function loadRbacStore() {
        try {
          const raw = localStorage.getItem(RBAC_STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') rbacStore = parsed;
        } catch (err) {
          // Ignore storage read errors
        }
      }

      function saveRbacStore() {
        try {
          localStorage.setItem(RBAC_STORAGE_KEY, JSON.stringify(rbacStore));
        } catch (err) {
          // Ignore storage write errors
        }
      }

      function getWorkspaceRbacState() {
        const wsId = activeWorkspaceId || 'ws_northstar_9f42a';
        if (!rbacStore[wsId]) {
          rbacStore[wsId] = {
            matrix: createDefaultRbacMatrix(),
            inviteLog: [
              { action: 'Sent', detail: 'Initial invitation recorded for pending workspace members.', at: new Date().toISOString() }
            ]
          };
        }
        const st = rbacStore[wsId];
        if (!st.matrix) st.matrix = createDefaultRbacMatrix();
        RBAC_ROLES.forEach((role) => {
          if (!st.matrix[role]) st.matrix[role] = createDefaultRbacMatrix()[role];
          RBAC_MODULES.forEach((mod) => {
            if (!RBAC_PERM_CYCLE.includes(st.matrix[role][mod.id])) {
              st.matrix[role][mod.id] = createDefaultRbacMatrix()[role][mod.id];
            }
          });
        });
        if (!Array.isArray(st.inviteLog)) st.inviteLog = [];
        return st;
      }

      function pushRbacInviteLog(action, detail) {
        const st = getWorkspaceRbacState();
        st.inviteLog.unshift({ action, detail, at: new Date().toISOString() });
        if (st.inviteLog.length > 8) st.inviteLog.length = 8;
        saveRbacStore();
      }

      function rbacRoleBadge(role) {
        const map = {
          Owner: 'bg-nexus-accent/15 border-nexus-accent/35 text-nexus-accent',
          Admin: 'bg-nexus-blue/15 border-nexus-blue/35 text-nexus-blue',
          Manager: 'bg-nexus-purple/15 border-nexus-purple/35 text-nexus-purple',
          Analyst: 'bg-nexus-amber/15 border-nexus-amber/35 text-nexus-amber',
          Viewer: 'bg-slate-500/15 border-nexus-border text-nexus-muted'
        };
        const cls = map[role] || map.Viewer;
        return `<span class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${cls}">${escapeHtml(role)}</span>`;
      }

      function rbacPermPill(level) {
        if (level === 'Full') {
          return '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-nexus-accent text-[10px] font-bold">Full</span>';
        }
        if (level === 'View') {
          return '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/35 text-nexus-blue text-[10px] font-bold">View</span>';
        }
        return '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-nexus-bg border border-nexus-border text-nexus-muted text-[10px] font-semibold">None</span>';
      }

      function isInviteExpired(m, nowMs = Date.now()) {
        if (!m || !m.expiresAt) return false;
        const expMs = new Date(m.expiresAt).getTime();
        return !Number.isNaN(expMs) && expMs <= nowMs;
      }

      function normalizeTeamMembers() {
        const nowMs = Date.now();
        teamMembers.forEach((m, idx) => {
          if (m.role === 'Engineer') {
            m.role = m.status === 'Pending' ? 'Viewer' : 'Manager';
          }
          if (!RBAC_ROLES.includes(m.role)) m.role = 'Viewer';
          if (!['Active', 'Pending', 'Expired', 'Suspended'].includes(m.status)) m.status = 'Active';
          if (!m.memberId) {
            m.memberId = `MEM-${String(101 + idx)}`;
          }
          if (m.status === 'Pending' || m.status === 'Expired') {
            if (!m.inviteToken) m.inviteToken = `inv_${Math.random().toString(36).slice(2, 10)}`;
            if (!m.invitedAt) m.invitedAt = new Date(nowMs - (idx + 1) * 3600000).toISOString();
            if (!m.expiresAt) m.expiresAt = new Date(nowMs + 7 * 86400000).toISOString();
            if (m.status === 'Pending' && isInviteExpired(m, nowMs)) {
              m.status = 'Expired';
              m.lastActive = 'Invite expired';
              pushRbacInviteLog('Expired', `${m.name} (${m.email}) invitation expired`);
            }
          }
        });
      }

      function upgradeTeamRoleDropdowns() {
        const roleFilterEl = document.getElementById('teamRoleFilter');
        if (roleFilterEl) {
          const curVal = roleFilterEl.value;
          roleFilterEl.innerHTML = '<option value="all">All Roles</option>' +
            RBAC_ROLES.map((r) => `<option value="${r}">${r}</option>`).join('');
          if (RBAC_ROLES.includes(curVal) || curVal === 'all') roleFilterEl.value = curVal;
        }

        // Add Status Filter next to Role Filter without modifying old HTML
        if (roleFilterEl && !document.getElementById('teamStatusFilter')) {
          const stSel = document.createElement('select');
          stSel.id = 'teamStatusFilter';
          stSel.setAttribute('aria-label', 'Filter members by access status');
          stSel.className = 'nexus-select h-10 sm:w-44 px-3 rounded-xl bg-nexus-raised border border-nexus-border text-nexus-text text-xs focus:outline-none focus:border-nexus-accent';
          stSel.innerHTML = `
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Expired">Expired</option>
            <option value="Suspended">Suspended</option>
          `;
          roleFilterEl.parentNode.appendChild(stSel);
          stSel.addEventListener('change', () => renderTeam());
        }

        const inviteRoleEl = document.getElementById('inviteRole');
        if (inviteRoleEl) {
          inviteRoleEl.innerHTML = RBAC_ROLES.map((r) => `<option value="${r}"${r === 'Manager' ? ' selected' : ''}>${r}</option>`).join('');
        }
      }

      function countActiveOwners() {
        return teamMembers.filter((m) => m.role === 'Owner' && m.status === 'Active').length;
      }

      function disarmRbacRemove() {
        rbacRemoveArmed = false;
        clearTimeout(rbacRemoveTimer);
        const btn = document.getElementById('rbacRemoveMemberBtn');
        if (btn) {
          btn.textContent = 'Remove Member';
          btn.className = 'h-7 px-2.5 rounded-lg bg-nexus-panel hover:bg-rose-500/15 border border-nexus-border hover:border-rose-500/35 text-nexus-muted hover:text-nexus-danger text-[10px] font-semibold transition';
        }
      }

      function renderRbacMemberDetails(filteredList) {
        const panel = document.getElementById('rbacMemberDetailPanel');
        if (!panel) return;

        const member = filteredList.find((m) => m.email === selectedMemberEmail)
          || filteredList[0]
          || null;

        const roleSelect = document.getElementById('rbacAssignRoleSelect');
        const applyRoleBtn = document.getElementById('rbacApplyRoleBtn');
        const removeBtn = document.getElementById('rbacRemoveMemberBtn');
        const statusBtns = panel.querySelectorAll('#rbacStatusActions button[data-rbac-set-status]');

        if (!member) {
          selectedMemberEmail = null;
          document.getElementById('rbacDetailAvatar').textContent = '—';
          document.getElementById('rbacDetailName').textContent = 'No matching member';
          document.getElementById('rbacDetailEmail').textContent = 'Adjust search or filters to inspect member access.';
          document.getElementById('rbacDetailRoleBadge').innerHTML = '';
          document.getElementById('rbacDetailStatusBadge').innerHTML = '';
          document.getElementById('rbacDetailMeta').textContent = '—';
          document.getElementById('rbacRoleDesc').textContent = '—';
          document.getElementById('rbacMemberPermSummary').textContent = '—';
          document.getElementById('rbacMemberModulesGrid').innerHTML = '';
          if (roleSelect) roleSelect.disabled = true;
          if (applyRoleBtn) applyRoleBtn.disabled = true;
          if (removeBtn) removeBtn.disabled = true;
          statusBtns.forEach((b) => { b.disabled = true; });
          return;
        }

        selectedMemberEmail = member.email;
        disarmRbacRemove();

        const initials = String(member.name || 'U')
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0] || '')
          .join('')
          .toUpperCase() || 'U';

        document.getElementById('rbacDetailAvatar').textContent = initials;
        document.getElementById('rbacDetailName').textContent = member.name;
        document.getElementById('rbacDetailEmail').textContent = member.email;
        document.getElementById('rbacDetailRoleBadge').innerHTML = rbacRoleBadge(member.role);
        document.getElementById('rbacDetailStatusBadge').innerHTML = statusBadge(member.status);
        document.getElementById('rbacDetailMeta').textContent = `${member.memberId || 'MEM'} · ${member.lastActive}`;
        document.getElementById('rbacRoleDesc').textContent = RBAC_ROLE_DESC[member.role] || '';

        if (roleSelect) {
          roleSelect.disabled = false;
          roleSelect.value = member.role;
        }
        if (applyRoleBtn) applyRoleBtn.disabled = false;
        if (removeBtn) removeBtn.disabled = false;

        statusBtns.forEach((b) => {
          const isCur = b.dataset.rbacSetStatus === member.status;
          b.disabled = isCur;
          b.classList.toggle('opacity-40', isCur);
          b.classList.toggle('cursor-not-allowed', isCur);
        });

        // Module-wise effective permissions
        const rbacState = getWorkspaceRbacState();
        const rolePerms = rbacState.matrix[member.role] || createDefaultRbacMatrix().Viewer;
        const isLockedOut = member.status !== 'Active';

        const fullCount = isLockedOut ? 0 : RBAC_MODULES.filter((mod) => rolePerms[mod.id] === 'Full').length;
        const viewCount = isLockedOut ? 0 : RBAC_MODULES.filter((mod) => rolePerms[mod.id] === 'View').length;
        document.getElementById('rbacMemberPermSummary').textContent = isLockedOut
          ? `${member.status} · Access paused (${fullCount} Full · ${viewCount} View)`
          : `${fullCount} Full · ${viewCount} View · ${RBAC_MODULES.length - fullCount - viewCount} None`;

        document.getElementById('rbacMemberModulesGrid').innerHTML = RBAC_MODULES.map((mod) => {
          const effective = isLockedOut ? 'None' : (rolePerms[mod.id] || 'None');
          const roleDefault = rolePerms[mod.id] || 'None';
          return `
            <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-xs font-semibold text-nexus-text truncate">${escapeHtml(mod.name)}</div>
                <div class="text-[10px] text-nexus-muted truncate mt-0.5">${isLockedOut ? `Role grants ${roleDefault} when Active` : escapeHtml(mod.scope)}</div>
              </div>
              <div class="shrink-0">${rbacPermPill(effective)}</div>
            </div>`;
        }).join('');
      }

      function renderRbacInvitations() {
        const listEl = document.getElementById('rbacInviteList');
        const badgeEl = document.getElementById('rbacPendingBadge');
        const logEl = document.getElementById('rbacInviteLog');
        if (!listEl) return;

        const invites = teamMembers.filter((m) => m.status === 'Pending' || m.status === 'Expired');
        const pendingCount = invites.filter((m) => m.status === 'Pending').length;
        const expiredCount = invites.length - pendingCount;
        if (badgeEl) {
          badgeEl.textContent = expiredCount
            ? `${pendingCount} pending · ${expiredCount} expired`
            : `${pendingCount} pending`;
        }

        listEl.innerHTML = invites.length
          ? invites.map((m) => {
              const isExp = m.status === 'Expired' || isInviteExpired(m);
              const sentTxt = m.invitedAt ? fmtWsDate(m.invitedAt) : 'Today';
              const expTxt = m.expiresAt ? fmtWsDate(m.expiresAt) : 'In 7 days';
              const cardBorder = isExp ? 'border-rose-500/35 bg-rose-500/5' : 'border-nexus-border bg-nexus-raised';
              const disabledAttr = isExp ? 'disabled' : '';
              const disabledCls = isExp ? 'opacity-35 cursor-not-allowed' : '';
              return `
                <div class="p-3.5 rounded-xl border space-y-2.5 ${cardBorder}">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="text-xs font-semibold text-nexus-text truncate">${escapeHtml(m.name)}</div>
                      <div class="text-[11px] text-nexus-muted truncate">${escapeHtml(m.email)}</div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">${rbacRoleBadge(m.role)}${statusBadge(m.status)}</div>
                  </div>
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-slate-400">
                    <span class="${isExp ? 'text-nexus-danger line-through' : 'text-nexus-accent'}">${escapeHtml(m.inviteToken || 'inv_pending')}</span>
                    <span>Sent ${sentTxt}</span>
                    <span class="${isExp ? 'text-nexus-danger font-semibold' : ''}">${isExp ? `Expired ${expTxt}` : `Expires ${expTxt}`}</span>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-nexus-border/60">
                    <button type="button" data-inv-accept="${escapeHtml(m.email)}" ${disabledAttr} title="${isExp ? 'Expired invite cannot be accepted — resend first' : 'Simulate acceptance'}" class="h-7 px-2.5 rounded-lg bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-[10px] transition ${disabledCls}">Simulate Accept</button>
                    <button type="button" data-inv-copy="${escapeHtml(m.email)}" ${disabledAttr} title="${isExp ? 'Expired link unavailable' : 'Copy invite link'}" class="h-7 px-2.5 rounded-lg bg-nexus-panel hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-[10px] transition ${disabledCls}">Copy Link</button>
                    <button type="button" data-inv-resend="${escapeHtml(m.email)}" class="h-7 px-2.5 rounded-lg ${isExp ? 'bg-nexus-blue/20 border-nexus-blue/45 text-nexus-blue' : 'bg-nexus-panel hover:bg-[#1d293a] border-nexus-border text-nexus-blue'} border font-semibold text-[10px] transition">${isExp ? 'Renew & Resend' : 'Resend'}</button>
                    ${isExp ? '' : `<button type="button" data-inv-expire="${escapeHtml(m.email)}" title="Simulate invitation expiry" class="h-7 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-nexus-amber font-semibold text-[10px] transition">Expire</button>`}
                    <button type="button" data-inv-revoke="${escapeHtml(m.email)}" class="h-7 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-nexus-danger font-semibold text-[10px] transition">Revoke</button>
                  </div>
                </div>`;
            }).join('')
          : '<div class="p-5 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-muted">No pending or expired invitations. Use "+ Invite Member" above to send one.</div>';

        if (logEl) {
          const st = getWorkspaceRbacState();
          logEl.innerHTML = st.inviteLog.length
            ? st.inviteLog.slice(0, 4).map((ev) => `
                <div class="flex items-start justify-between gap-2 py-1 border-b border-nexus-border/40 last:border-b-0">
                  <span class="min-w-0"><strong class="text-nexus-text">${escapeHtml(ev.action)}:</strong> ${escapeHtml(ev.detail)}</span>
                  <span class="font-mono text-[10px] text-slate-500 shrink-0 tabular-nums">${fmtWsDate(ev.at)}</span>
                </div>`).join('')
            : '<div class="text-nexus-muted">No invitation activity recorded yet.</div>';
        }
      }

      function renderRbacMatrix() {
        const tbody = document.getElementById('rbacMatrixBody');
        if (!tbody) return;
        const st = getWorkspaceRbacState();

        tbody.innerHTML = RBAC_MODULES.map((mod) => {
          const cells = RBAC_ROLES.map((role) => {
            const level = st.matrix[role][mod.id] || 'None';
            const isLocked = role === 'Owner';
            const btnCls = level === 'Full'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-nexus-accent hover:bg-emerald-500/25'
              : (level === 'View'
                ? 'bg-blue-500/15 border-blue-500/35 text-nexus-blue hover:bg-blue-500/25'
                : 'bg-nexus-raised border-nexus-border text-nexus-muted hover:text-nexus-text');
            return `
              <td class="px-3 py-3 text-center">
                <button
                  type="button"
                  data-matrix-role="${role}"
                  data-matrix-mod="${mod.id}"
                  ${isLocked ? 'disabled title="Owner always retains Full access"' : `title="Click to cycle ${role} access on ${mod.name}"`}
                  class="min-w-[60px] h-7 px-2.5 rounded-lg border text-[11px] font-semibold transition ${btnCls} ${isLocked ? 'opacity-85 cursor-default' : 'cursor-pointer'}"
                >
                  ${level}${isLocked ? ' 🔒' : ''}
                </button>
              </td>`;
          }).join('');

          return `
            <tr class="hover:bg-white/[0.02] transition">
              <td class="px-4 py-3">
                <div class="font-semibold text-nexus-text">${escapeHtml(mod.name)}</div>
                <div class="text-[10px] text-nexus-muted mt-0.5">${escapeHtml(mod.scope)}</div>
              </td>
              ${cells}
            </tr>`;
        }).join('');
      }

      // Override renderTeam cleanly (preserves Section 8 KPIs & Section 12 Workspace Context Auto-Save)
      const _origRenderTeamRbac = renderTeam;
      renderTeam = function () {
        if (activeWorkspaceId !== rbacLastWsId) {
          rbacLastWsId = activeWorkspaceId;
          selectedMemberEmail = null;
        }
        normalizeTeamMembers();
        _origRenderTeamRbac.apply(this, arguments);

        const q = (document.getElementById('teamSearchInput')?.value || '').trim().toLowerCase();
        const role = document.getElementById('teamRoleFilter')?.value || 'all';
        const statusFilter = document.getElementById('teamStatusFilter')?.value || 'all';

        const list = teamMembers.filter((m) =>
          `${m.name} ${m.email} ${m.role} ${m.status}`.toLowerCase().includes(q) &&
          (role === 'all' || m.role === role) &&
          (statusFilter === 'all' || m.status === statusFilter)
        );

        if (list.length && !list.some((m) => m.email === selectedMemberEmail)) {
          selectedMemberEmail = list[0].email;
        }

        const tbody = document.getElementById('teamTableBody');
        if (tbody) {
          tbody.innerHTML = list.length
            ? list.map((m) => {
                const isSel = m.email === selectedMemberEmail;
                const rowCls = isSel
                  ? 'bg-nexus-accent/10 border-l-2 border-l-nexus-accent'
                  : 'hover:bg-white/[0.03]';
                return `
                  <tr class="cursor-pointer transition ${rowCls}" data-member-email="${escapeHtml(m.email)}" tabindex="0" role="button">
                    <td class="px-5 py-3.5">
                      <div class="font-semibold text-nexus-text">${escapeHtml(m.name)}</div>
                      <div class="text-[11px] text-nexus-muted">${escapeHtml(m.email)}</div>
                    </td>
                    <td class="px-5 py-3.5">${rbacRoleBadge(m.role)}</td>
                    <td class="px-5 py-3.5">${statusBadge(m.status)}</td>
                    <td class="px-5 py-3.5 text-nexus-muted">
                      <div>${escapeHtml(m.lastActive)}</div>
                      <div class="text-[10px] text-nexus-accent/80 mt-0.5">${isSel ? 'Inspecting below' : 'Tap to manage'}</div>
                    </td>
                  </tr>`;
              }).join('')
            : '<tr><td colspan="4" class="px-5 py-8 text-center text-xs text-nexus-muted">No members match the active filters.</td></tr>';
        }

        renderRbacMemberDetails(list);
        renderRbacInvitations();
        renderRbacMatrix();
        saveRbacStore();
      };

      // Re-wire search/role filters so upgraded renderTeam always renders final DOM
      document.getElementById('teamSearchInput')?.addEventListener('input', () => renderTeam());
      document.getElementById('teamRoleFilter')?.addEventListener('change', () => renderTeam());

      // Table Row Selection (Mouse + Keyboard)
      const teamTbodyEl = document.getElementById('teamTableBody');
      teamTbodyEl?.addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-member-email]');
        if (!row) return;
        selectedMemberEmail = row.dataset.memberEmail;
        renderTeam();
      });
      teamTbodyEl?.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const row = e.target.closest('tr[data-member-email]');
        if (!row) return;
        e.preventDefault();
        selectedMemberEmail = row.dataset.memberEmail;
        renderTeam();
      });

      // Role Assignment Handler
      document.getElementById('rbacApplyRoleBtn')?.addEventListener('click', () => {
        const member = teamMembers.find((m) => m.email === selectedMemberEmail);
        const nextRole = document.getElementById('rbacAssignRoleSelect')?.value;
        if (!member || !RBAC_ROLES.includes(nextRole)) return;
        if (member.role === nextRole) {
          showToast(`${member.name} already has the ${nextRole} role`);
          return;
        }
        if (member.role === 'Owner' && member.status === 'Active' && nextRole !== 'Owner' && countActiveOwners() <= 1) {
          showToast('At least one Active Owner must remain in this workspace');
          document.getElementById('rbacAssignRoleSelect').value = 'Owner';
          return;
        }
        const prevRole = member.role;
        member.role = nextRole;
        renderTeam();
        showToast(`${member.name}: ${prevRole} → ${nextRole}`);
      });

      // Access Status Management Handler
      document.getElementById('rbacStatusActions')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-rbac-set-status]');
        if (!btn) return;
        const member = teamMembers.find((m) => m.email === selectedMemberEmail);
        const nextStatus = btn.dataset.rbacSetStatus;
        if (!member || member.status === nextStatus) return;

        if (member.role === 'Owner' && member.status === 'Active' && nextStatus !== 'Active' && countActiveOwners() <= 1) {
          showToast('Cannot suspend or change status of the last Active Owner');
          return;
        }
              
        if (member.status === 'Expired' && nextStatus === 'Active') {
          showToast('Invite expired — use "Renew & Resend" or Set Pending first');
          return;
        }

        const prevStatus = member.status;
        member.status = nextStatus;
        if (nextStatus === 'Active') {
          member.lastActive = prevStatus === 'Pending' ? 'Joined just now' : 'Reactivated now';
        } else if (nextStatus === 'Suspended') {
          member.lastActive = 'Access suspended';
        } else {
          member.lastActive = 'Invite pending';
          member.inviteToken = member.inviteToken || `inv_${Math.random().toString(36).slice(2, 10)}`;
          member.invitedAt = new Date().toISOString();
          member.expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
        }
        renderTeam();
        showToast(`${member.name} status set to ${nextStatus}`);
      });

      // Remove Member (2-Step Confirm + Last Owner Protection)
      document.getElementById('rbacRemoveMemberBtn')?.addEventListener('click', () => {
        const member = teamMembers.find((m) => m.email === selectedMemberEmail);
        if (!member) return;
        if (member.role === 'Owner' && member.status === 'Active' && countActiveOwners() <= 1) {
          showToast('Cannot remove the last Active Owner');
          return;
        }
        const btn = document.getElementById('rbacRemoveMemberBtn');
        if (!rbacRemoveArmed) {
          rbacRemoveArmed = true;
          btn.textContent = '⚠ Confirm Remove?';
          btn.className = 'h-7 px-2.5 rounded-lg bg-rose-500/20 border border-rose-500/45 text-nexus-danger text-[10px] font-bold transition';
          showToast(`Tap "Confirm Remove?" within 4s to remove ${member.name}`);
          clearTimeout(rbacRemoveTimer);
          rbacRemoveTimer = setTimeout(disarmRbacRemove, 4000);
          return;
        }
        disarmRbacRemove();
        const idx = teamMembers.findIndex((m) => m.email === member.email);
        if (idx !== -1) teamMembers.splice(idx, 1);
        selectedMemberEmail = teamMembers[0] ? teamMembers[0].email : null;
        renderTeam();
        showToast(`Removed ${member.name} from workspace`);
      });

      // Capture-Phase Invite Form Override (All 5 Roles + Duplicate Email Check + Lifecycle Metadata)
      document.getElementById('inviteModal')?.addEventListener('submit', (e) => {
        if (e.target.id !== 'inviteMemberForm') return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const name = (document.getElementById('inviteName')?.value || '').trim();
        const email = (document.getElementById('inviteEmail')?.value || '').trim().toLowerCase();
        const role = document.getElementById('inviteRole')?.value || 'Viewer';
        if (!name || !email) return;

        if (teamMembers.some((m) => m.email.trim().toLowerCase() === email)) {
          showToast(`Member with email "${email}" already exists`);
          document.getElementById('inviteEmail')?.focus();
          return;
        }

        const nowMs = Date.now();
        const token = `inv_${Math.random().toString(36).slice(2, 10)}`;
        teamMembers.unshift({
          memberId: `MEM-${Math.floor(200 + Math.random() * 799)}`,
          name,
          email,
          role: RBAC_ROLES.includes(role) ? role : 'Viewer',
          status: 'Pending',
          lastActive: 'Invite sent',
          inviteToken: token,
          invitedAt: new Date(nowMs).toISOString(),
          expiresAt: new Date(nowMs + 7 * 86400000).toISOString()
        });

        selectedMemberEmail = email;
        pushRbacInviteLog('Invited', `${name} (${email}) as ${role}`);
        e.target.reset();
        closeModal('inviteModal');
        renderTeam();
        showToast(`Simulated invite created for ${name} (${role})`);
      }, true);

      // Invitation Lifecycle Actions (Simulate Accept / Copy Link / Resend / Expire / Revoke)
      document.getElementById('rbacInviteList')?.addEventListener('click', (e) => {
        const acceptBtn = e.target.closest('button[data-inv-accept]');
        if (acceptBtn) {
          const m = teamMembers.find((item) => item.email === acceptBtn.dataset.invAccept);
          if (!m) return;
          if (m.status === 'Expired' || isInviteExpired(m)) {
            renderTeam();
            showToast(`Invite expired for ${m.name} — use "Renew & Resend" first`);
            return;
          }
          m.status = 'Active';
          m.lastActive = 'Joined just now';
          selectedMemberEmail = m.email;
          pushRbacInviteLog('Accepted', `${m.name} accepted ${m.role} invite (simulated)`);
          renderTeam();
          showToast(`${m.name} is now Active (${m.role})`);
          return;
        }

        const copyBtn = e.target.closest('button[data-inv-copy]');
        if (copyBtn) {
          const m = teamMembers.find((item) => item.email === copyBtn.dataset.invCopy);
          if (!m) return;
          if (m.status === 'Expired' || isInviteExpired(m)) {
            renderTeam();
            showToast('Expired invite link cannot be copied — renew first');
            return;
          }
          const ws = getActiveWorkspace();
          const url = `https://nexuscore.app/invite?ws=${encodeURIComponent(ws?.id || 'ws')}&token=${encodeURIComponent(m.inviteToken || 'inv_demo')}`;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).catch(() => {});
          }
          showToast(`Invite link copied for ${m.name}`);
          return;
        }

        const resendBtn = e.target.closest('button[data-inv-resend]');
        if (resendBtn) {
          const m = teamMembers.find((item) => item.email === resendBtn.dataset.invResend);
          if (!m) return;
          const wasExpired = m.status === 'Expired';
          m.status = 'Pending';
          m.inviteToken = `inv_${Math.random().toString(36).slice(2, 10)}`;
          m.invitedAt = new Date().toISOString();
          m.expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
          m.lastActive = wasExpired ? 'Invite renewed' : 'Invite resent';
          pushRbacInviteLog(wasExpired ? 'Renewed' : 'Resent', `${wasExpired ? 'Expired invite renewed' : 'Invitation resent'} for ${m.email}`);
          renderTeam();
          showToast(wasExpired ? `Renewed & resent invite to ${m.email}` : `Invitation resent to ${m.email}`);
          return;
        }

        const expireBtn = e.target.closest('button[data-inv-expire]');
        if (expireBtn) {
          const m = teamMembers.find((item) => item.email === expireBtn.dataset.invExpire && item.status === 'Pending');
          if (!m) return;
          m.expiresAt = new Date(Date.now() - 60000).toISOString();
          renderTeam();
          showToast(`Invite expired for ${m.name}`);
          return;
        }

        const revokeBtn = e.target.closest('button[data-inv-revoke]');
        if (revokeBtn) {
          const email = revokeBtn.dataset.invRevoke;
          const idx = teamMembers.findIndex((item) => item.email === email && (item.status === 'Pending' || item.status === 'Expired'));
          if (idx === -1) return;
          const removed = teamMembers.splice(idx, 1)[0];
          if (selectedMemberEmail === removed.email) {
            selectedMemberEmail = teamMembers[0] ? teamMembers[0].email : null;
          }
          pushRbacInviteLog('Revoked', `Cancelled ${removed.status.toLowerCase()} invite for ${removed.email}`);
          renderTeam();
          showToast(`Invitation revoked for ${removed.name}`);
        }
      });

      // Interactive Permission Matrix Cycling
      document.getElementById('rbacMatrixBody')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-matrix-role][data-matrix-mod]');
        if (!btn || btn.disabled) return;
        const role = btn.dataset.matrixRole;
        const modId = btn.dataset.matrixMod;
        if (role === 'Owner') return;

        const st = getWorkspaceRbacState();
        const current = st.matrix[role][modId] || 'None';
        const next = RBAC_PERM_CYCLE[(RBAC_PERM_CYCLE.indexOf(current) + 1) % RBAC_PERM_CYCLE.length];
        st.matrix[role][modId] = next;
        saveRbacStore();
        renderTeam();
        const modObj = RBAC_MODULES.find((m) => m.id === modId);
        showToast(`${role} · ${modObj ? modObj.name : modId} set to ${next}`);
      });

      // Reset Permission Matrix (2-Step Safe Confirm)
      const rbacResetMatrixBtn = document.getElementById('rbacResetMatrixBtn');
      function disarmRbacMatrixReset() {
        rbacResetMatrixArmed = false;
        clearTimeout(rbacResetMatrixTimer);
        if (rbacResetMatrixBtn) {
          rbacResetMatrixBtn.textContent = '↺ Reset Matrix';
          rbacResetMatrixBtn.className = 'px-2 py-0.5 rounded-full bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border hover:border-nexus-accent/50 text-[10px] font-semibold text-nexus-muted hover:text-nexus-accent transition';
        }
      }
      rbacResetMatrixBtn?.addEventListener('click', () => {
        if (!rbacResetMatrixArmed) {
          rbacResetMatrixArmed = true;
          rbacResetMatrixBtn.textContent = '⚠ Confirm Reset?';
          rbacResetMatrixBtn.className = 'px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-[10px] font-bold text-nexus-danger transition';
          showToast('Tap "Confirm Reset?" within 4s to restore default permissions');
          clearTimeout(rbacResetMatrixTimer);
          rbacResetMatrixTimer = setTimeout(disarmRbacMatrixReset, 4000);
          return;
        }
        disarmRbacMatrixReset();
        const st = getWorkspaceRbacState();
        st.matrix = createDefaultRbacMatrix();
        saveRbacStore();
        renderTeam();
        showToast('Permission matrix restored to defaults');
      });

      // Initialize RBAC Module
      loadRbacStore();
      upgradeTeamRoleDropdowns();
      renderTeam();

      setInterval(() => {
        if (!document.hidden && teamMembers.some((m) => m.status === 'Pending' && isInviteExpired(m))) {
          renderTeam();
        }
      }, 30000);

      // -------------------------------------------------------------------
      // 14. EXTENDED SETTINGS SUITE (GENERAL · ACCOUNT · PROFILE · APPEARANCE · SECURITY · API)
      // -------------------------------------------------------------------
      const CFG_STORAGE_KEY = 'nexusCoreExtendedSettings_v1';
      const topbarAvatarEl = document.querySelector('header div[title="Workspace administrator"]');

      function cfgMakeMaskedKey(env) {
        const prefix = env === 'Production' ? 'nxc_live_' : (env === 'Staging' ? 'nxc_stg_' : 'nxc_dev_');
        const h = () => Math.random().toString(16).slice(2, 6);
        return `${prefix}${h()}••••••••••••${h()}`;
      }

      async function copyTextReliably(text) {
        const value = String(text ?? '');
        if (!value) return false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(value);
            return true;
          } catch (err) {
            // Fall through to execCommand fallback
          }
        }
        try {
          const ta = document.createElement('textarea');
          ta.value = value;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-9999px';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          const copied = document.execCommand('copy');
          ta.remove();
          return Boolean(copied);
        } catch (err) {
          return false;
        }
      }

      function createDefaultExtendedSettings() {
        const now = Date.now();
        return {
          general: {
            timezone: 'Asia/Kolkata',
            locale: 'en-US',
            dateFormat: 'mdy-12',
            defaultPage: 'overview',
            autoSync: true
          },
          account: {
            status: 'Active',
            recoveryEmail: 'security@northstarlabs.io',
            orgType: 'Technology & SaaS',
            loginAlerts: true,
            maintNotices: true,
            notifications: [
              {
                id: 'ACC-NOTIF-1',
                kind: 'login',
                title: 'New device sign-in verified (Mobile Chrome · Android)',
                detail: 'Session SES-01 authenticated from Aligarh, IN. Login alert delivered to security@northstarlabs.io.',
                at: new Date(now - 14 * 60000).toISOString()
              },
              {
                id: 'ACC-NOTIF-2',
                kind: 'maintenance',
                title: 'Scheduled EU-West control-plane maintenance window',
                detail: 'Zero-downtime telemetry patch window scheduled for Sunday 02:00 UTC (estimated duration 15 min).',
                at: new Date(now - 42 * 60000).toISOString()
              }
            ]
          },
          profile: {
            name: 'Mohd Arif',
            handle: '@arif_core',
            email: 'arif@northstarlabs.io',
            title: 'Platform Administrator',
            bio: 'Managing multi-workspace telemetry, AI infrastructure, and enterprise access controls.'
          },
          appearance: {
            theme: 'obsidian',
            accent: 'mint',
            density: 'comfortable',
            reduceMotion: false
          },
          security: {
            twoFactor: true,
            enforceSso: false,
            sessionTimeout: '30m',
            ipAllowlist: '10.0.0.0/8, 172.16.0.0/12',
            sessions: [
              { id: 'SES-01', device: 'Mobile Chrome · Android', location: 'Aligarh, IN', lastSeen: 'Active now', current: true },
              { id: 'SES-02', device: 'Nexus Web Console · Edge', location: 'Frankfurt, DE', lastSeen: '18 min ago', current: false },
              { id: 'SES-03', device: 'CLI Worker · Node SDK', location: 'Virginia, US', lastSeen: '2 hrs ago', current: false }
            ]
          },
          apiKeys: [
            {
              id: 'KEY-101',
              name: 'Primary Production Gateway',
              env: 'Production',
              maskedKey: 'nxc_live_98a4••••••••••••7c21',
              scopes: ['read:metrics', 'write:events', 'admin:keys'],
              status: 'Active',
              createdAt: '2026-09-12T10:00:00.000Z',
              lastUsed: '2 min ago'
            },
            {
              id: 'KEY-102',
              name: 'Analytics Ingestion Pipeline',
              env: 'Staging',
              maskedKey: 'nxc_stg_4b2e••••••••••••81f0',
              scopes: ['read:metrics', 'write:events'],
              status: 'Active',
              createdAt: '2026-10-28T14:20:00.000Z',
              lastUsed: '34 min ago'
            },
            {
              id: 'KEY-103',
              name: 'Legacy Audit Export Script',
              env: 'Development',
              maskedKey: 'nxc_dev_1d9c••••••••••••3a77',
              scopes: ['read:metrics'],
              status: 'Revoked',
              createdAt: '2026-07-04T08:15:00.000Z',
              lastUsed: 'Nov 14, 2026'
            }
          ]
        };
      }

      let cfgState = createDefaultExtendedSettings();
      let cfgRevokeAllArmed = false;
      let cfgRevokeAllTimer = null;
      let isSyncingTelemetryFlag = false;

      function loadExtendedSettings() {
        try {
          const raw = localStorage.getItem(CFG_STORAGE_KEY);
          if (!raw) return;
          const saved = JSON.parse(raw);
          if (!saved || typeof saved !== 'object') return;
          const def = createDefaultExtendedSettings();
          cfgState = {
            general: { ...def.general, ...(saved.general || {}) },
            account: {
              ...def.account,
              ...(saved.account || {}),
              notifications: Array.isArray(saved.account?.notifications)
                ? saved.account.notifications
                : def.account.notifications
            },
            profile: { ...def.profile, ...(saved.profile || {}) },
            appearance: { ...def.appearance, ...(saved.appearance || {}) },
            security: {
              ...def.security,
              ...(saved.security || {}),
              sessions: Array.isArray(saved.security?.sessions)
                ? saved.security.sessions
                : def.security.sessions
            },
            apiKeys: Array.isArray(saved.apiKeys) ? saved.apiKeys : def.apiKeys,
            apiKeySeq: Number(saved.apiKeySeq) || 104
          };
        } catch (err) {
          // Ignore storage read errors
        }
      }

      function cfgGenerateUniqueApiKeyId() {
        const existingIds = new Set(cfgState.apiKeys.map((k) => String(k.id)));
        const maxExisting = cfgState.apiKeys.reduce((max, k) => {
          const m = String(k.id || '').match(/^KEY-(\d+)$/);
          return m ? Math.max(max, Number(m[1])) : max;
        }, 100);
        let seq = Math.max(Number(cfgState.apiKeySeq) || 104, maxExisting + 1);
        let candidate = `KEY-${seq}`;
        while (existingIds.has(candidate)) {
          seq += 1;
          candidate = `KEY-${seq}`;
        }
        cfgState.apiKeySeq = seq + 1;
        return candidate;
      }

      function saveExtendedSettings() {
        try {
          localStorage.setItem(CFG_STORAGE_KEY, JSON.stringify(cfgState));
          return true;
        } catch (err) {
          return false;
        }
      }

      // --- A. GLOBAL TIMEZONE, LOCALE & DATE FORMATTER ---
      function formatWithGeneralPrefs(input, mode = 'datetime') {
        const d = input instanceof Date ? input : new Date(input);
        if (!input || Number.isNaN(d.getTime())) return '—';
        const tz = cfgState.general.timezone || 'Asia/Kolkata';
        const loc = cfgState.general.locale || 'en-US';
        const fmt = cfgState.general.dateFormat || 'mdy-12';

        try {
          if (fmt === 'dmy-24' || fmt === 'iso-24') {
            const parts = new Intl.DateTimeFormat('en-GB', {
              timeZone: tz,
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hourCycle: 'h23'
            }).formatToParts(d);
            const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
            const hh = map.hour === '24' ? '00' : map.hour;
            const dateStr = fmt === 'iso-24'
              ? `${map.year}-${map.month}-${map.day}`
              : `${map.day}/${map.month}/${map.year}`;
            if (mode === 'date') return dateStr;
            if (mode === 'time') return `${hh}:${map.minute}:${map.second}`;
            return fmt === 'iso-24'
              ? `${dateStr} ${hh}:${map.minute}`
              : `${dateStr}, ${hh}:${map.minute}`;
          }

          // Strict MDY + 12-hour order while respecting Locale month name & AM/PM
          const parts = new Intl.DateTimeFormat(loc, {
            timeZone: tz,
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
          }).formatToParts(d);
          const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
          const dateStr = `${map.month} ${map.day}, ${map.year}`;
          const period = map.dayPeriod ? ` ${map.dayPeriod}` : '';
          if (mode === 'date') return dateStr;
          if (mode === 'time') return `${map.hour}:${map.minute}:${map.second}${period}`;
          return `${dateStr}, ${map.hour}:${map.minute}${period}`;
        } catch (err) {
          return d.toLocaleString();
        }
      }

      // Override fmtWsDate (used by Workspaces, RBAC Invites, API Keys)
      fmtWsDate = function (iso) {
        return formatWithGeneralPrefs(iso, 'date');
      };

      // Hook dashboard renderers so Timezone / Locale / Date Format apply everywhere
      const _cfgOrigRenderDataExplorer = renderDataExplorer;
      renderDataExplorer = function () {
        _cfgOrigRenderDataExplorer.apply(this, arguments);
        document.querySelectorAll('#dataTableBody tr[data-record-id]').forEach((row) => {
          const rec = dataRecords.find((r) => r.id === row.dataset.recordId);
          if (rec && row.lastElementChild) {
            row.lastElementChild.textContent = formatWithGeneralPrefs(rec.timestamp, 'datetime');
          }
        });
      };

      document.getElementById('dataTableBody')?.addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-record-id]');
        if (!row) return;
        const rec = dataRecords.find((r) => r.id === row.dataset.recordId);
        const tsEl = document.getElementById('detailEventTimestamp');
        if (rec && tsEl) tsEl.textContent = formatWithGeneralPrefs(rec.timestamp, 'datetime');
      });

      const _cfgOrigRenderApiLogs = renderApiLogs;
      renderApiLogs = function () {
        _cfgOrigRenderApiLogs.apply(this, arguments);
        document.querySelectorAll('#apiLogsTableBody tr[data-log-id]').forEach((row) => {
          const log = apiLogs.find((l) => l.id === row.dataset.logId);
          if (log && row.children[1]) {
            row.children[1].textContent = formatWithGeneralPrefs(log.time, 'datetime');
          }
        });
      };

      document.getElementById('apiLogsTableBody')?.addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-log-id]');
        if (!row) return;
        const log = apiLogs.find((l) => l.id === row.dataset.logId);
        const box = document.getElementById('apiModalDiagnostics');
        if (!log || !box) return;
        const cards = box.querySelectorAll('.grid strong');
        if (cards[3]) cards[3].textContent = formatWithGeneralPrefs(log.time, 'datetime');
      });

      const _cfgOrigRenderInfra = renderInfra;
      renderInfra = function () {
        _cfgOrigRenderInfra.apply(this, arguments);
        const metaEl = document.getElementById('infraHealthMeta');
        if (metaEl) {
          const dotColor = infraAutoCheckEnabled ? 'bg-nexus-accent animate-pulse' : 'bg-slate-500';
          metaEl.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${dotColor}"></span><span>Simulated cluster check: ${formatWithGeneralPrefs(infraLastCheckAt, 'time')} (${cfgState.general.timezone}) · Probe #${infraCheckCycle}</span>`;
        }
        document.querySelectorAll('#infraTableBody tr[data-service-id]').forEach((row) => {
          const s = infraServices.find((item) => item.id === row.dataset.serviceId);
          const sub = row.querySelector('td:first-child .font-mono');
          if (s && sub) sub.textContent = `${s.id} · Checked ${formatWithGeneralPrefs(s.lastChecked, 'time')}`;
        });
        const sel = infraServices.find((item) => item.id === selectedInfraServiceId);
        const checkedEl = document.getElementById('infraDetailChecked');
        if (sel && checkedEl) checkedEl.textContent = formatWithGeneralPrefs(sel.lastChecked, 'time');
        if (sel) {
          const histRows = document.querySelectorAll('#infraLifecycleHistory > div');
          sel.statusHistory.slice(0, 4).forEach((ev, i) => {
            const tsSpan = histRows[i]?.querySelector('.font-mono');
            if (tsSpan) tsSpan.textContent = formatWithGeneralPrefs(ev.at, 'time');
          });
        }
      };

      const _cfgOrigRenderIncidents = renderIncidents;
      renderIncidents = function () {
        _cfgOrigRenderIncidents.apply(this, arguments);
        document.querySelectorAll('#incListContainer button[data-inc-id]').forEach((btn) => {
          const inc = infraIncidents.find((i) => i.id === btn.dataset.incId);
          const tsSpan = btn.querySelector('.font-mono.tabular-nums');
          if (inc && tsSpan) tsSpan.textContent = formatWithGeneralPrefs(inc.createdAt, 'datetime');
        });
        const activeInc = infraIncidents.find((i) => i.id === selectedIncidentId);
        if (activeInc) {
          const cEl = document.getElementById('incDetailCreated');
          const uEl = document.getElementById('incDetailUpdated');
          const rEl = document.getElementById('incDetailResolved');
          if (cEl) cEl.textContent = formatWithGeneralPrefs(activeInc.createdAt, 'datetime');
          if (uEl) uEl.textContent = formatWithGeneralPrefs(activeInc.updatedAt, 'datetime');
          if (rEl && activeInc.resolvedAt) rEl.textContent = formatWithGeneralPrefs(activeInc.resolvedAt, 'datetime');

          const ordered = [...activeInc.timeline].sort((a, b) => a.at - b.at).reverse();
          const vis = incTimelineExpanded ? ordered : ordered.slice(0, 5);
          document.querySelectorAll('#incTimelineList li').forEach((li, i) => {
            const tsSpan = li.querySelector('.font-mono.tabular-nums');
            if (vis[i] && tsSpan) tsSpan.textContent = formatWithGeneralPrefs(vis[i].at, 'datetime');
          });
        }
      };

      const _cfgOrigUpdateOverview = updateOverviewAndAnalytics;
      updateOverviewAndAnalytics = function () {
        _cfgOrigUpdateOverview.apply(this, arguments);
        const updEl = document.getElementById('updatedAt');
        if (updEl && !isInitialLoad) {
          updEl.textContent = `Updated at ${formatWithGeneralPrefs(new Date(), 'time')}`;
        }
      };

      // --- B. NOTIFICATION FLOW (LOGIN ALERTS & MAINTENANCE NOTICES) ---
      const _cfgOrigBuildEvents = buildConsolidatedEvents;
      buildConsolidatedEvents = function () {
        const events = _cfgOrigBuildEvents.apply(this, arguments);
        const list = Array.isArray(cfgState.account.notifications) ? cfgState.account.notifications : [];
        list.forEach((n) => {
          if (n.kind === 'login' && !cfgState.account.loginAlerts) return;
          if (n.kind === 'maintenance' && !cfgState.account.maintNotices) return;
          events.push({
            source: 'account',
            sourceLabel: n.kind === 'login' ? 'Account · Login Alert' : 'Account · Maintenance',
            tone: n.kind === 'login' ? 'amber' : 'blue',
            title: n.title,
            detail: n.detail,
            at: new Date(n.at),
            page: 'settings'
          });
        });
        return events.sort((a, b) => b.at - a.at);
      };

      const _cfgOrigRenderOps = renderOpsConsolidatedView;
      renderOpsConsolidatedView = function () {
        _cfgOrigRenderOps.apply(this, arguments);
        const syncEl = document.getElementById('opsLastSync');
        if (syncEl) {
          syncEl.textContent = cfgState.general.autoSync
            ? `Synced ${formatWithGeneralPrefs(new Date(), 'time')} · ${cfgState.general.timezone}`
            : `Telemetry paused · ${formatWithGeneralPrefs(new Date(), 'time')}`;
        }
        const allEv = buildConsolidatedEvents();
        const filteredEv = allEv.filter((ev) => opsEventFilter === 'all' || ev.source === opsEventFilter);
        const visEv = opsEventsExpanded ? filteredEv.slice(0, 24) : filteredEv.slice(0, 6);
        document.querySelectorAll('#opsEventsList li').forEach((li, idx) => {
          const tsSpan = li.querySelector('.font-mono.tabular-nums');
          if (visEv[idx] && tsSpan) tsSpan.textContent = formatWithGeneralPrefs(visEv[idx].at, 'datetime');
        });
      };

      function emitAccountNotification(kind, title, detail) {
        const isEnabled = kind === 'login' ? cfgState.account.loginAlerts : cfgState.account.maintNotices;
        if (!isEnabled) {
          const label = kind === 'login' ? 'Login Alerts' : 'Maintenance Notices';
          showToast(`${label} are turned OFF — notification suppressed`, 'error');
          return false;
        }
        if (!Array.isArray(cfgState.account.notifications)) cfgState.account.notifications = [];
        cfgState.account.notifications.unshift({
          id: `ACC-NOTIF-${Date.now().toString().slice(-4)}`,
          kind,
          title,
          detail,
          at: new Date().toISOString()
        });
        if (cfgState.account.notifications.length > 10) cfgState.account.notifications.length = 10;
        saveExtendedSettings();
        renderAccountNotificationFlowBox();
        renderOpsConsolidatedView();
        showToast(`${kind === 'login' ? 'Login alert' : 'Maintenance notice'} sent to ${cfgState.account.recoveryEmail}`);
        return true;
      }

      function renderAccountNotificationFlowBox() {
        const accSection = document.getElementById('cfgAccountSection');
        if (!accSection) return;
        let box = document.getElementById('cfgAccountNotifFlow');
        if (!box) {
          box = document.createElement('div');
          box.id = 'cfgAccountNotifFlow';
          box.className = 'mt-5 pt-4 border-t border-nexus-border space-y-2.5';
          accSection.appendChild(box);
          box.addEventListener('click', (e) => {
            if (e.target.closest('#cfgTestLoginAlertBtn')) {
              emitAccountNotification(
                'login',
                'Simulated new device sign-in detected (Desktop Safari)',
                `Alert routed to ${cfgState.account.recoveryEmail} & Overview Operational Events.`
              );
              return;
            }
            if (e.target.closest('#cfgTestMaintNoticeBtn')) {
              emitAccountNotification(
                'maintenance',
                'Platform maintenance notice: API Gateway upgrade',
                `Advance notice dispatched to ${cfgState.account.recoveryEmail} & Overview Operational Events.`
              );
            }
          });
        }

        const activeNotifs = (cfgState.account.notifications || []).filter((n) =>
          (n.kind === 'login' && cfgState.account.loginAlerts) ||
          (n.kind === 'maintenance' && cfgState.account.maintNotices)
        );
        box.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="text-[10px] font-bold tracking-[1.6px] text-nexus-muted uppercase">NOTIFICATION FLOW · LIVE SYNCED</div>
              <p class="text-[11px] text-nexus-muted mt-0.5">Active notices route directly to Overview Operational Events &amp; ${escapeHtml(cfgState.account.recoveryEmail)}.</p>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button id="cfgTestLoginAlertBtn" type="button" class="h-7 px-2.5 rounded-lg bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-[10px] font-semibold text-nexus-amber transition">Test Login Alert</button>
              <button id="cfgTestMaintNoticeBtn" type="button" class="h-7 px-2.5 rounded-lg bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-[10px] font-semibold text-nexus-blue transition">Test Maintenance</button>
            </div>
          </div>
          <div class="space-y-1.5">
            ${activeNotifs.length
              ? activeNotifs.slice(0, 3).map((n) => `
                  <div class="p-2.5 rounded-xl bg-nexus-raised border border-nexus-border flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                    <span class="text-nexus-text"><strong class="${n.kind === 'login' ? 'text-nexus-amber' : 'text-nexus-blue'}">${n.kind === 'login' ? 'Login Alert' : 'Maintenance'}:</strong> ${escapeHtml(n.title)}</span>
                    <span class="font-mono text-[10px] text-nexus-muted tabular-nums shrink-0">${formatWithGeneralPrefs(n.at, 'datetime')}</span>
                  </div>`).join('')
              : '<div class="p-3 rounded-xl bg-nexus-raised/50 border border-nexus-border text-xs text-nexus-muted">All account notifications are currently muted.</div>'}
          </div>
        `;
      }

      // --- C. LIVE TELEMETRY SYNC <-> INFRASTRUCTURE POLLING ---
      function applyTelemetrySyncState(enabled) {
        if (isSyncingTelemetryFlag) return;
        isSyncingTelemetryFlag = true;
        try {
          cfgState.general.autoSync = Boolean(enabled);
          infraAutoCheckEnabled = Boolean(enabled);
          const toggleEl = document.getElementById('cfgAutoSyncToggle');
          if (toggleEl) toggleEl.checked = Boolean(enabled);
          syncInfraAutoCheck();
          renderOpsConsolidatedView();
        } finally {
          isSyncingTelemetryFlag = false;
        }
      }

      // Keep General toggle synced when Infrastructure's Auto-Check button is clicked
      document.getElementById('infraAutoCheckBtn')?.addEventListener('click', () => {
        if (isSyncingTelemetryFlag) return;
        cfgState.general.autoSync = Boolean(infraAutoCheckEnabled);
        const toggleEl = document.getElementById('cfgAutoSyncToggle');
        if (toggleEl) toggleEl.checked = Boolean(infraAutoCheckEnabled);
        saveExtendedSettings();
        renderOpsConsolidatedView();
      });

      // --- D. PAUSE ACCOUNT REAL ACCESS RESTRICTION ---
      function ensurePausedBanner() {
        const mainEl = document.querySelector('main');
        if (!mainEl) return null;
        let banner = document.getElementById('cfgPausedBanner');
        if (!banner) {
          banner = document.createElement('div');
          banner.id = 'cfgPausedBanner';
          banner.setAttribute('role', 'alert');
          banner.className = 'hidden mb-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-nexus-amber flex-col sm:flex-row sm:items-center justify-between gap-3';
          banner.innerHTML = `
            <div class="min-w-0">
              <strong class="block text-xs sm:text-sm font-bold">⚠ Account Paused — Read-Only Restriction Active</strong>
              <p class="text-[11px] opacity-90 mt-0.5">All workspace edits, role changes, incidents, API key mutations, and settings changes are blocked until you reactivate your account.</p>
            </div>
            <button id="cfgBannerReactivateBtn" type="button" class="h-9 px-4 rounded-xl bg-nexus-accent hover:brightness-110 text-[#06201b] font-bold text-xs transition shrink-0">Reactivate Account</button>
          `;
          mainEl.prepend(banner);
          banner.querySelector('#cfgBannerReactivateBtn')?.addEventListener('click', () => {
            cfgState.account.status = 'Active';
            applyAccountPauseState();
            renderAllExtendedSettings();
            if (saveExtendedSettings()) showToast('Account reactivated — full access restored');
            else showToast('Save failed: browser storage unavailable', 'error');
          });
        }
        return banner;
      }

      function applyAccountPauseState() {
        ensurePausedBanner();
        const isPaused = cfgState.account.status === 'Paused';
        document.body.classList.toggle('account-paused', isPaused);
      }

      const PAUSED_BLOCKED_SELECTOR = [
        '#incOpenCreateBtn', '#incDetailEditBtn', '#incAdvanceStatusBtn', '#incResetDataBtn', '#incWorkflowStages button',
        '#infraLifecycleControls button', '#infraRunCheckBtn', '#infraProbeSingleBtn', '#infraAutoCheckBtn',
        '#aiToggleModelButton', '#aiSaveModelConfig', 'button[data-provider-toggle]',
        '#openInviteModalBtn', '#rbacApplyRoleBtn', '#rbacRemoveMemberBtn', '#rbacStatusActions button',
        '#rbacInviteList button[data-inv-accept]', '#rbacInviteList button[data-inv-resend]',
        '#rbacInviteList button[data-inv-expire]', '#rbacInviteList button[data-inv-revoke]',
        '#rbacMatrixBody button', '#rbacResetMatrixBtn',
        '#wsOpenCreateBtn', '#wsResetDataBtn', 'button[data-ws-switch]', 'button[data-ws-edit]', 'button[data-ws-toggle]',
        '#saveSettingsBtn', '#regenApiKeyBtn',
        '#cfgRevokeAllSessionsBtn', 'button[data-cfg-revoke-session]',
        'button[data-cfg-key-rotate]', 'button[data-cfg-key-revoke]', 'button[data-cfg-key-delete]',
        '#cfgThemeBtns button', '#cfgAccentBtns button', '#cfgDensityBtns button', '#cfgResetAppearanceBtn',
        '#cfgTestLoginAlertBtn', '#cfgTestMaintNoticeBtn'
      ].join(', ');

      // Capture-phase access guards when Account is Paused
      document.addEventListener('submit', (e) => {
        if (cfgState.account.status !== 'Paused') return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        showToast('Account is paused — reactivate your account to save changes', 'error');
      }, true);

      document.addEventListener('click', (e) => {
        if (cfgState.account.status !== 'Paused') return;
        if (e.target.closest('#cfgToggleAccountStatusBtn, #cfgBannerReactivateBtn')) return;
        const blockedBtn = e.target.closest(PAUSED_BLOCKED_SELECTOR);
        const blockedToggle = e.target.closest('#page-settings .toggle-checkbox, #page-settings label:has(.toggle-checkbox)');
        if (blockedBtn || blockedToggle) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          showToast('Account is paused — reactivate your account to make changes', 'error');
        }
      }, true);

      // --- E. CLIPBOARD COPY FIXES FOR EXISTING BUTTONS (SECTION 9 & SECTION 13) ---
      document.getElementById('copyApiKeyBtn')?.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const ok = await copyTextReliably(settingsApiKeyInput ? settingsApiKeyInput.value : '');
        if (ok) showToast('API key copied to clipboard');
        else showToast('Copy failed: clipboard access unavailable', 'error');
      }, true);

      document.getElementById('rbacInviteList')?.addEventListener('click', async (e) => {
        const copyBtn = e.target.closest('button[data-inv-copy]');
        if (!copyBtn) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const m = teamMembers.find((item) => item.email === copyBtn.dataset.invCopy);
        if (!m) return;
        if (m.status === 'Expired' || isInviteExpired(m)) {
          renderTeam();
          showToast('Expired invite link cannot be copied — renew first', 'error');
          return;
        }
        const ws = getActiveWorkspace();
        const url = `https://nexuscore.app/invite?ws=${encodeURIComponent(ws?.id || 'ws')}&token=${encodeURIComponent(m.inviteToken || 'inv_demo')}`;
        const ok = await copyTextReliably(url);
        if (ok) showToast(`Invite link copied for ${m.name}`);
        else showToast('Copy failed: clipboard access unavailable', 'error');
      }, true);

      // --- F. RENDERERS FOR EXTENDED SETTINGS ---
      function cfgStatusPill(status) {
        if (status === 'Active' || status === 'Enabled' || status === 'Current') {
          return `<span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-nexus-accent text-[10px] font-bold">${escapeHtml(status)}</span>`;
        }
        if (status === 'Paused' || status === 'Staging') {
          return `<span class="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-nexus-amber text-[10px] font-bold">${escapeHtml(status)}</span>`;
        }
        return `<span class="px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-nexus-danger text-[10px] font-bold">${escapeHtml(status)}</span>`;
      }

      function applyAppearanceToDOM() {
        const { theme, accent, density, reduceMotion } = cfgState.appearance;
        document.body.classList.remove('theme-midnight', 'theme-light', 'accent-blue', 'accent-purple', 'accent-amber', 'density-compact', 'motion-reduced');
        if (theme === 'midnight') document.body.classList.add('theme-midnight');
        if (theme === 'light') document.body.classList.add('theme-light');
        if (accent === 'blue') document.body.classList.add('accent-blue');
        if (accent === 'purple') document.body.classList.add('accent-purple');
        if (accent === 'amber') document.body.classList.add('accent-amber');
        if (density === 'compact') document.body.classList.add('density-compact');
        if (reduceMotion) document.body.classList.add('motion-reduced');

        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
          metaTheme.setAttribute('content', theme === 'light' ? '#f3f6fb' : (theme === 'midnight' ? '#050816' : '#080b12'));
        }

        document.querySelectorAll('#cfgThemeBtns button[data-cfg-theme]').forEach((b) => {
          const act = b.dataset.cfgTheme === theme;
          b.setAttribute('aria-pressed', String(act));
          b.className = act
            ? 'p-3 rounded-xl border text-left transition bg-nexus-accent/10 border-nexus-accent/50'
            : 'p-3 rounded-xl border text-left transition bg-nexus-raised hover:bg-[#1a2535] border-nexus-border';
        });
        document.querySelectorAll('#cfgAccentBtns button[data-cfg-accent]').forEach((b) => {
          const act = b.dataset.cfgAccent === accent;
          b.setAttribute('aria-pressed', String(act));
          b.className = act
            ? 'h-8 px-3 rounded-lg border border-nexus-accent bg-nexus-accent/15 text-xs font-semibold text-nexus-text inline-flex items-center gap-1.5 transition'
            : 'h-8 px-3 rounded-lg border border-nexus-border bg-nexus-raised text-xs font-semibold text-nexus-muted inline-flex items-center gap-1.5 transition';
        });
        document.querySelectorAll('#cfgDensityBtns button[data-cfg-density]').forEach((b) => {
          const act = b.dataset.cfgDensity === density;
          b.setAttribute('aria-pressed', String(act));
          b.className = act
            ? 'h-8 px-3 rounded-lg border border-nexus-accent bg-nexus-accent/15 text-xs font-semibold text-nexus-accent transition'
            : 'h-8 px-3 rounded-lg border border-nexus-border bg-nexus-raised text-xs font-semibold text-nexus-muted transition';
        });
        const motEl = document.getElementById('cfgReduceMotionToggle');
        if (motEl) motEl.checked = Boolean(reduceMotion);
      }

      function renderProfileUI() {
        const p = cfgState.profile;
        const initials = String(p.name || 'A').split(/\s+/).slice(0, 2).map((s) => s[0] || '').join('').toUpperCase() || 'A';
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

        setVal('cfgProfileName', p.name);
        setVal('cfgProfileHandle', p.handle);
        setVal('cfgProfileEmail', p.email);
        setVal('cfgProfileTitle', p.title);
        setVal('cfgProfileBio', p.bio);

        setTxt('cfgProfilePreviewAvatar', initials);
        setTxt('cfgProfilePreviewName', p.name);
        setTxt('cfgProfilePreviewHandle', p.handle);
        setTxt('cfgProfilePreviewMeta', `${p.title} · ${p.email}`);

        if (topbarAvatarEl) {
          topbarAvatarEl.textContent = initials.slice(0, 1);
          topbarAvatarEl.setAttribute('title', `${p.name} · ${p.title}`);
        }
      }

      function renderSecurityUI() {
        const sec = cfgState.security;
        const t2fa = document.getElementById('cfg2faToggle');
        const tSso = document.getElementById('cfgSsoToggle');
        const timeoutEl = document.getElementById('cfgSessionTimeout');
        const ipEl = document.getElementById('cfgIpAllowlist');
        if (t2fa) t2fa.checked = Boolean(sec.twoFactor);
        if (tSso) tSso.checked = Boolean(sec.enforceSso);
        if (timeoutEl) timeoutEl.value = sec.sessionTimeout || '30m';
        if (ipEl) ipEl.value = sec.ipAllowlist || '';

        const badgeEl = document.getElementById('cfg2faStatusBadge');
        if (badgeEl) badgeEl.innerHTML = cfgStatusPill(sec.twoFactor ? 'Enabled' : 'Disabled');

        const listEl = document.getElementById('cfgSessionsList');
        if (listEl) {
          listEl.innerHTML = sec.sessions.length
            ? sec.sessions.map((s) => `
                <div class="p-3 rounded-xl bg-nexus-raised border border-nexus-border flex flex-wrap items-center justify-between gap-2.5">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <strong class="text-xs text-nexus-text">${escapeHtml(s.device)}</strong>
                      ${s.current ? cfgStatusPill('Current') : ''}
                    </div>
                    <div class="text-[11px] text-nexus-muted mt-0.5">${escapeHtml(s.location)} · ${escapeHtml(s.lastSeen)}</div>
                  </div>
                  ${s.current
                    ? '<span class="text-[10px] font-mono text-nexus-muted">Active session</span>'
                    : `<button type="button" data-cfg-revoke-session="${escapeHtml(s.id)}" class="h-7 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-nexus-danger text-[10px] font-semibold transition">Revoke</button>`}
                </div>`).join('')
            : '<div class="p-4 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-muted">No active sessions.</div>';
        }

        const revokeAllBtn = document.getElementById('cfgRevokeAllSessionsBtn');
        if (revokeAllBtn) {
          const others = sec.sessions.filter((s) => !s.current).length;
          revokeAllBtn.disabled = others === 0;
          revokeAllBtn.classList.toggle('opacity-40', others === 0);
          revokeAllBtn.classList.toggle('cursor-not-allowed', others === 0);
        }
      }

      function renderApiConfigUI() {
        const listEl = document.getElementById('cfgApiKeysList');
        const sumEl = document.getElementById('cfgApiKeysSummary');
        const filterVal = document.getElementById('cfgApiKeyStatusFilter')?.value || 'all';
        if (!listEl) return;

        const activeCount = cfgState.apiKeys.filter((k) => k.status === 'Active').length;
        const revokedCount = cfgState.apiKeys.length - activeCount;
        if (sumEl) sumEl.textContent = `${activeCount} active · ${revokedCount} revoked`;

        const visible = cfgState.apiKeys.filter((k) => filterVal === 'all' || k.status === filterVal);
        listEl.innerHTML = visible.length
          ? visible.map((k) => {
              const isRevoked = k.status === 'Revoked';
              const envCls = k.env === 'Production'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-nexus-accent'
                : (k.env === 'Staging' ? 'bg-amber-500/10 border-amber-500/30 text-nexus-amber' : 'bg-blue-500/10 border-blue-500/30 text-nexus-blue');
              const scopesHtml = (k.scopes || []).map((sc) =>
                `<span class="px-2 py-0.5 rounded-md bg-nexus-bg border border-nexus-border font-mono text-[10px] text-slate-300">${escapeHtml(sc)}</span>`
              ).join('');
              return `
                <article class="p-3.5 rounded-xl border ${isRevoked ? 'bg-rose-500/5 border-rose-500/30' : 'bg-nexus-raised border-nexus-border'} space-y-2.5">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <strong class="text-xs sm:text-sm text-nexus-text">${escapeHtml(k.name)}</strong>
                        <span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ${envCls}">${escapeHtml(k.env)}</span>
                        ${cfgStatusPill(k.status)}
                      </div>
                      <div class="font-mono text-[11px] mt-1 ${isRevoked ? 'text-nexus-danger line-through' : 'text-nexus-accent'}">${escapeHtml(k.maskedKey)}</div>
                    </div>
                    <div class="text-[10px] font-mono text-nexus-muted tabular-nums">Created ${fmtWsDate(k.createdAt)} · Used ${escapeHtml(k.lastUsed)}</div>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5">${scopesHtml}</div>
                  <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-nexus-border/60">
                    <button type="button" data-cfg-key-copy="${escapeHtml(k.id)}" ${isRevoked ? 'disabled' : ''} class="h-7 px-2.5 rounded-lg bg-nexus-panel hover:bg-[#1d293a] border border-nexus-border text-nexus-text font-semibold text-[10px] transition ${isRevoked ? 'opacity-35 cursor-not-allowed' : ''}">Copy</button>
                    <button type="button" data-cfg-key-rotate="${escapeHtml(k.id)}" ${isRevoked ? 'disabled' : ''} class="h-7 px-2.5 rounded-lg bg-nexus-panel hover:bg-[#1d293a] border border-nexus-border text-nexus-blue font-semibold text-[10px] transition ${isRevoked ? 'opacity-35 cursor-not-allowed' : ''}">Rotate</button>
                    ${isRevoked
                      ? `<button type="button" data-cfg-key-delete="${escapeHtml(k.id)}" class="h-7 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-nexus-danger font-semibold text-[10px] transition">Delete</button>`
                      : `<button type="button" data-cfg-key-revoke="${escapeHtml(k.id)}" class="h-7 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-nexus-danger font-semibold text-[10px] transition">Revoke Key</button>`}
                  </div>
                </article>`;
            }).join('')
          : '<div class="p-5 rounded-xl bg-nexus-raised/50 border border-nexus-border text-center text-xs text-nexus-muted">No API keys match this status filter.</div>';
      }

      function refreshAllDateFormattedViews() {
        renderDataExplorer();
        renderApiLogs();
        renderInfra();
        renderIncidents();
        renderWorkspaces();
        renderTeam();
        renderApiConfigUI();
        renderAccountNotificationFlowBox();
        renderOpsConsolidatedView();
      }

      function renderAllExtendedSettings() {
        const g = cfgState.general;
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
        setVal('cfgTimezone', g.timezone);
        setVal('cfgLocale', g.locale);
        setVal('cfgDateFormat', g.dateFormat);
        setVal('cfgDefaultPage', g.defaultPage);
        const autoSyncEl = document.getElementById('cfgAutoSyncToggle');
        if (autoSyncEl) autoSyncEl.checked = Boolean(g.autoSync);

        const a = cfgState.account;
        setVal('cfgRecoveryEmail', a.recoveryEmail);
        setVal('cfgAccountOrgType', a.orgType);
        const lAlert = document.getElementById('cfgLoginAlertToggle');
        const mNotice = document.getElementById('cfgMaintNoticeToggle');
        if (lAlert) lAlert.checked = Boolean(a.loginAlerts);
        if (mNotice) mNotice.checked = Boolean(a.maintNotices);
        const accBadge = document.getElementById('cfgAccountStatusBadge');
        if (accBadge) accBadge.innerHTML = cfgStatusPill(a.status);
        const accToggleBtn = document.getElementById('cfgToggleAccountStatusBtn');
        if (accToggleBtn) {
          accToggleBtn.textContent = a.status === 'Active' ? 'Pause Account' : 'Reactivate Account';
          accToggleBtn.className = a.status === 'Active'
            ? 'h-9 px-3.5 rounded-xl bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border text-nexus-amber font-semibold text-xs transition'
            : 'h-9 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-nexus-accent font-semibold text-xs transition';
        }

        applyAccountPauseState();
        renderAccountNotificationFlowBox();
        renderProfileUI();
        applyAppearanceToDOM();
        renderSecurityUI();
        renderApiConfigUI();
      }

      // Quick Jump Buttons
      document.getElementById('cfgSettingsSuite')?.addEventListener('click', (e) => {
        const jump = e.target.closest('button[data-cfg-scroll]');
        if (!jump) return;
        const target = document.getElementById(jump.dataset.cfgScroll);
        if (target) target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      });

      // 1. General Settings (Instant Polling Control + Global Date/Time Apply)
      document.getElementById('cfgAutoSyncToggle')?.addEventListener('change', (e) => {
        const nextVal = Boolean(e.target.checked);
        applyTelemetrySyncState(nextVal);
        if (saveExtendedSettings()) {
          showToast(nextVal ? 'Live telemetry polling resumed (10s)' : 'Live telemetry polling paused');
        } else {
          showToast('Save failed: browser storage unavailable', 'error');
        }
      });

      document.getElementById('cfgGeneralForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        cfgState.general = {
          timezone: document.getElementById('cfgTimezone').value,
          locale: document.getElementById('cfgLocale').value,
          dateFormat: document.getElementById('cfgDateFormat').value,
          defaultPage: document.getElementById('cfgDefaultPage').value,
          autoSync: Boolean(document.getElementById('cfgAutoSyncToggle')?.checked)
        };
        applyTelemetrySyncState(cfgState.general.autoSync);
        refreshAllDateFormattedViews();
        if (saveExtendedSettings()) showToast(`General settings applied (${cfgState.general.timezone})`);
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      // 2. Account Settings Submit & Pause Account Restriction Toggle
      document.getElementById('cfgAccountForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        cfgState.account.recoveryEmail = document.getElementById('cfgRecoveryEmail').value.trim();
        cfgState.account.orgType = document.getElementById('cfgAccountOrgType').value;
        cfgState.account.loginAlerts = Boolean(document.getElementById('cfgLoginAlertToggle')?.checked);
        cfgState.account.maintNotices = Boolean(document.getElementById('cfgMaintNoticeToggle')?.checked);
        renderAccountNotificationFlowBox();
        renderOpsConsolidatedView();
        if (saveExtendedSettings()) showToast('Account settings & notification routing saved');
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      document.getElementById('cfgToggleAccountStatusBtn')?.addEventListener('click', () => {
        cfgState.account.status = cfgState.account.status === 'Active' ? 'Paused' : 'Active';
        renderAllExtendedSettings();
        if (saveExtendedSettings()) {
          showToast(
            cfgState.account.status === 'Paused'
              ? 'Account paused — workspace switched to read-only restriction'
              : 'Account reactivated — full access restored',
            cfgState.account.status === 'Paused' ? 'error' : 'success'
          );
        } else {
          showToast('Save failed: browser storage unavailable', 'error');
        }
      });

      // 3. Profile Settings Submit
      document.getElementById('cfgProfileForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('cfgProfileName').value.trim();
        const handle = document.getElementById('cfgProfileHandle').value.trim();
        const email = document.getElementById('cfgProfileEmail').value.trim();
        const title = document.getElementById('cfgProfileTitle').value.trim();
        const bio = document.getElementById('cfgProfileBio').value.trim();
        if (!name || !email) return;
        cfgState.profile = { name, handle: handle.startsWith('@') ? handle : `@${handle}`, email, title, bio };
        renderProfileUI();
        if (saveExtendedSettings()) showToast('User profile updated');
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      // 4. Appearance Controls (Instant Live Update)
      document.getElementById('cfgThemeBtns')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-cfg-theme]');
        if (!btn) return;
        cfgState.appearance.theme = btn.dataset.cfgTheme;
        applyAppearanceToDOM();
        if (saveExtendedSettings()) showToast(`Theme changed to ${btn.dataset.cfgTheme}`);
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      document.getElementById('cfgAccentBtns')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-cfg-accent]');
        if (!btn) return;
        cfgState.appearance.accent = btn.dataset.cfgAccent;
        applyAppearanceToDOM();
        if (saveExtendedSettings()) showToast(`Accent color set to ${btn.dataset.cfgAccent}`);
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      document.getElementById('cfgDensityBtns')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-cfg-density]');
        if (!btn) return;
        cfgState.appearance.density = btn.dataset.cfgDensity;
        applyAppearanceToDOM();
        if (saveExtendedSettings()) showToast(`Interface density set to ${btn.dataset.cfgDensity}`);
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      document.getElementById('cfgReduceMotionToggle')?.addEventListener('change', (e) => {
        cfgState.appearance.reduceMotion = Boolean(e.target.checked);
        applyAppearanceToDOM();
        if (saveExtendedSettings()) showToast(cfgState.appearance.reduceMotion ? 'Reduced motion enabled' : 'Standard animations restored');
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      document.getElementById('cfgResetAppearanceBtn')?.addEventListener('click', () => {
        cfgState.appearance = createDefaultExtendedSettings().appearance;
        applyAppearanceToDOM();
        if (saveExtendedSettings()) showToast('Appearance restored to defaults');
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      // 5. Security Policy & Active Sessions (CIDR validation + Login Alert hook)
      function isValidIpAllowlist(str) {
        const trimmed = String(str || '').trim();
        if (!trimmed) return true;
        const cidrRe = /^(\d{1,3}\.){3}\d{1,3}(\/([0-9]|[1-2][0-9]|3[0-2]))?$/;
        return trimmed.split(',').map((s) => s.trim()).filter(Boolean).every((entry) => {
          if (!cidrRe.test(entry)) return false;
          const ip = entry.split('/')[0];
          return ip.split('.').every((oct) => Number(oct) >= 0 && Number(oct) <= 255);
        });
      }

      document.getElementById('cfgSecurityForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const ipAllowlist = document.getElementById('cfgIpAllowlist').value.trim();
        if (!isValidIpAllowlist(ipAllowlist)) {
          showToast('Invalid IP/CIDR entry in allowlist (e.g., 10.0.0.0/8)', 'error');
          document.getElementById('cfgIpAllowlist')?.focus();
          return;
        }
        cfgState.security.twoFactor = Boolean(document.getElementById('cfg2faToggle')?.checked);
        cfgState.security.enforceSso = Boolean(document.getElementById('cfgSsoToggle')?.checked);
        cfgState.security.sessionTimeout = document.getElementById('cfgSessionTimeout').value;
        cfgState.security.ipAllowlist = ipAllowlist;
        renderSecurityUI();
        if (saveExtendedSettings()) showToast('Security policy saved (enforcement in Phase 6)');
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      document.getElementById('cfgSessionsList')?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-cfg-revoke-session]');
        if (!btn) return;
        const id = btn.dataset.cfgRevokeSession;
        const idx = cfgState.security.sessions.findIndex((s) => s.id === id && !s.current);
        if (idx === -1) return;
        const removed = cfgState.security.sessions.splice(idx, 1)[0];
        if (cfgState.account.loginAlerts) {
          cfgState.account.notifications.unshift({
            id: `ACC-NOTIF-${Date.now().toString().slice(-4)}`,
            kind: 'login',
            title: `Session revoked: ${removed.device}`,
            detail: `Remote session from ${removed.location} terminated (simulated).`,
            at: new Date().toISOString()
          });
          if (cfgState.account.notifications.length > 10) cfgState.account.notifications.length = 10;
        }
        renderSecurityUI();
        renderAccountNotificationFlowBox();
        renderOpsConsolidatedView();
        if (saveExtendedSettings()) showToast(`Revoked session: ${removed.device}`);
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      const cfgRevokeAllBtn = document.getElementById('cfgRevokeAllSessionsBtn');
      function disarmCfgRevokeAll() {
        cfgRevokeAllArmed = false;
        clearTimeout(cfgRevokeAllTimer);
        if (cfgRevokeAllBtn) cfgRevokeAllBtn.textContent = 'Revoke Other Sessions';
      }
      cfgRevokeAllBtn?.addEventListener('click', () => {
        if (!cfgRevokeAllArmed) {
          cfgRevokeAllArmed = true;
          cfgRevokeAllBtn.textContent = '⚠ Confirm Revoke All?';
          showToast('Tap "Confirm Revoke All?" within 4s to sign out other devices');
          clearTimeout(cfgRevokeAllTimer);
          cfgRevokeAllTimer = setTimeout(disarmCfgRevokeAll, 4000);
          return;
        }
        disarmCfgRevokeAll();
        const revokedCount = cfgState.security.sessions.filter((s) => !s.current).length;
        cfgState.security.sessions = cfgState.security.sessions.filter((s) => s.current);
        if (cfgState.account.loginAlerts && revokedCount > 0) {
          cfgState.account.notifications.unshift({
            id: `ACC-NOTIF-${Date.now().toString().slice(-4)}`,
            kind: 'login',
            title: `Revoked ${revokedCount} other active device sessions`,
            detail: 'All non-current workspace sessions terminated (simulated).',
            at: new Date().toISOString()
          });
          if (cfgState.account.notifications.length > 10) cfgState.account.notifications.length = 10;
        }
        renderSecurityUI();
        renderAccountNotificationFlowBox();
        renderOpsConsolidatedView();
        if (saveExtendedSettings()) showToast('All other sessions revoked');
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      // 6. API Configuration (Create · Reliable Copy · Rotate · Revoke · Delete)
      document.getElementById('cfgCreateApiKeyForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (document.getElementById('cfgNewKeyName')?.value || '').trim();
        const env = document.getElementById('cfgNewKeyEnv')?.value || 'Production';
        const scopes = Array.from(document.querySelectorAll('#cfgCreateApiKeyForm input[name="cfgKeyScope"]:checked')).map((c) => c.value);
        if (!name) return;
        if (!scopes.length) {
          showToast('Select at least one API key scope', 'error');
          return;
        }
        if (cfgState.apiKeys.some((k) => k.name.trim().toLowerCase() === name.toLowerCase())) {
          showToast(`API key "${name}" already exists`, 'error');
          return;
        }
        cfgState.apiKeys.unshift({
          id: cfgGenerateUniqueApiKeyId(),
          name,
          env,
          maskedKey: cfgMakeMaskedKey(env),
          scopes,
          status: 'Active',
          createdAt: new Date().toISOString(),
          lastUsed: 'Never used'
        });
        document.getElementById('cfgNewKeyName').value = '';
        renderApiConfigUI();
        if (saveExtendedSettings()) showToast(`API key "${name}" created (simulated)`);
        else showToast('Save failed: browser storage unavailable', 'error');
      });

      document.getElementById('cfgApiKeyStatusFilter')?.addEventListener('change', renderApiConfigUI);

      document.getElementById('cfgApiKeysList')?.addEventListener('click', async (e) => {
        const copyBtn = e.target.closest('button[data-cfg-key-copy]');
        if (copyBtn) {
          const k = cfgState.apiKeys.find((item) => item.id === copyBtn.dataset.cfgKeyCopy && item.status === 'Active');
          if (!k) return;
          const ok = await copyTextReliably(k.maskedKey);
          if (ok) showToast(`Copied masked key for "${k.name}"`);
          else showToast('Copy failed: clipboard access unavailable', 'error');
          return;
        }
        const rotBtn = e.target.closest('button[data-cfg-key-rotate]');
        if (rotBtn) {
          const k = cfgState.apiKeys.find((item) => item.id === rotBtn.dataset.cfgKeyRotate && item.status === 'Active');
          if (!k) return;
          k.maskedKey = cfgMakeMaskedKey(k.env);
          k.lastUsed = 'Rotated just now';
          renderApiConfigUI();
          if (saveExtendedSettings()) showToast(`Rotated key "${k.name}" (simulated)`);
          else showToast('Save failed: browser storage unavailable', 'error');
          return;
        }
        const revBtn = e.target.closest('button[data-cfg-key-revoke]');
        if (revBtn) {
          const k = cfgState.apiKeys.find((item) => item.id === revBtn.dataset.cfgKeyRevoke && item.status === 'Active');
          if (!k) return;
          k.status = 'Revoked';
          k.lastUsed = 'Revoked now';
          renderApiConfigUI();
          if (saveExtendedSettings()) showToast(`Revoked key "${k.name}" (simulated)`);
          else showToast('Save failed: browser storage unavailable', 'error');
          return;
        }
        const delBtn = e.target.closest('button[data-cfg-key-delete]');
        if (delBtn) {
          const idx = cfgState.apiKeys.findIndex((item) => item.id === delBtn.dataset.cfgKeyDelete && item.status === 'Revoked');
          if (idx === -1) return;
          const removed = cfgState.apiKeys.splice(idx, 1)[0];
          renderApiConfigUI();
          if (saveExtendedSettings()) showToast(`Deleted revoked key "${removed.name}"`);
          else showToast('Save failed: browser storage unavailable', 'error');
        }
      });

      // Initialize Extended Settings Suite
      loadExtendedSettings();
      renderAllExtendedSettings();
      applyTelemetrySyncState(cfgState.general.autoSync);
      refreshAllDateFormattedViews();
      if (cfgState.general.defaultPage && cfgState.general.defaultPage !== 'overview') {
        const defaultNavBtn = Array.from(navButtons).find((b) => b.dataset.page === cfgState.general.defaultPage);
        if (defaultNavBtn) navigateTo(cfgState.general.defaultPage, defaultNavBtn);
      }

      // -------------------------------------------------------------------
      // 15. AUDIT TRAIL MODULE (CENTRAL LOGGER · ACTOR · BEFORE/AFTER · PERSISTENCE)
      // -------------------------------------------------------------------
      const AUDIT_STORAGE_KEY = 'nexusCoreAuditTrail_v1';
      const AUDIT_MAX_RECORDS = 250;

      let auditLogs = [];
      let auditSeqCounter = 1009;
      let auditCurrentPage = 1;
      let auditPageSize = 10;
      let auditSortKey = 'timestamp';
      let auditSortDir = 'desc';
      let filteredAuditLogs = [];
      let auditResetArmed = false;
      let auditResetTimer = null;

      function maskAuditSecret(val) {
        const s = String(val || '').trim();
        if (!s) return '[REDACTED]';
        const prefixMatch = s.match(/^(nxc_(?:live|stg|dev)_)/i);
        const prefix = prefixMatch ? prefixMatch[1] : '';
        const tail = s.length >= 4 ? s.slice(-4) : '••••';
        return `${prefix}••••••••••••${tail}`;
      }

      function auditSecretSig(val) {
        let h = 0;
        const s = String(val || '');
        for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
        return `sig_${h >>> 0}`;
      }

      function getCurrentAuditActor() {
        const p = cfgState?.profile || {};
        const fallbackMember = teamMembers.find((m) => m.role === 'Owner' && m.status === 'Active')
          || teamMembers.find((m) => m.status === 'Active')
          || teamMembers[0];
        const name = (p.name || fallbackMember?.name || 'Workspace User').trim();
        const email = (p.email || fallbackMember?.email || 'unauthenticated@workspace.local').trim();
        const matched = teamMembers.find(
          (m) => m.email.trim().toLowerCase() === email.toLowerCase() || m.name.trim().toLowerCase() === name.toLowerCase()
        );
        const role = matched ? matched.role : (fallbackMember?.role || 'Viewer');
        return { name, email, role, identityMode: 'Simulated (Phase 5)' };
      }

      function getCurrentAuditWorkspace() {
        const ws = getActiveWorkspace();
        return ws
          ? { id: ws.id, name: ws.name }
          : { id: 'ws_northstar_9f42a', name: 'Northstar Labs' };
      }

      function createDefaultAuditLogs() {
        const now = Date.now();
        const ws = { id: 'ws_northstar_9f42a', name: 'Northstar Labs' };
        const owner = { name: 'Mohd Arif', email: 'arif@northstarlabs.io', role: 'Owner' };
        const admin = { name: 'Sarah Jenkins', email: 'sarah@northstarlabs.io', role: 'Admin' };
        return [
          {
            id: 'AUD-1008',
            timestamp: new Date(now - 9 * 60000).toISOString(),
            actor: owner,
            workspace: ws,
            actionType: 'Security Policy',
            resource: 'Security',
            resourceId: 'sec_policy',
            summary: 'Verified Two-Factor Authentication (2FA) and CIDR IP Allowlist policy',
            before: { twoFactor: false, sessionTimeout: '1h' },
            after: { twoFactor: true, sessionTimeout: '30m' }
          },
          {
            id: 'AUD-1007',
            timestamp: new Date(now - 24 * 60000).toISOString(),
            actor: owner,
            workspace: ws,
            actionType: 'Status Change',
            resource: 'Incident',
            resourceId: 'INC-1004',
            summary: 'INC-1004 transitioned from Open to Investigating (Analytics Engine APAC)',
            before: { status: 'Open', severity: 'Critical' },
            after: { status: 'Investigating', severity: 'Critical' }
          },
          {
            id: 'AUD-1006',
            timestamp: new Date(now - 52 * 60000).toISOString(),
            actor: admin,
            workspace: ws,
            actionType: 'Create',
            resource: 'API Key',
            resourceId: 'KEY-102',
            summary: 'Created Staging API key "Analytics Ingestion Pipeline"',
            before: null,
            after: { name: 'Analytics Ingestion Pipeline', env: 'Staging', scopes: 'read:metrics, write:events', status: 'Active' }
          },
          {
            id: 'AUD-1005',
            timestamp: new Date(now - 2 * 3600000).toISOString(),
            actor: owner,
            workspace: ws,
            actionType: 'Permission Change',
            resource: 'Permissions',
            resourceId: 'Manager:team',
            summary: 'Updated Manager permission on Teams & Access module',
            before: { 'Manager · Teams & Access': 'None' },
            after: { 'Manager · Teams & Access': 'View' }
          },
          {
            id: 'AUD-1004',
            timestamp: new Date(now - 4 * 3600000).toISOString(),
            actor: admin,
            workspace: ws,
            actionType: 'Invite',
            resource: 'Invitation',
            resourceId: 'daniel@northstarlabs.io',
            summary: 'Invited Daniel Morales (daniel@northstarlabs.io) as Viewer',
            before: null,
            after: { name: 'Daniel Morales', email: 'daniel@northstarlabs.io', role: 'Viewer', status: 'Pending' }
          },
          {
            id: 'AUD-1003',
            timestamp: new Date(now - 7 * 3600000).toISOString(),
            actor: owner,
            workspace: { id: 'ws_atlas_4d81e', name: 'Atlas Core AI' },
            actionType: 'Create',
            resource: 'Workspace',
            resourceId: 'ws_atlas_4d81e',
            summary: 'Provisioned workspace "Atlas Core AI" in US-East (Virginia)',
            before: null,
            after: { name: 'Atlas Core AI', region: 'us-east-1', status: 'Active' }
          },
          {
            id: 'AUD-1002',
            timestamp: new Date(now - 16 * 3600000).toISOString(),
            actor: owner,
            workspace: ws,
            actionType: 'Update',
            resource: 'General Settings',
            resourceId: 'general_prefs',
            summary: 'Configured platform timezone and Live Telemetry Sync preference',
            before: { timezone: 'UTC', autoSync: false },
            after: { timezone: 'Asia/Kolkata', autoSync: true }
          },
          {
            id: 'AUD-1001',
            timestamp: new Date(now - 26 * 3600000).toISOString(),
            actor: admin,
            workspace: ws,
            actionType: 'Revoke',
            resource: 'API Key',
            resourceId: 'KEY-103',
            summary: 'Revoked legacy Development API key "Legacy Audit Export Script"',
            before: { status: 'Active' },
            after: { status: 'Revoked' }
          }
        ];
      }

      function saveAuditLogsToStorage() {
        try {
          localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify({
            seq: auditSeqCounter,
            logs: auditLogs
          }));
          return true;
        } catch (err) {
          return false;
        }
      }

      function restoreDefaultAuditLogs() {
        auditLogs = createDefaultAuditLogs();
        auditSeqCounter = 1009;
        saveAuditLogsToStorage();
      }

      function loadAuditLogsFromStorage() {
        try {
          const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
          if (!raw) {
            restoreDefaultAuditLogs();
            return;
          }
          const parsed = JSON.parse(raw);
          if (!parsed || !Array.isArray(parsed.logs)) {
            restoreDefaultAuditLogs();
            return;
          }
          const valid = parsed.logs
            .filter((item) => item && typeof item === 'object' && item.id && item.timestamp && !Number.isNaN(new Date(item.timestamp).getTime()))
            .slice(0, AUDIT_MAX_RECORDS)
            .map((item) => ({
              id: String(item.id),
              timestamp: new Date(item.timestamp).toISOString(),
              actor: {
                name: String(item.actor?.name || 'Unknown User'),
                email: String(item.actor?.email || '—'),
                role: String(item.actor?.role || 'Member'),
                identityMode: String(item.actor?.identityMode || 'Simulated (Phase 5)')
              },
              workspace: {
                id: String(item.workspace?.id || 'ws_unknown'),
                name: String(item.workspace?.name || 'Unknown Workspace')
              },
              actionType: String(item.actionType || 'Update'),
              resource: String(item.resource || 'System'),
              resourceId: String(item.resourceId || '—'),
              summary: String(item.summary || 'Administrative action recorded'),
              before: item.before !== undefined ? item.before : null,
              after: item.after !== undefined ? item.after : null
            }));

          if (parsed.logs.length > 0 && valid.length === 0) {
            restoreDefaultAuditLogs();
            return;
          }
          auditLogs = valid;
          const maxNum = auditLogs.reduce((mx, ev) => {
            const m = String(ev.id).match(/^AUD-(\d+)$/);
            return m ? Math.max(mx, Number(m[1])) : mx;
          }, 1000);
          auditSeqCounter = Math.max(Number(parsed.seq) || 1009, maxNum + 1);
          if (valid.length !== parsed.logs.length) saveAuditLogsToStorage();
        } catch (err) {
          restoreDefaultAuditLogs();
        }
      }

      function nextAuditEventId() {
        const existing = new Set(auditLogs.map((ev) => ev.id));
        let seq = Math.max(Number(auditSeqCounter) || 1001, 1001);
        let id = `AUD-${seq}`;
        while (existing.has(id)) {
          seq += 1;
          id = `AUD-${seq}`;
        }
        auditSeqCounter = seq + 1;
        return id;
      }

      // Central Shared Audit Logging Function
      function recordAuditEvent({
        actionType = 'Update',
        resource = 'System',
        resourceId = '—',
        summary = '',
        before = null,
        after = null,
        workspace = null,
        actor = null
      }) {
        const entry = {
          id: nextAuditEventId(),
          timestamp: new Date().toISOString(),
          actor: actor || getCurrentAuditActor(),
          workspace: workspace || getCurrentAuditWorkspace(),
          actionType,
          resource,
          resourceId: String(resourceId || '—'),
          summary: String(summary || `${actionType} on ${resource}`),
          before,
          after
        };
        auditLogs.unshift(entry);
        if (auditLogs.length > AUDIT_MAX_RECORDS) {
          auditLogs.length = AUDIT_MAX_RECORDS;
        }
        saveAuditLogsToStorage();
        renderAuditTrail();
        return entry;
      }

      function auditActionBadge(actionType) {
        if (['Create', 'Invite', 'Invite Accepted', 'Invite Renewed'].includes(actionType)) {
          return `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-nexus-accent text-[10px] font-bold whitespace-nowrap">${escapeHtml(actionType)}</span>`;
        }
        if (['Delete', 'Revoke', 'Reset', 'Invite Expired'].includes(actionType)) {
          return `<span class="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-nexus-danger text-[10px] font-bold whitespace-nowrap">${escapeHtml(actionType)}</span>`;
        }
        if (['Security Policy', 'Role Change', 'Permission Change', 'Status Change', 'Rotate'].includes(actionType)) {
          return `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-nexus-amber text-[10px] font-bold whitespace-nowrap">${escapeHtml(actionType)}</span>`;
        }
        return `<span class="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/35 text-nexus-blue text-[10px] font-bold whitespace-nowrap">${escapeHtml(actionType)}</span>`;
      }

      function populateAuditDynamicFilters() {
        const actorSel = document.getElementById('auditActorFilter');
        const wsSel = document.getElementById('auditWorkspaceFilter');
        if (actorSel) {
          const cur = actorSel.value;
          const actors = Array.from(new Set(auditLogs.map((e) => e.actor.name))).sort();
          actorSel.innerHTML = '<option value="all">All Users</option>' +
            actors.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
          if (cur === 'all' || actors.includes(cur)) actorSel.value = cur;
        }
        if (wsSel) {
          const cur = wsSel.value;
          const wsNames = Array.from(new Set([
            ...wsList.map((w) => w.name),
            ...auditLogs.map((e) => e.workspace.name)
          ])).sort();
          wsSel.innerHTML = '<option value="all">All Workspaces</option>' +
            wsNames.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
          if (cur === 'all' || wsNames.includes(cur)) wsSel.value = cur;
        }
      }

      function auditFormatDiffValue(val) {
        if (val === undefined || val === null || val === '') return '—';
        if (Array.isArray(val)) return val.length ? val.join(', ') : '[]';
        if (typeof val === 'boolean') return val ? 'Enabled (true)' : 'Disabled (false)';
        if (typeof val === 'object') return JSON.stringify(val);
        return String(val);
      }

      function renderAuditTrail() {
        const tbody = document.getElementById('auditTableBody');
        if (!tbody) return;

        populateAuditDynamicFilters();

        // KPIs
        const nowMs = Date.now();
        const todayCount = auditLogs.filter((e) => (nowMs - new Date(e.timestamp).getTime()) <= 24 * 3600000).length;
        const secResources = new Set(['Security', 'Security Session', 'Permissions', 'Member', 'Invitation', 'API Key', 'Account']);
        const secCount = auditLogs.filter((e) => secResources.has(e.resource)).length;
        const actorsCount = new Set(auditLogs.map((e) => e.actor.email || e.actor.name)).size;

        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        setTxt('auditTotalCount', auditLogs.length);
        setTxt('auditTodayCount', todayCount);
        setTxt('auditSecurityCount', secCount);
        setTxt('auditActorsCount', actorsCount);

        // Filters
        const q = (document.getElementById('auditSearchInput')?.value || '').trim().toLowerCase();
        const actionF = document.getElementById('auditActionFilter')?.value || 'all';
        const resourceF = document.getElementById('auditResourceFilter')?.value || 'all';
        const actorF = document.getElementById('auditActorFilter')?.value || 'all';
        const wsF = document.getElementById('auditWorkspaceFilter')?.value || 'all';
        const dateFromVal = document.getElementById('auditDateFrom')?.value || '';
        const dateToVal = document.getElementById('auditDateTo')?.value || '';

        const parsedFrom = dateFromVal ? new Date(dateFromVal).getTime() : NaN;
        const parsedTo = dateToVal ? new Date(dateToVal).getTime() : NaN;
        const fromMs = Number.isNaN(parsedFrom) ? null : parsedFrom;
        const toMs = Number.isNaN(parsedTo)
          ? null
          : (dateToVal.length === 16 ? parsedTo + 59999 : parsedTo);
        const isInvalidRange = fromMs !== null && toMs !== null && fromMs > toMs;

        filteredAuditLogs = auditLogs.filter((ev) => {
          const evMs = new Date(ev.timestamp).getTime();
          const blob = `${ev.id} ${ev.actor.name} ${ev.actor.email} ${ev.actor.role} ${ev.actionType} ${ev.resource} ${ev.resourceId} ${ev.workspace.name} ${ev.summary} ${JSON.stringify(ev.before)} ${JSON.stringify(ev.after)}`.toLowerCase();
          const matchQ = !q || blob.includes(q);
          const matchAction = actionF === 'all' || ev.actionType === actionF || (actionF === 'Invite' && ev.actionType.startsWith('Invite'));
          const matchRes = resourceF === 'all' || ev.resource === resourceF;
          const matchActor = actorF === 'all' || ev.actor.name === actorF;
          const matchWs = wsF === 'all' || ev.workspace.name === wsF;
          const matchFrom = fromMs === null || evMs >= fromMs;
          const matchTo = toMs === null || evMs <= toMs;
          return matchQ && matchAction && matchRes && matchActor && matchWs && matchFrom && matchTo;
        });

        // Sorting
        filteredAuditLogs.sort((a, b) => {
          let cmp = 0;
          if (auditSortKey === 'timestamp') cmp = new Date(a.timestamp) - new Date(b.timestamp);
          else if (auditSortKey === 'actor') cmp = a.actor.name.localeCompare(b.actor.name);
          else if (auditSortKey === 'workspace') cmp = a.workspace.name.localeCompare(b.workspace.name);
          else cmp = String(a[auditSortKey] || '').localeCompare(String(b[auditSortKey] || ''), undefined, { numeric: true });
          return auditSortDir === 'asc' ? cmp : -cmp;
        });

        // Pagination
        const total = filteredAuditLogs.length;
        const totalPages = Math.max(1, Math.ceil(total / auditPageSize));
        auditCurrentPage = Math.max(1, Math.min(auditCurrentPage, totalPages));
        const start = (auditCurrentPage - 1) * auditPageSize;
        const end = Math.min(start + auditPageSize, total);
        const slice = filteredAuditLogs.slice(start, end);

        const emptyMsg = isInvalidRange
          ? 'Invalid date/time range: "From" is later than "To".'
          : 'No matching audit records found.';

        tbody.innerHTML = slice.length
          ? slice.map((ev) => `
              <tr class="hover:bg-white/[0.03] cursor-pointer transition" data-audit-id="${escapeHtml(ev.id)}" tabindex="0" role="button">
                <td class="px-4 py-3.5 whitespace-nowrap">
                  <div class="font-mono text-[11px] text-nexus-text tabular-nums">${escapeHtml(formatWithGeneralPrefs(ev.timestamp, 'datetime'))}</div>
                  <div class="font-mono text-[10px] text-nexus-accent mt-0.5">${escapeHtml(ev.id)}</div>
                </td>
                <td class="px-4 py-3.5 whitespace-nowrap">
                  <div class="font-semibold text-nexus-text">${escapeHtml(ev.actor.name)}</div>
                  <div class="text-[10px] text-nexus-muted mt-0.5">${escapeHtml(ev.actor.role)} · ${escapeHtml(ev.actor.email)}</div>
                </td>
                <td class="px-4 py-3.5">${auditActionBadge(ev.actionType)}</td>
                <td class="px-4 py-3.5 whitespace-nowrap">
                  <div class="font-medium text-nexus-text">${escapeHtml(ev.resource)}</div>
                  <div class="font-mono text-[10px] text-nexus-muted mt-0.5 truncate max-w-[160px]">${escapeHtml(ev.resourceId)}</div>
                </td>
                <td class="px-4 py-3.5 whitespace-nowrap text-nexus-muted">${escapeHtml(ev.workspace.name)}</td>
                <td class="px-4 py-3.5 text-nexus-text max-w-[300px]">
                  <div class="line-clamp-2 leading-snug">${escapeHtml(ev.summary)}</div>
                </td>
              </tr>`).join('')
          : `<tr><td colspan="6" class="px-4 py-8 text-center text-nexus-muted">${emptyMsg}</td></tr>`;

        setTxt('auditRecordCount', `${total} ${total === 1 ? 'record' : 'records'}`);
        setTxt('auditPaginationInfo', total === 0 ? 'Showing 0–0 of 0 records' : `Showing ${start + 1}–${end} of ${total} records`);
        setTxt('auditCurrentPageInfo', `Page ${auditCurrentPage} of ${totalPages}`);
        const prevBtn = document.getElementById('auditPrevPageBtn');
        const nextBtn = document.getElementById('auditNextPageBtn');
        if (prevBtn) prevBtn.disabled = auditCurrentPage === 1;
        if (nextBtn) nextBtn.disabled = auditCurrentPage === totalPages;

        const resetBtn = document.getElementById('auditResetFiltersBtn');
        if (resetBtn) {
          resetBtn.disabled = !Boolean(q || actionF !== 'all' || resourceF !== 'all' || actorF !== 'all' || wsF !== 'all' || dateFromVal || dateToVal);
        }
      }

      function openAuditDetailModal(auditId) {
        const ev = auditLogs.find((item) => item.id === auditId);
        if (!ev) return;

        document.getElementById('auditModalId').textContent = ev.id;
        document.getElementById('auditModalActionBadge').innerHTML = auditActionBadge(ev.actionType);
        document.getElementById('auditModalResourceBadge').innerHTML = `<span class="px-2 py-0.5 rounded-full bg-nexus-raised border border-nexus-border text-[10px] font-semibold text-nexus-text">${escapeHtml(ev.resource)}</span>`;
        document.getElementById('auditModalTitle').textContent = `${ev.actionType} · ${ev.resource}`;
        document.getElementById('auditModalActor').textContent = `${ev.actor.name} (${ev.actor.role})`;
        document.getElementById('auditModalActorEmail').textContent = `${ev.actor.email} · ${ev.actor.identityMode || 'Simulated (Phase 5)'}`;
        document.getElementById('auditModalWorkspace').textContent = ev.workspace.name;
        document.getElementById('auditModalWorkspaceId').textContent = ev.workspace.id;
        document.getElementById('auditModalTarget').textContent = `${ev.resource} · ${ev.resourceId}`;
        document.getElementById('auditModalTimestamp').textContent = formatWithGeneralPrefs(ev.timestamp, 'datetime');
        document.getElementById('auditModalIso').textContent = ev.timestamp;
        document.getElementById('auditModalSummary').textContent = ev.summary;

        // Build field-by-field Before -> After diff rows
        const beforeObj = (ev.before && typeof ev.before === 'object' && !Array.isArray(ev.before)) ? ev.before : {};
        const afterObj = (ev.after && typeof ev.after === 'object' && !Array.isArray(ev.after)) ? ev.after : {};
        const keys = Array.from(new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)]));

        const diffBody = document.getElementById('auditModalDiffBody');
        document.getElementById('auditModalDiffCount').textContent = `${keys.length} ${keys.length === 1 ? 'field' : 'fields'}`;
        diffBody.innerHTML = keys.length
          ? keys.map((k) => {
              const bVal = Object.prototype.hasOwnProperty.call(beforeObj, k) ? auditFormatDiffValue(beforeObj[k]) : '—';
              const aVal = Object.prototype.hasOwnProperty.call(afterObj, k) ? auditFormatDiffValue(afterObj[k]) : '—';
              return `
                <tr>
                  <td class="px-3.5 py-2.5 font-mono text-[11px] font-semibold text-nexus-text whitespace-nowrap">${escapeHtml(k)}</td>
                  <td class="px-3.5 py-2.5 font-mono text-[11px] text-nexus-danger break-all">${escapeHtml(bVal)}</td>
                  <td class="px-3.5 py-2.5 font-mono text-[11px] text-nexus-accent break-all">${escapeHtml(aVal)}</td>
                </tr>`;
            }).join('')
          : '<tr><td colspan="3" class="px-3.5 py-4 text-center text-nexus-muted">No field-level diff recorded for this event.</td></tr>';

        document.getElementById('auditModalBeforeJson').textContent = ev.before === null ? 'null (New Record)' : JSON.stringify(ev.before, null, 2);
        document.getElementById('auditModalAfterJson').textContent = ev.after === null ? 'null (Removed)' : JSON.stringify(ev.after, null, 2);

        openModal('auditDetailModal');
      }

      // --- AUTOMATIC CENTRAL CHANGE TRACKER (SNAPSHOT & DIFF ENGINE) ---
      function takeAuditSnapshot() {
        const ws = getCurrentAuditWorkspace();
        const rbacMatrix = JSON.parse(JSON.stringify(getWorkspaceRbacState().matrix));
        return {
          activeWorkspaceId,
          workspace: ws,
          wsList: wsList.map((w) => ({ id: w.id, name: w.name, description: w.description, region: w.region, status: w.status })),
          team: teamMembers.map((m) => ({
            email: m.email,
            name: m.name,
            role: m.role,
            status: m.status,
            inviteToken: m.inviteToken || '',
            expiresAt: m.expiresAt || ''
          })),
          matrix: rbacMatrix,
          general: { ...cfgState.general },
          account: {
            status: cfgState.account.status,
            recoveryEmail: cfgState.account.recoveryEmail,
            orgType: cfgState.account.orgType,
            loginAlerts: cfgState.account.loginAlerts,
            maintNotices: cfgState.account.maintNotices
          },
          profile: { ...cfgState.profile },
          appearance: { ...cfgState.appearance },
          security: {
            twoFactor: cfgState.security.twoFactor,
            enforceSso: cfgState.security.enforceSso,
            sessionTimeout: cfgState.security.sessionTimeout,
            ipAllowlist: cfgState.security.ipAllowlist
          },
          sessions: cfgState.security.sessions.map((s) => ({ id: s.id, device: s.device, location: s.location, current: Boolean(s.current) })),
          apiKeys: cfgState.apiKeys.map((k) => ({ id: k.id, name: k.name, env: k.env, maskedKey: maskAuditSecret(k.maskedKey), keySig: auditSecretSig(k.maskedKey), scopes: (k.scopes || []).join(', '), status: k.status })),
          legacyNotifs: {
            incidentAlerts: Boolean(document.getElementById('toggleIncidentAlerts')?.checked),
            weeklyDigest: Boolean(document.getElementById('toggleWeeklyDigest')?.checked),
            modelWarnings: Boolean(document.getElementById('toggleModelWarnings')?.checked)
          },
          legacyApiKeyMasked: maskAuditSecret(settingsApiKeyInput ? settingsApiKeyInput.value : ''),
          legacyApiKeySig: auditSecretSig(settingsApiKeyInput ? settingsApiKeyInput.value : ''),
          incidents: infraIncidents.map((i) => ({ id: i.id, title: i.title, severity: i.severity, status: i.status, serviceId: i.serviceId, timelineLen: (i.timeline || []).length })),
          infra: infraServices.map((s) => ({ id: s.id, name: s.name, status: s.status })),
          aiModels: aiModels.map((m) => ({ id: m.id, name: m.name, status: m.status, deployment: m.deployment, strategy: m.strategy })),
          providers: { ...providerStatus }
        };
      }

      function computeObjectDiff(prevObj, nextObj) {
        const before = {};
        const after = {};
        const keys = Array.from(new Set([...Object.keys(prevObj || {}), ...Object.keys(nextObj || {})]));
        keys.forEach((k) => {
          if (JSON.stringify(prevObj[k]) !== JSON.stringify(nextObj[k])) {
            before[k] = prevObj[k];
            after[k] = nextObj[k];
          }
        });
        return Object.keys(after).length ? { before, after } : null;
      }

      let lastAuditBaseline = null;
      let pendingAuditTrigger = '';
      let pendingAuditScheduled = false;

      function processAuditDiff() {
        const trigger = pendingAuditTrigger;
        pendingAuditTrigger = '';
        pendingAuditScheduled = false;

        const prev = lastAuditBaseline;
        const next = takeAuditSnapshot();
        if (!prev) {
          lastAuditBaseline = next;
          return;
        }
        const preserveLegacy = trigger !== 'saveSettingsBtn'
          && trigger !== 'wsResetDataBtn'
          && prev.activeWorkspaceId === next.activeWorkspaceId;
        if (preserveLegacy) {
          next.legacyNotifs = { ...prev.legacyNotifs };
        }
        lastAuditBaseline = next;
        // 0. Explicit Reset Buttons
        if (trigger === 'wsResetDataBtn' && JSON.stringify(prev.wsList) !== JSON.stringify(next.wsList)) {
          recordAuditEvent({
            actionType: 'Reset',
            resource: 'Workspace',
            resourceId: 'all_workspaces',
            summary: 'Reset all workspaces and workspace contexts to default state',
            before: { workspaceCount: prev.wsList.length, activeWorkspace: prev.workspace.name },
            after: { workspaceCount: next.wsList.length, activeWorkspace: next.workspace.name }
          });
          return;
        }
        if (trigger === 'incResetDataBtn' && JSON.stringify(prev.incidents) !== JSON.stringify(next.incidents)) {
          recordAuditEvent({
            actionType: 'Reset',
            resource: 'Incident',
            resourceId: 'all_incidents',
            summary: 'Reset simulated incident records to default dataset',
            before: { incidentCount: prev.incidents.length },
            after: { incidentCount: next.incidents.length }
          });
          return;
        }
        if (trigger === 'rbacResetMatrixBtn' && JSON.stringify(prev.matrix) !== JSON.stringify(next.matrix)) {
          recordAuditEvent({
            actionType: 'Reset',
            resource: 'Permissions',
            resourceId: 'rbac_matrix',
            summary: 'Restored Role Permission Matrix to default role policies',
            before: { status: 'Custom Matrix' },
            after: { status: 'Default 5-Role Matrix' }
          });
          return;
        }

        // 1. Workspaces (Create / Edit / Status Change / Switch)
        const prevWsMap = Object.fromEntries(prev.wsList.map((w) => [w.id, w]));
        next.wsList.forEach((w) => {
          const oldW = prevWsMap[w.id];
          if (!oldW) {
            recordAuditEvent({
              actionType: 'Create',
              resource: 'Workspace',
              resourceId: w.id,
              summary: `Created workspace "${w.name}" (${w.region}, ${w.status})`,
              before: null,
              after: { name: w.name, region: w.region, status: w.status, description: w.description },
              workspace: { id: w.id, name: w.name }
            });
          } else {
            const diff = computeObjectDiff(oldW, w);
            if (diff) {
              const isOnlyStatus = Object.keys(diff.after).length === 1 && Object.prototype.hasOwnProperty.call(diff.after, 'status');
              recordAuditEvent({
                actionType: isOnlyStatus ? 'Status Change' : 'Update',
                resource: 'Workspace',
                resourceId: w.id,
                summary: isOnlyStatus
                  ? `Workspace "${w.name}" status changed from ${diff.before.status} to ${diff.after.status}`
                  : `Updated workspace "${w.name}" (${Object.keys(diff.after).join(', ')})`,
                before: diff.before,
                after: diff.after,
                workspace: { id: w.id, name: w.name }
              });
            }
          }
        });

        const nextWsMap = Object.fromEntries(next.wsList.map((w) => [w.id, w]));
        prev.wsList.forEach((oldW) => {
          if (!nextWsMap[oldW.id]) {
            recordAuditEvent({
              actionType: 'Delete',
              resource: 'Workspace',
              resourceId: oldW.id,
              summary: `Deleted workspace "${oldW.name}" (${oldW.region})`,
              before: { name: oldW.name, region: oldW.region, status: oldW.status, description: oldW.description },
              after: null,
              workspace: { id: oldW.id, name: oldW.name }
            });
          }
        });

        if (prev.activeWorkspaceId !== next.activeWorkspaceId) {
          recordAuditEvent({
            actionType: 'Switch',
            resource: 'Workspace',
            resourceId: next.workspace.id,
            summary: `Switched active workspace from "${prev.workspace.name}" to "${next.workspace.name}"`,
            before: { activeWorkspace: prev.workspace.name, workspaceId: prev.workspace.id },
            after: { activeWorkspace: next.workspace.name, workspaceId: next.workspace.id },
            workspace: next.workspace
          });
          return; // Skip swapped-context diffs on workspace switch
        }

        // 2. Members & Invitations
        const prevTeamMap = Object.fromEntries(prev.team.map((m) => [m.email, m]));
        const nextTeamMap = Object.fromEntries(next.team.map((m) => [m.email, m]));

        next.team.forEach((m) => {
          const oldM = prevTeamMap[m.email];
          if (!oldM) {
            recordAuditEvent({
              actionType: 'Invite',
              resource: 'Invitation',
              resourceId: m.email,
              summary: `Invited ${m.name} (${m.email}) with role ${m.role}`,
              before: null,
              after: { name: m.name, email: m.email, role: m.role, status: m.status }
            });
            return;
          }
          if (oldM.role !== m.role) {
            recordAuditEvent({
              actionType: 'Role Change',
              resource: 'Member',
              resourceId: m.email,
              summary: `Changed ${m.name}'s role from ${oldM.role} to ${m.role}`,
              before: { role: oldM.role },
              after: { role: m.role }
            });
          }
          if (oldM.status !== m.status) {
            let actType = 'Status Change';
            let resType = 'Member';
            let sum = `Changed ${m.name}'s status from ${oldM.status} to ${m.status}`;
            if (oldM.status === 'Pending' && m.status === 'Active') {
              actType = 'Invite Accepted';
              resType = 'Invitation';
              sum = `${m.name} (${m.email}) accepted ${m.role} invitation`;
            } else if (oldM.status === 'Pending' && m.status === 'Expired') {
              actType = 'Invite Expired';
              resType = 'Invitation';
              sum = `Invitation expired for ${m.name} (${m.email})`;
            } else if (oldM.status === 'Expired' && m.status === 'Pending') {
              actType = 'Invite Renewed';
              resType = 'Invitation';
              sum = `Renewed & resent invitation for ${m.name} (${m.email})`;
            }
            recordAuditEvent({
              actionType: actType,
              resource: resType,
              resourceId: m.email,
              summary: sum,
              before: { status: oldM.status },
              after: { status: m.status }
            });
          } else if (oldM.status === 'Pending' && oldM.inviteToken !== m.inviteToken) {
            recordAuditEvent({
              actionType: 'Invite',
              resource: 'Invitation',
              resourceId: m.email,
              summary: `Resent invitation link to ${m.name} (${m.email})`,
              before: { inviteToken: oldM.inviteToken },
              after: { inviteToken: m.inviteToken }
            });
          }
        });

        prev.team.forEach((oldM) => {
          if (!nextTeamMap[oldM.email]) {
            const wasInvite = oldM.status === 'Pending' || oldM.status === 'Expired';
            recordAuditEvent({
              actionType: wasInvite ? 'Revoke' : 'Delete',
              resource: wasInvite ? 'Invitation' : 'Member',
              resourceId: oldM.email,
              summary: wasInvite
                ? `Revoked ${oldM.status.toLowerCase()} invitation for ${oldM.name} (${oldM.email})`
                : `Removed member ${oldM.name} (${oldM.email}) from workspace`,
              before: { name: oldM.name, email: oldM.email, role: oldM.role, status: oldM.status },
              after: null
            });
          }
        });

        // 3. RBAC Permission Matrix
        RBAC_ROLES.forEach((role) => {
          RBAC_MODULES.forEach((mod) => {
            const oldL = prev.matrix?.[role]?.[mod.id];
            const newL = next.matrix?.[role]?.[mod.id];
            if (oldL && newL && oldL !== newL) {
              recordAuditEvent({
                actionType: 'Permission Change',
                resource: 'Permissions',
                resourceId: `${role}:${mod.id}`,
                summary: `Updated ${role} access on ${mod.name}: ${oldL} → ${newL}`,
                before: { [`${role} · ${mod.name}`]: oldL },
                after: { [`${role} · ${mod.name}`]: newL }
              });
            }
          });
        });

        // 4. General Settings
        const genDiff = computeObjectDiff(prev.general, next.general);
        if (genDiff) {
          recordAuditEvent({
            actionType: 'Update',
            resource: 'General Settings',
            resourceId: 'general_prefs',
            summary: `Updated General settings (${Object.keys(genDiff.after).join(', ')})`,
            before: genDiff.before,
            after: genDiff.after
          });
        }

        // 5. Account Settings & Pause/Reactivate
        const accDiff = computeObjectDiff(prev.account, next.account);
        if (accDiff) {
          const isStatusOnly = Object.keys(accDiff.after).length === 1 && Object.prototype.hasOwnProperty.call(accDiff.after, 'status');
          recordAuditEvent({
            actionType: isStatusOnly ? 'Status Change' : 'Update',
            resource: 'Account',
            resourceId: 'acc_nxc_8841f',
            summary: isStatusOnly
              ? `Account status changed from ${accDiff.before.status} to ${accDiff.after.status}`
              : `Updated Account preferences (${Object.keys(accDiff.after).join(', ')})`,
            before: accDiff.before,
            after: accDiff.after
          });
        }

        // 6. User Profile
        const profDiff = computeObjectDiff(prev.profile, next.profile);
        if (profDiff) {
          recordAuditEvent({
            actionType: 'Update',
            resource: 'User Profile',
            resourceId: next.profile.email || 'user_profile',
            summary: `Updated User Profile (${Object.keys(profDiff.after).join(', ')})`,
            before: profDiff.before,
            after: profDiff.after
          });
        }

        // 7. Appearance Settings
        const appDiff = computeObjectDiff(prev.appearance, next.appearance);
        if (appDiff) {
          recordAuditEvent({
            actionType: trigger === 'cfgResetAppearanceBtn' ? 'Reset' : 'Update',
            resource: 'Appearance',
            resourceId: 'ui_appearance',
            summary: trigger === 'cfgResetAppearanceBtn'
              ? 'Reset Appearance preferences to defaults'
              : `Updated UI Appearance (${Object.keys(appDiff.after).join(', ')})`,
            before: appDiff.before,
            after: appDiff.after
          });
        }

        // 8. Workspace Notification Toggles & Legacy API Key
        if (trigger === 'saveSettingsBtn' || trigger === 'regenApiKeyBtn') {
          const notifDiff = computeObjectDiff(prev.legacyNotifs, next.legacyNotifs);
          if (notifDiff) {
            recordAuditEvent({
              actionType: 'Update',
              resource: 'Notification Settings',
              resourceId: 'ws_notifications',
              summary: `Updated workspace alert preferences (${Object.keys(notifDiff.after).join(', ')})`,
              before: notifDiff.before,
              after: notifDiff.after
            });
          }
          if (prev.legacyApiKeySig !== next.legacyApiKeySig) {
            recordAuditEvent({
              actionType: 'Rotate',
              resource: 'API Key',
              resourceId: 'ws_primary_key',
              summary: 'Regenerated workspace primary API key',
              before: { keyPreview: prev.legacyApiKeyMasked },
              after: { keyPreview: next.legacyApiKeyMasked }
            });
          }
        }

        // 9. Security Policy & Active Sessions
        const secDiff = computeObjectDiff(prev.security, next.security);
        if (secDiff) {
          recordAuditEvent({
            actionType: 'Security Policy',
            resource: 'Security',
            resourceId: 'sec_policy',
            summary: `Updated Security policy (${Object.keys(secDiff.after).join(', ')})`,
            before: secDiff.before,
            after: secDiff.after
          });
        }
        const nextSesIds = new Set(next.sessions.map((s) => s.id));
        const revokedSessions = prev.sessions.filter((s) => !nextSesIds.has(s.id));
        if (revokedSessions.length) {
          recordAuditEvent({
            actionType: 'Revoke',
            resource: 'Security Session',
            resourceId: revokedSessions.map((s) => s.id).join(', '),
            summary: revokedSessions.length === 1
              ? `Revoked session "${revokedSessions[0].device}" (${revokedSessions[0].location})`
              : `Revoked ${revokedSessions.length} active device sessions`,
            before: { revokedSessions: revokedSessions.map((s) => `${s.device} (${s.location})`), totalSessions: prev.sessions.length },
            after: { totalSessions: next.sessions.length }
          });
        }

        // 10. API Key Registry
        const prevKeyMap = Object.fromEntries(prev.apiKeys.map((k) => [k.id, k]));
        const nextKeyMap = Object.fromEntries(next.apiKeys.map((k) => [k.id, k]));

        next.apiKeys.forEach((k) => {
          const oldK = prevKeyMap[k.id];
          if (!oldK) {
            recordAuditEvent({
              actionType: 'Create',
              resource: 'API Key',
              resourceId: k.id,
              summary: `Created ${k.env} API key "${k.name}"`,
              before: null,
              after: { id: k.id, name: k.name, env: k.env, scopes: k.scopes, status: k.status }
            });
          } else if (oldK.status !== k.status) {
            recordAuditEvent({
              actionType: 'Revoke',
              resource: 'API Key',
              resourceId: k.id,
              summary: `Revoked API key "${k.name}" (${k.env})`,
              before: { status: oldK.status },
              after: { status: k.status }
            });
          } else if (oldK.keySig !== k.keySig) {
            recordAuditEvent({
              actionType: 'Rotate',
              resource: 'API Key',
              resourceId: k.id,
              summary: `Rotated secret for API key "${k.name}"`,
              before: { maskedKey: oldK.maskedKey },
              after: { maskedKey: k.maskedKey }
            });
          }
        });

        prev.apiKeys.forEach((oldK) => {
          if (!nextKeyMap[oldK.id]) {
            recordAuditEvent({
              actionType: 'Delete',
              resource: 'API Key',
              resourceId: oldK.id,
              summary: `Deleted revoked API key "${oldK.name}"`,
              before: { id: oldK.id, name: oldK.name, env: oldK.env, status: oldK.status },
              after: null
            });
          }
        });

        // 11. Operational Governance (Incidents, Manual Infra Lifecycle, AI Models & Providers)
        const prevIncMap = Object.fromEntries(prev.incidents.map((i) => [i.id, i]));
        next.incidents.forEach((inc) => {
          const oldI = prevIncMap[inc.id];
          if (!oldI) {
            recordAuditEvent({
              actionType: 'Create',
              resource: 'Incident',
              resourceId: inc.id,
              summary: `Created ${inc.severity} incident "${inc.title}"`,
              before: null,
              after: { id: inc.id, title: inc.title, severity: inc.severity, status: inc.status, serviceId: inc.serviceId }
            });
          } else {
            const diff = computeObjectDiff(
              { title: oldI.title, severity: oldI.severity, status: oldI.status, serviceId: oldI.serviceId },
              { title: inc.title, severity: inc.severity, status: inc.status, serviceId: inc.serviceId }
            );
            if (diff) {
              const isStatusOnly = Object.keys(diff.after).length === 1 && Object.prototype.hasOwnProperty.call(diff.after, 'status');
              recordAuditEvent({
                actionType: isStatusOnly ? 'Status Change' : 'Update',
                resource: 'Incident',
                resourceId: inc.id,
                summary: isStatusOnly
                  ? `Incident ${inc.id} status changed: ${diff.before.status} → ${diff.after.status}`
                  : `Updated incident ${inc.id} (${Object.keys(diff.after).join(', ')})`,
                before: diff.before,
                after: diff.after
              });
            } else if (inc.timelineLen > oldI.timelineLen) {
              recordAuditEvent({
                actionType: 'Update',
                resource: 'Incident',
                resourceId: inc.id,
                summary: `Posted investigation timeline update on ${inc.id}`,
                before: { timelineEvents: oldI.timelineLen },
                after: { timelineEvents: inc.timelineLen }
              });
            }
          }
        });

        if (trigger === 'infraLifecycleControls') {
          const prevInfraMap = Object.fromEntries(prev.infra.map((s) => [s.id, s]));
          next.infra.forEach((s) => {
            const oldS = prevInfraMap[s.id];
            if (oldS && oldS.status !== s.status) {
              recordAuditEvent({
                actionType: 'Status Change',
                resource: 'Infrastructure',
                resourceId: s.id,
                summary: `Manual status change on ${s.name}: ${oldS.status} → ${s.status}`,
                before: { status: oldS.status },
                after: { status: s.status }
              });
            }
          });
        }

        const prevAiMap = Object.fromEntries(prev.aiModels.map((m) => [m.id, m]));
        const nextAiMap = Object.fromEntries(next.aiModels.map((m) => [m.id, m]));
        next.aiModels.forEach((m) => {
          const oldM = prevAiMap[m.id];
          if (!oldM) {
            recordAuditEvent({
              actionType: 'Create',
              resource: 'AI Model',
              resourceId: m.id,
              summary: `Registered AI model "${m.name}" (${m.deployment}, ${m.status})`,
              before: null,
              after: { id: m.id, name: m.name, status: m.status, deployment: m.deployment, strategy: m.strategy }
            });
            return;
          }
          const diff = computeObjectDiff(
            { status: oldM.status, deployment: oldM.deployment, strategy: oldM.strategy },
            { status: m.status, deployment: m.deployment, strategy: m.strategy }
          );
          if (diff) {
            const isStatusOnly = Object.keys(diff.after).length === 1 && Object.prototype.hasOwnProperty.call(diff.after, 'status');
            recordAuditEvent({
              actionType: isStatusOnly ? 'Status Change' : 'Update',
              resource: 'AI Model',
              resourceId: m.id,
              summary: isStatusOnly
                ? `${m.name} set to ${diff.after.status}`
                : `Updated ${m.name} config (${Object.keys(diff.after).join(', ')})`,
              before: diff.before,
              after: diff.after
            });
          }
        });
        prev.aiModels.forEach((oldM) => {
          if (!nextAiMap[oldM.id]) {
            recordAuditEvent({
              actionType: 'Delete',
              resource: 'AI Model',
              resourceId: oldM.id,
              summary: `Removed AI model "${oldM.name}" (${oldM.id})`,
              before: { id: oldM.id, name: oldM.name, status: oldM.status, deployment: oldM.deployment, strategy: oldM.strategy },
              after: null
            });
          }
        });

        Object.keys(next.providers).forEach((prov) => {
          if (prev.providers[prov] !== next.providers[prov]) {
            recordAuditEvent({
              actionType: 'Status Change',
              resource: 'AI Provider',
              resourceId: prov,
              summary: `AI Provider "${prov}" status changed: ${prev.providers[prov]} → ${next.providers[prov]}`,
              before: { status: prev.providers[prov] },
              after: { status: next.providers[prov] }
            });
          }
        });
      }

      function scheduleAuditCapture(e) {
        if (pendingAuditScheduled) return;
        const target = e.target;
        if (!target || typeof target.closest !== 'function') return;
        if (target.closest('#page-audit, #auditDetailModal')) return;

        const btn = target.closest('button, form, [id]');
        pendingAuditTrigger = target.closest('#infraLifecycleControls')
          ? 'infraLifecycleControls'
          : (btn?.id || '');
        pendingAuditScheduled = true;
        setTimeout(processAuditDiff, 0);
      }

      document.addEventListener('click', scheduleAuditCapture, true);
      document.addEventListener('submit', scheduleAuditCapture, true);
      document.addEventListener('change', scheduleAuditCapture, true);

      // --- AUDIT TRAIL INTERACTIVE CONTROLS ---
      ['auditSearchInput', 'auditActionFilter', 'auditResourceFilter', 'auditActorFilter', 'auditWorkspaceFilter'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const onChange = () => { auditCurrentPage = 1; renderAuditTrail(); };
        el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', onChange);
      });

      ['auditDateFrom', 'auditDateTo'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const onDate = () => { auditCurrentPage = 1; renderAuditTrail(); };
        el.addEventListener('change', onDate);
        el.addEventListener('input', onDate);
      });

      document.getElementById('auditResetFiltersBtn')?.addEventListener('click', () => {
        document.getElementById('auditSearchInput').value = '';
        document.getElementById('auditActionFilter').value = 'all';
        document.getElementById('auditResourceFilter').value = 'all';
        document.getElementById('auditActorFilter').value = 'all';
        document.getElementById('auditWorkspaceFilter').value = 'all';
        document.getElementById('auditDateFrom').value = '';
        document.getElementById('auditDateTo').value = '';
        auditCurrentPage = 1;
        renderAuditTrail();
        showToast('Audit filters reset');
      });

      document.getElementById('auditPageSizeSelect')?.addEventListener('change', (e) => {
        auditPageSize = Number(e.target.value) || 10;
        auditCurrentPage = 1;
        renderAuditTrail();
      });
      document.getElementById('auditPrevPageBtn')?.addEventListener('click', () => {
        if (auditCurrentPage > 1) { auditCurrentPage--; renderAuditTrail(); }
      });
      document.getElementById('auditNextPageBtn')?.addEventListener('click', () => {
        const totalPages = Math.max(1, Math.ceil(filteredAuditLogs.length / auditPageSize));
        if (auditCurrentPage < totalPages) { auditCurrentPage++; renderAuditTrail(); }
      });

      // Column Sorting
      document.querySelectorAll('th.audit-sortable').forEach((th) => {
        const triggerSort = () => {
          const k = th.dataset.auditSort;
          if (auditSortKey === k) auditSortDir = auditSortDir === 'asc' ? 'desc' : 'asc';
          else { auditSortKey = k; auditSortDir = k === 'timestamp' ? 'desc' : 'asc'; }
          document.querySelectorAll('th.audit-sortable').forEach((el) => {
            el.setAttribute('aria-sort', 'none');
            const ind = el.querySelector('.audit-sort-indicator');
            if (ind) ind.textContent = '↕';
          });
          th.setAttribute('aria-sort', auditSortDir === 'asc' ? 'ascending' : 'descending');
          const activeInd = th.querySelector('.audit-sort-indicator');
          if (activeInd) activeInd.textContent = auditSortDir === 'asc' ? '↑' : '↓';
          auditCurrentPage = 1;
          renderAuditTrail();
        };
        th.addEventListener('click', triggerSort);
        th.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerSort();
          }
        });
      });

      // Row click + Keyboard open Audit Detail Modal
      const auditTbodyEl = document.getElementById('auditTableBody');
      auditTbodyEl?.addEventListener('click', (e) => {
        const row = e.target.closest('tr[data-audit-id]');
        if (row) openAuditDetailModal(row.dataset.auditId);
      });
      auditTbodyEl?.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const row = e.target.closest('tr[data-audit-id]');
        if (!row) return;
        e.preventDefault();
        openAuditDetailModal(row.dataset.auditId);
      });

      // Audit Detail Modal Accessibility (Scrollable Focus Trap + Reliable Focus Restore)
      let lastAuditOpenedId = null;
      const auditModalEl = document.getElementById('auditDetailModal');
      if (auditModalEl) {
        const dialogBox = auditModalEl.querySelector(':scope > div');
        if (dialogBox && !dialogBox.hasAttribute('tabindex')) {
          dialogBox.setAttribute('tabindex', '0');
        }
        auditModalEl.addEventListener('click', (e) => {
          if (e.target === auditModalEl) closeModal('auditDetailModal');
        });
      }
      const _auditOrigOpenDetail = openAuditDetailModal;
      openAuditDetailModal = function (auditId) {
        lastAuditOpenedId = auditId;
        _auditOrigOpenDetail.apply(this, arguments);
      };
      const _auditOrigCloseModal = closeModal;
      closeModal = function (id) {
        const restoreId = id === 'auditDetailModal' ? lastAuditOpenedId : null;
        _auditOrigCloseModal.apply(this, arguments);
        if (restoreId && (!document.activeElement || document.activeElement === document.body)) {
          const row = Array.from(document.querySelectorAll('#auditTableBody tr[data-audit-id]'))
            .find((r) => r.dataset.auditId === restoreId);
          (row || document.getElementById('auditSearchInput'))?.focus();
        }
      };
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && auditModalEl && !auditModalEl.classList.contains('hidden')) {
          closeModal('auditDetailModal');
        }
      });

      // Export CSV & JSON
      document.getElementById('exportAuditCSV')?.addEventListener('click', () => {
        if (!filteredAuditLogs.length) {
          showToast('No matching audit records to export', 'error');
          return;
        }
        const headers = ['Event ID', 'Timestamp', 'Actor', 'Role', 'Email', 'Action Type', 'Resource', 'Resource ID', 'Workspace', 'Summary', 'Before', 'After'];
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = filteredAuditLogs.map((ev) => [
          ev.id,
          ev.timestamp,
          ev.actor.name,
          ev.actor.role,
          ev.actor.email,
          ev.actionType,
          ev.resource,
          ev.resourceId,
          ev.workspace.name,
          ev.summary,
          ev.before === null ? '' : JSON.stringify(ev.before),
          ev.after === null ? '' : JSON.stringify(ev.after)
        ].map(esc).join(','));
        const csv = [headers.map(esc).join(','), ...rows].join('\r\n');
        downloadApiFile(csv, 'text/csv;charset=utf-8;', `nexus-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`);
        showToast(`Exported ${filteredAuditLogs.length} audit records as CSV`);
      });

      document.getElementById('exportAuditJSON')?.addEventListener('click', () => {
        if (!filteredAuditLogs.length) {
          showToast('No matching audit records to export', 'error');
          return;
        }
        downloadApiFile(
          JSON.stringify(filteredAuditLogs, null, 2),
          'application/json;charset=utf-8;',
          `nexus-audit-trail-${new Date().toISOString().slice(0, 10)}.json`
        );
        showToast(`Exported ${filteredAuditLogs.length} audit records as JSON`);
      });

      // 2-Step Safe Reset Audit Data (blocked when Account is Paused)
      const auditResetBtnEl = document.getElementById('auditResetDataBtn');
      function disarmAuditReset() {
        auditResetArmed = false;
        clearTimeout(auditResetTimer);
        if (auditResetBtnEl) {
          auditResetBtnEl.textContent = '↺ Reset Audit Data';
          auditResetBtnEl.className = 'px-2 py-0.5 rounded-full bg-nexus-raised hover:bg-[#1d293a] border border-nexus-border hover:border-nexus-accent/50 text-[10px] font-semibold text-nexus-muted hover:text-nexus-accent transition';
        }
      }
      auditResetBtnEl?.addEventListener('click', () => {
        if (cfgState.account.status === 'Paused') {
          showToast('Account is paused — reactivate your account to reset audit data', 'error');
          return;
        }
        if (!auditResetArmed) {
          auditResetArmed = true;
          auditResetBtnEl.textContent = '⚠ Confirm Reset?';
          auditResetBtnEl.className = 'px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-[10px] font-bold text-nexus-danger transition';
          showToast('Tap "Confirm Reset?" within 4s to reset audit trail');
          clearTimeout(auditResetTimer);
          auditResetTimer = setTimeout(disarmAuditReset, 4000);
          return;
        }
        disarmAuditReset();
        restoreDefaultAuditLogs();
        auditCurrentPage = 1;
        renderAuditTrail();
        showToast('Audit trail restored to default records');
      });

      // Keep Audit timestamps synced when General Settings Date/Timezone changes
      const _auditOrigRefreshDates = refreshAllDateFormattedViews;
      refreshAllDateFormattedViews = function () {
        _auditOrigRefreshDates.apply(this, arguments);
        renderAuditTrail();
      };

      // Initialize Audit Trail Module
      loadAuditLogsFromStorage();
      renderAuditTrail();
      lastAuditBaseline = takeAuditSnapshot();

      // -------------------------------------------------------------------
      // 16. MODULAR EXTENSION BRIDGE (window.NexusCore)
      // -------------------------------------------------------------------
      const extListeners = {};
      let isSyncingExtPrefs = false;

      function emitExtEvent(name, detail) {
        (extListeners[name] || []).forEach((fn) => {
          try { fn(detail); } catch (err) {}
        });
      }

      function computeAiHealthAvg() {
        const active = aiModels.filter((m) => m.status === 'Active');
        return active.length
          ? Number((active.reduce((sum, m) => sum + getModelHealthScore(m), 0) / active.length).toFixed(1))
          : 0;
      }
      let lastAiHealthScore = computeAiHealthAvg();

      function emitPrefsChanged() {
        if (isSyncingExtPrefs || isSwitchingWorkspace || !window.NexusCore) return;
        emitExtEvent('settingsPrefsChanged', window.NexusCore.getNotifPrefs());
      }

      const _bridgeOrigRefreshDates = refreshAllDateFormattedViews;
      refreshAllDateFormattedViews = function () {
        _bridgeOrigRefreshDates.apply(this, arguments);
        emitExtEvent('datesChanged');
      };

      const _bridgeOrigApplyWsCtx = applyWorkspaceContext;
      applyWorkspaceContext = function (ws) {
        _bridgeOrigApplyWsCtx.apply(this, arguments);
        lastAiHealthScore = computeAiHealthAvg();
        emitExtEvent('workspaceChanged', ws);
        emitPrefsChanged();
      };

      const _bridgeOrigRecordAudit = recordAuditEvent;
      recordAuditEvent = function (payload) {
        const entry = _bridgeOrigRecordAudit.apply(this, arguments);
        emitExtEvent('auditRecorded', entry);
        return entry;
      };

      const _bridgeOrigInfraTransition = recordInfraTransition;
      recordInfraTransition = function (s, prevStatus, reason, now) {
        _bridgeOrigInfraTransition.apply(this, arguments);
        if (!isSwitchingWorkspace && s && prevStatus !== s.status) {
          emitExtEvent('infraStatusChanged', {
            id: s.id,
            name: s.name,
            region: s.region,
            from: prevStatus,
            to: s.status,
            reason: reason || '',
            latencyMs: s.latencyMs,
            errorRatePct: s.errorRatePct
          });
        }
      };

      const _bridgeOrigUpdateAi = updateAIOverview;
      updateAIOverview = function () {
        _bridgeOrigUpdateAi.apply(this, arguments);
        const nextHealth = computeAiHealthAvg();
        if (!isSwitchingWorkspace && nextHealth < 90 && lastAiHealthScore >= 90) {
          emitExtEvent('aiHealthChanged', {
            prevHealth: lastAiHealthScore,
            nextHealth,
            activeCount: aiModels.filter((m) => m.status === 'Active').length
          });
        }
        lastAiHealthScore = nextHealth;
      };

      const _bridgeOrigSaveWsSettings = saveWorkspaceSettings;
      saveWorkspaceSettings = function () {
        const res = _bridgeOrigSaveWsSettings.apply(this, arguments);
        emitPrefsChanged();
        return res;
      };

      const _bridgeOrigSaveExtSettings = saveExtendedSettings;
      saveExtendedSettings = function () {
        const res = _bridgeOrigSaveExtSettings.apply(this, arguments);
        emitPrefsChanged();
        return res;
      };

      window.NexusCore = {
        on(eventName, fn) {
          if (!extListeners[eventName]) extListeners[eventName] = [];
          extListeners[eventName].push(fn);
        },
        showToast,
        openModal,
        closeModal,
        escapeHtml,
        goToPage: (pageName, scrollId = null) => {
          const validPages = ['overview', 'analytics', 'data', 'infrastructure', 'ai', 'logs', 'team', 'audit', 'notifications', 'integrations', 'settings'];
          const safePage = validPages.includes(pageName) ? pageName : 'overview';
          const btn = Array.from(navButtons).find((b) => b.dataset.page === safePage);
          if (!btn) return false;
          navigateTo(safePage, btn);
          if (scrollId) {
            setTimeout(() => {
              const target = document.getElementById(scrollId);
              if (target) {
                target.scrollIntoView({
                  behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                  block: 'start'
                });
              }
            }, 90);
          }
          return true;
        },
        formatDate: (input, mode = 'datetime') => formatWithGeneralPrefs(input, mode),
        recordAuditEvent: (evt) => recordAuditEvent(evt),
        syncAuditBaseline: () => { lastAuditBaseline = takeAuditSnapshot(); },
        getActiveWorkspace: () => getActiveWorkspace(),
        getActor: () => getCurrentAuditActor(),
        isAccountPaused: () => cfgState.account.status === 'Paused',
        getApiErrorLogs: () => apiLogs.filter((l) => Number(l.status) >= 400).map((l) => ({
          id: l.id,
          method: l.method,
          endpoint: l.endpoint,
          status: l.status,
          latency: l.latency,
          client: l.client
        })),
        getNotifPrefs: () => ({
          incidentAlerts: Boolean(document.getElementById('toggleIncidentAlerts')?.checked),
          weeklyDigest: Boolean(document.getElementById('toggleWeeklyDigest')?.checked),
          modelWarnings: Boolean(document.getElementById('toggleModelWarnings')?.checked),
          loginAlerts: Boolean(cfgState.account.loginAlerts),
          maintNotices: Boolean(cfgState.account.maintNotices),
          recoveryEmail: cfgState.account.recoveryEmail || 'security@northstarlabs.io'
        }),
        updateNotifPrefs: (updates) => {
          isSyncingExtPrefs = true;
          try {
            if (typeof updates.incidentAlerts === 'boolean') {
              const el = document.getElementById('toggleIncidentAlerts');
              if (el) el.checked = updates.incidentAlerts;
            }
            if (typeof updates.weeklyDigest === 'boolean') {
              const el = document.getElementById('toggleWeeklyDigest');
              if (el) el.checked = updates.weeklyDigest;
            }
            if (typeof updates.modelWarnings === 'boolean') {
              const el = document.getElementById('toggleModelWarnings');
              if (el) el.checked = updates.modelWarnings;
            }
            if (typeof updates.loginAlerts === 'boolean') {
              cfgState.account.loginAlerts = updates.loginAlerts;
              const el = document.getElementById('cfgLoginAlertToggle');
              if (el) el.checked = updates.loginAlerts;
            }
            if (typeof updates.maintNotices === 'boolean') {
              cfgState.account.maintNotices = updates.maintNotices;
              const el = document.getElementById('cfgMaintNoticeToggle');
              if (el) el.checked = updates.maintNotices;
            }
            saveWorkspaceSettings();
            saveExtendedSettings();
            renderAccountNotificationFlowBox();
            renderOpsConsolidatedView();
            lastAuditBaseline = takeAuditSnapshot();
          } finally {
            isSyncingExtPrefs = false;
          }
        }
      };

    })();

