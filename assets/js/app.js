/**
 * ResuScore App
 * Wires the UI to the analyzer engine.
 */
(function () {
  'use strict';

  const A = window.ResuScoreAnalyzer;
  if (!A) {
    console.error('ResuScoreAnalyzer not loaded.');
    return;
  }

  // ---------- DOM helpers ----------
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  const dom = {
    sidebar: $('sidebar'),
    sidebarOverlay: $('sidebarOverlay'),
    mobileMenuBtn: $('mobileMenuBtn'),
    navItems: $$('.nav-item[data-nav]'),
    pageAnalyzer: $('page-analyzer'),
    pageHistory: $('page-history'),
    themeToggle: $('themeToggle'),
    sampleResumeBtn: $('sampleResumeBtn'),
    analyzeBtn: $('analyzeBtn'),
    resetBtn: $('resetBtn'),
    downloadReportBtn: $('downloadReportBtn'),

    // Tabs
    tabBtnUpload: $('tabBtnUpload'),
    tabBtnPaste: $('tabBtnPaste'),
    tabUpload: $('tab-upload'),
    tabPaste: $('tab-paste'),

    // Input
    dropzone: $('dropzone'),
    resumeFileInput: $('resumeFileInput'),
    dropzoneFile: $('dropzoneFile'),
    pdfStatus: $('pdfStatus'),
    pdfError: $('pdfError'),
    resumeText: $('resumeText'),
    resumeCharCount: $('resumeCharCount'),
    clearResumeBtn: $('clearResumeBtn'),
    roleSelect: $('roleSelect'),
    roleHint: $('roleHint'),
    jdText: $('jdText'),
    jdCharCount: $('jdCharCount'),

    // Results
    emptyState: $('emptyState'),
    resultsContent: $('resultsContent'),
    gaugeFill: $('gaugeFill'),
    scoreValue: $('scoreValue'),
    gradeBadge: $('gradeBadge'),
    scoreRoleLabel: $('scoreRoleLabel'),
    scoreVerdict: $('scoreVerdict'),
    statKeywords: $('statKeywords'),
    statWords: $('statWords'),
    statSections: $('statSections'),
    categoryList: $('categoryList'),
    keywordRoleLabel: $('keywordRoleLabel'),
    matchRateValue: $('matchRateValue'),
    matchedPills: $('matchedPills'),
    missingPills: $('missingPills'),
    matchedCount: $('matchedCount'),
    missingCount: $('missingCount'),
    jdNote: $('jdNote'),
    sectionChecklist: $('sectionChecklist'),
    suitabilityList: $('suitabilityList'),
    tipsList: $('tipsList'),

    // History
    historyBadge: $('historyBadge'),
    historyList: $('historyList'),
    historyEmpty: $('historyEmpty'),
    clearHistoryBtn: $('clearHistoryBtn'),
    historyGoAnalyze: $('historyGoAnalyze'),

    toastContainer: $('toastContainer')
  };

  // ---------- State ----------
  const state = {
    activeTab: 'upload', // 'upload' | 'paste'
    pdfText: '',
    pdfFileName: '',
    lastResult: null,
    lastResumeText: '',
    history: []
  };

  const HISTORY_KEY = 'resuscore_history_v1';
  const THEME_KEY = 'resuscore_theme';

  // ---------- Utilities ----------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type) {
    const t = document.createElement('div');
    t.className = 'toast' + (type === 'error' ? ' toast--error' : type === 'success' ? ' toast--success' : '');
    t.textContent = message;
    dom.toastContainer.appendChild(t);
    setTimeout(() => { t.remove(); }, 3400);
  }

  function setPdfStatus(message, tone) {
    // tone: 'muted' | 'error' | 'success' | 'loading'
    dom.pdfStatus.className = 'input-note' + (tone === 'error' ? ' is-error' : tone === 'success' ? ' is-success' : '');
    const span = dom.pdfStatus.querySelector('span');
    if (span) span.textContent = message;

    // Visible on-screen error (not just subtle text/toast)
    if (dom.pdfError) {
      if (tone === 'error') {
        dom.pdfError.hidden = false;
        dom.pdfError.textContent = message;
      } else {
        dom.pdfError.hidden = true;
        dom.pdfError.textContent = '';
      }
    }
  }

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      return iso;
    }
  }

  function debounce(fn, delay) {
    let t;
    return function () {
      clearTimeout(t);
      const args = arguments;
      t = setTimeout(() => fn.apply(null, args), delay);
    };
  }

  // ---------- Theme ----------
  function getPreferredTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    dom.themeToggle.setAttribute('aria-pressed', String(isDark));
    dom.themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  // ---------- Navigation / mobile sidebar ----------
  function setActivePage(page) {
    const isAnalyzer = page === 'analyzer';
    dom.pageAnalyzer.hidden = !isAnalyzer;
    dom.pageHistory.hidden = isAnalyzer;
    dom.navItems.forEach(btn => {
      const active = btn.getAttribute('data-nav') === page;
      btn.classList.toggle('is-active', active);
    });
    closeSidebar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openSidebar() {
    dom.sidebar.classList.add('is-open');
    dom.sidebarOverlay.classList.add('is-visible');
    dom.mobileMenuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    dom.sidebar.classList.remove('is-open');
    dom.sidebarOverlay.classList.remove('is-visible');
    dom.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }

  // ---------- Tabs ----------
  function setActiveTab(tab) {
    state.activeTab = tab;
    const isUpload = tab === 'upload';
    dom.tabBtnUpload.classList.toggle('is-active', isUpload);
    dom.tabBtnPaste.classList.toggle('is-active', !isUpload);
    dom.tabBtnUpload.setAttribute('aria-selected', String(isUpload));
    dom.tabBtnPaste.setAttribute('aria-selected', String(!isUpload));
    dom.tabUpload.hidden = !isUpload;
    dom.tabPaste.hidden = isUpload;
    dom.tabUpload.classList.toggle('is-active', isUpload);
    dom.tabPaste.classList.toggle('is-active', !isUpload);
  }

  // ---------- Role hint ----------
  function updateRoleHint() {
    const key = dom.roleSelect.value;
    const profiles = A.getRoleProfiles();
    const p = profiles[key];
    dom.roleHint.textContent = p ? p.hint : '';
  }

  // ---------- Char counters ----------
  function updateCharCount(textarea, counterEl) {
    const len = (textarea.value || '').length;
    const words = (textarea.value.trim().match(/\S+/g) || []).length;
    counterEl.textContent = len.toLocaleString() + ' characters' + (words ? ' · ' + words.toLocaleString() + ' words' : '');
  }

  // ---------- PDF handling ----------
  function setFilePill(file, opts) {
    const options = opts || {};
    if (!file) {
      dom.dropzoneFile.innerHTML = '';
      dom.dropzone.classList.remove('has-file');
      return;
    }
    dom.dropzone.classList.add('has-file');

    let statusText = escapeHtml(formatBytes(file.size));
    if (options.loading) statusText = 'Reading PDF...';
    else if (options.ready) statusText = escapeHtml(formatBytes(file.size)) + ' · Ready';
    else if (options.error) statusText = escapeHtml(formatBytes(file.size)) + ' · Could not read';

    const statusClass = options.error ? ' is-error' : (options.ready ? ' is-ready' : '');
    const spinner = options.loading ? '<span class="file-pill__spinner" aria-hidden="true"></span>' : '';

    dom.dropzoneFile.innerHTML = '<div class="file-pill' + (options.loading ? ' is-loading' : '') + (options.error ? ' is-error' : '') + (options.ready ? ' is-ready' : '') + '">' +
      '<div class="file-pill__icon" aria-hidden="true">PDF</div>' +
      '<div style="min-width:0;flex:1;">' +
        '<div class="file-pill__name" title="' + escapeHtml(file.name) + '">' + escapeHtml(file.name) + '</div>' +
        '<span class="file-pill__meta' + statusClass + '">' + spinner + statusText + '</span>' +
      '</div>' +
      '<button type="button" class="file-pill__remove" id="removeFileBtn" aria-label="Remove file">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
      '</button>' +
    '</div>';
    const removeBtn = $('removeFileBtn');
    if (removeBtn) {
      removeBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        clearPdf();
      });
    }
  }

  function clearPdf() {
    state.pdfText = '';
    state.pdfFileName = '';
    dom.resumeFileInput.value = '';
    setFilePill(null);
    setDropzoneLoading(false);
    setPdfStatus('Tip: For scanned/image PDFs, use the "Paste Text" tab instead.', 'muted');
  }

  function getPdfJs() {
    // UMD build exposes window.pdfjsLib
    return window.pdfjsLib || window['pdfjs-dist/build/pdf'] || null;
  }

  async function readPdfWithOptions(pdfjsLib, arrayBuffer, options) {
    const loadingTask = pdfjsLib.getDocument(Object.assign({ data: arrayBuffer }, options || {}));
    const pdf = await loadingTask.promise;
    let fullText = '';

    const maxPages = pdf.numPages;
    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      // Join with spaces but preserve some line breaks heuristically
      let pageText = '';
      let lastY = null;
      for (let j = 0; j < content.items.length; j++) {
        const item = content.items[j];
        const str = item.str || '';
        const transform = item.transform || [0, 0, 0, 0, 0, 0];
        const y = transform[5];
        if (lastY !== null && Math.abs(y - lastY) > 6) {
          pageText += '\n';
        } else if (pageText && !pageText.endsWith(' ') && str && !str.startsWith(' ')) {
          pageText += ' ';
        }
        pageText += str;
        lastY = y;
      }
      fullText += pageText + '\n\n';
    }

    try { await pdf.destroy(); } catch (e) { /* ignore */ }
    return fullText.replace(/\n{3,}/g, '\n\n').trim();
  }

  function waitForPdfJs(timeoutMs) {
    const timeout = typeof timeoutMs === 'number' ? timeoutMs : 4000;
    return new Promise((resolve) => {
      const start = Date.now();
      (function check() {
        const lib = getPdfJs();
        if (lib) return resolve(lib);
        if (Date.now() - start >= timeout) return resolve(null);
        setTimeout(check, 50);
      })();
    });
  }

  async function extractPdfText(file) {
    let pdfjsLib = getPdfJs();
    if (!pdfjsLib) {
      // In case the deferred CDN script is still loading
      pdfjsLib = await waitForPdfJs(4000);
    }
    if (!pdfjsLib) {
      throw new Error('PDF reader (PDF.js) did not load. Check your internet connection and reload the page.');
    }

    const arrayBuffer = await file.arrayBuffer();

    // Important for file:///:
    // Chrome blocks PDF.js worker scripts on file:// (CORS/origin rules), which can fail silently
    // or throw. We try worker mode quickly, then fall back to disableWorker (main-thread parse).
    const workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const canTryWorker = (window.location && window.location.protocol !== 'file:');

    if (canTryWorker) {
      try {
        if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
        }
      } catch (e) {
        // ignore worker setup errors
      }
      try {
        return await readPdfWithOptions(pdfjsLib, arrayBuffer, {});
      } catch (err) {
        console.warn('PDF.js worker parse failed, retrying without worker:', err);
        // Fall through to disableWorker mode
      }
    }

    // Reliable path for file:/// (and fallback for blocked worker environments)
    try {
      // Clear workerSrc to avoid accidental worker fetch attempts in some builds
      if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = '';
    } catch (e) { /* ignore */ }

    return await readPdfWithOptions(pdfjsLib, arrayBuffer, {
      disableWorker: true,
      isEvalSupported: false
    });
  }

  function setDropzoneLoading(isLoading) {
    dom.dropzone.classList.toggle('is-loading', !!isLoading);
  }

  async function handlePdfFile(file) {
    if (!file) return;

    // Always show selected file immediately (so user gets feedback even on failures)
    setFilePill(file, { loading: true });
    setPdfStatus('Selected "' + file.name + '". Checking file...', 'loading');
    setDropzoneLoading(true);
    dom.analyzeBtn.disabled = true;

    try {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        state.pdfText = '';
        state.pdfFileName = file.name;
        setFilePill(file, { loading: false, error: true });
        setPdfStatus('"' + file.name + '" is not a PDF file. Please choose a .pdf resume.', 'error');
        showToast('Please upload a PDF file.', 'error');
        return;
      }

      const maxBytes = 10 * 1024 * 1024;
      if (file.size > maxBytes) {
        state.pdfText = '';
        state.pdfFileName = file.name;
        setFilePill(file, { loading: false, error: true });
        setPdfStatus('File is too large (' + formatBytes(file.size) + '). Please upload a PDF under 10 MB.', 'error');
        showToast('File is too large (max 10 MB).', 'error');
        return;
      }

      setPdfStatus('Reading "' + file.name + '"... extracting text from your PDF.', 'loading');

      const text = await extractPdfText(file);
      state.pdfText = text;
      state.pdfFileName = file.name;
      setFilePill(file, { loading: false, ready: true });

      if (!text || text.trim().length < 40) {
        setPdfStatus('Could not extract readable text from "' + file.name + '". This PDF may be scanned/image-based. Use the "Paste Text" tab instead.', 'error');
        showToast('No readable text found in this PDF.', 'error');
      } else {
        const words = (text.match(/\S+/g) || []).length;
        setPdfStatus('Extracted ' + words.toLocaleString() + ' words from "' + file.name + '". Ready to analyze.', 'success');
        showToast('PDF loaded successfully.', 'success');
      }
    } catch (err) {
      console.error('PDF extraction failed:', err);
      state.pdfText = '';
      state.pdfFileName = file.name || '';
      setFilePill(file, { loading: false, error: true });
      const reason = (err && err.message) ? err.message : 'Unknown error while reading the PDF.';
      setPdfStatus('Could not read "' + file.name + '". ' + reason + ' You can also use the "Paste Text" tab.', 'error');
      showToast('Failed to read the PDF.', 'error');
    } finally {
      setDropzoneLoading(false);
      dom.analyzeBtn.disabled = false;
      // Allow re-selecting the same file to trigger change event again
      try { dom.resumeFileInput.value = ''; } catch (e) { /* ignore */ }
    }
  }

  // ---------- Analysis ----------
  function getResumeText() {
    if (state.activeTab === 'paste') {
      return (dom.resumeText.value || '').trim();
    }
    // upload tab: prefer extracted PDF text, but fall back to textarea if user pasted
    if (state.pdfText && state.pdfText.trim().length > 0) return state.pdfText.trim();
    return (dom.resumeText.value || '').trim();
  }

  function getResumeSourceName() {
    if (state.activeTab === 'upload' && state.pdfFileName) return state.pdfFileName;
    return 'Pasted resume';
  }

  function animateScore(target) {
    const duration = 1400;
    const start = performance.now();
    const from = 0;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    function frame(now) {
      const p = Math.min(1, (now - start) / duration);
      const val = Math.round(from + (target - from) * ease(p));
      dom.scoreValue.textContent = String(val);
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function setGauge(score) {
    const circumference = 2 * Math.PI * 70; // r=70
    const offset = circumference * (1 - (Math.max(0, Math.min(100, score)) / 100));
    // reset then animate
    dom.gaugeFill.style.transition = 'none';
    dom.gaugeFill.style.strokeDashoffset = String(circumference);
    // force reflow
    void dom.gaugeFill.getBoundingClientRect();
    requestAnimationFrame(() => {
      dom.gaugeFill.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(0.22, 1, 0.36, 1)';
      dom.gaugeFill.style.strokeDashoffset = String(offset);
    });
  }

  function renderCategories(categories) {
    dom.categoryList.innerHTML = categories.map(cat => {
      const pct = cat.max > 0 ? Math.round((cat.score / cat.max) * 100) : 0;
      let colorClass = 'bar__fill--ok';
      if (pct >= 80) colorClass = 'bar__fill--good';
      else if (pct >= 55) colorClass = 'bar__fill--ok';
      else if (pct >= 35) colorClass = 'bar__fill--warn';
      else colorClass = 'bar__fill--bad';
      return '<div class="category-row">' +
        '<div class="category-row__top">' +
          '<span class="category-row__label">' + escapeHtml(cat.label) + '</span>' +
          '<span class="category-row__score">' + cat.score + ' <span>/ ' + cat.max + '</span></span>' +
        '</div>' +
        '<div class="bar" aria-hidden="true"><div class="bar__fill ' + colorClass + '" data-width="' + pct + '%"></div></div>' +
        '<p class="category-row__hint">' + escapeHtml(cat.hint) + '</p>' +
      '</div>';
    }).join('');

    // animate bars
    requestAnimationFrame(() => {
      $$('.bar__fill', dom.categoryList).forEach(el => {
        const w = el.getAttribute('data-width') || '0%';
        el.style.width = '0%';
        requestAnimationFrame(() => { el.style.width = w; });
      });
    });
  }

  function renderKeywords(result) {
    dom.keywordRoleLabel.textContent = result.roleLabel;
    dom.matchRateValue.textContent = result.keywords.matchRate + '%';
    dom.matchedCount.textContent = String(result.keywords.matched.length);
    dom.missingCount.textContent = String(result.keywords.missing.length);

    if (result.keywords.matched.length === 0) {
      dom.matchedPills.innerHTML = '<span class="pill pill--empty">No matching keywords found yet</span>';
    } else {
      dom.matchedPills.innerHTML = result.keywords.matched.map(k =>
        '<span class="pill pill--matched">' + escapeHtml(k) + '</span>'
      ).join('');
    }

    if (result.keywords.missing.length === 0) {
      dom.missingPills.innerHTML = '<span class="pill pill--empty">None — great coverage!</span>';
    } else {
      dom.missingPills.innerHTML = result.keywords.missing.map(k =>
        '<span class="pill pill--missing">' + escapeHtml(k) + '</span>'
      ).join('');
    }

    dom.jdNote.hidden = !result.jdUsed;
  }

  function renderChecklist(sections, contact) {
    // Combine section checks and contact checks into one list
    const items = [];

    // Contact
    const contactOk = contact.checks.filter(c => c.ok).length;
    const contactTotal = contact.checks.length;
    let contactStatus = 'pass';
    if (contactOk === 0) contactStatus = 'missing';
    else if (contactOk < contactTotal) contactStatus = 'warn';
    const contactDetail = contact.checks.map(c => (c.ok ? '✓ ' : '✕ ') + c.label).join('  ·  ');
    items.push({
      label: 'Contact details (email, phone, links)',
      status: contactStatus,
      detail: contactDetail
    });

    // Sections
    sections.items.forEach(s => {
      items.push({
        label: s.label,
        status: s.status === 'pass' ? 'pass' : 'missing',
        detail: s.detail
      });
    });

    dom.sectionChecklist.innerHTML = items.map(item => {
      const iconClass = item.status === 'pass' ? 'check-item__icon--pass' : item.status === 'warn' ? 'check-item__icon--warn' : 'check-item__icon--fail';
      const statusClass = item.status === 'pass' ? 'check-item__status--pass' : item.status === 'warn' ? 'check-item__status--warn' : 'check-item__status--fail';
      const statusLabel = item.status === 'pass' ? 'Found' : item.status === 'warn' ? 'Partial' : 'Missing';
      const iconSvg = item.status === 'pass'
        ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4 10-9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : item.status === 'warn'
        ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.6"/></svg>'
        : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M7 7l10 10M17 7 7 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
      return '<li class="check-item">' +
        '<div class="check-item__icon ' + iconClass + '" aria-hidden="true">' + iconSvg + '</div>' +
        '<div class="check-item__body">' +
          '<p class="check-item__title">' + escapeHtml(item.label) + '</p>' +
          '<p class="check-item__detail">' + escapeHtml(item.detail) + '</p>' +
        '</div>' +
        '<span class="check-item__status ' + statusClass + '">' + statusLabel + '</span>' +
      '</li>';
    }).join('');
  }

  function renderSuitability(suitability, activeRoleKey) {
    // Show top 6, but ensure active role is included
    const top = suitability.slice(0, 6);
    const hasActive = top.some(s => s.key === activeRoleKey);
    let list = top;
    if (!hasActive) {
      const active = suitability.find(s => s.key === activeRoleKey);
      if (active) {
        list = top.slice(0, 5).concat(active);
      }
    }

    dom.suitabilityList.innerHTML = list.map(s => {
      const pct = Math.max(0, Math.min(100, s.score));
      let color = 'suit-bar__fill--mid';
      if (pct >= 70) color = 'suit-bar__fill--high';
      else if (pct >= 45) color = 'suit-bar__fill--mid';
      else color = 'suit-bar__fill--low';
      const isTarget = s.key === activeRoleKey;
      return '<div class="suit-row">' +
        '<div class="suit-row__top">' +
          '<span class="suit-row__label">' + escapeHtml(s.label) + (isTarget ? ' <span class="suit-row__tag">Target</span>' : '') + '</span>' +
          '<span class="suit-row__value">' + pct + '%</span>' +
        '</div>' +
        '<div class="suit-bar" aria-hidden="true"><div class="suit-bar__fill ' + color + '" data-width="' + pct + '%"></div></div>' +
      '</div>';
    }).join('');

    requestAnimationFrame(() => {
      $$('.suit-bar__fill', dom.suitabilityList).forEach(el => {
        const w = el.getAttribute('data-width') || '0%';
        el.style.width = '0%';
        requestAnimationFrame(() => { el.style.width = w; });
      });
    });
  }

  function renderTips(tips) {
    const iconFor = (priority) => {
      if (priority === 'good') return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4 10-9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      if (priority === 'high') return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 7v5m0 4h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M10.3 4.5l-7.4 12.8A2 2 0 004.6 20h14.8a2 2 0 001.7-2.7l-7.4-12.8a2 2 0 00-3.4 0Z" stroke="currentColor" stroke-width="1.4"/></svg>';
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 8v5l3 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.6"/></svg>';
    };
    const tagLabel = (priority) => priority === 'high' ? 'High impact' : priority === 'medium' ? 'Recommended' : 'Nice work';
    const tagClass = (priority) => priority === 'high' ? 'tip-item__tag--high' : priority === 'medium' ? 'tip-item__tag--medium' : 'tip-item__tag--good';
    const iconClass = (priority) => priority === 'high' ? 'tip-item__icon--high' : priority === 'medium' ? 'tip-item__icon--medium' : 'tip-item__icon--good';

    dom.tipsList.innerHTML = tips.map(tip => {
      return '<li class="tip-item">' +
        '<div class="tip-item__icon ' + iconClass(tip.priority) + '" aria-hidden="true">' + iconFor(tip.priority) + '</div>' +
        '<div class="tip-item__body">' +
          '<p class="tip-item__title">' + escapeHtml(tip.title) + '</p>' +
          '<p class="tip-item__text">' + escapeHtml(tip.text) + '</p>' +
        '</div>' +
        '<span class="tip-item__tag ' + tagClass(tip.priority) + '">' + tagLabel(tip.priority) + '</span>' +
      '</li>';
    }).join('');
  }

  function renderResult(result) {
    state.lastResult = result;

    // reveal
    dom.emptyState.classList.add('is-hidden');
    dom.resultsContent.classList.add('is-visible');
    dom.resultsContent.setAttribute('aria-hidden', 'false');
    dom.downloadReportBtn.disabled = false;

    // hero
    animateScore(result.overall);
    setGauge(result.overall);

    dom.gradeBadge.textContent = result.grade.label;
    dom.gradeBadge.className = 'grade-badge grade-badge--' + result.grade.className;
    dom.scoreRoleLabel.textContent = 'for ' + result.roleLabel;
    dom.scoreVerdict.textContent = result.verdict;

    dom.statKeywords.textContent = result.keywords.matched.length + '/' + (result.keywords.matched.length + result.keywords.missing.length);
    dom.statWords.textContent = result.wordCount.toLocaleString();
    dom.statSections.textContent = result.sections.foundCount + '/5';

    renderCategories(result.categories);
    renderKeywords(result);
    renderChecklist(result.sections, result.contact);
    renderSuitability(result.suitability, result.roleKey);
    renderTips(result.tips);
  }

  function runAnalysis() {
    const resumeText = getResumeText();
    if (!resumeText || resumeText.trim().length < 60) {
      showToast('Please add your resume first (upload a PDF or paste text).', 'error');
      if (state.activeTab === 'upload' && !state.pdfText) {
        setPdfStatus('No resume text found. Upload a PDF or switch to "Paste Text".', 'error');
      }
      // Focus the right field
      if (state.activeTab === 'paste') dom.resumeText.focus();
      else dom.dropzone.focus();
      return;
    }

    const roleKey = dom.roleSelect.value;
    const jdText = (dom.jdText.value || '').trim();

    // Analyze
    let result;
    try {
      result = A.analyze(resumeText, { roleKey, jdText });
    } catch (err) {
      console.error(err);
      showToast('Something went wrong while analyzing. Please try again.', 'error');
      return;
    }

    renderResult(result);
    saveToHistory(result, getResumeSourceName());
    showToast('Analysis complete — score ' + result.overall + '/100.', 'success');

    // Scroll results into view on mobile
    if (window.innerWidth < 1280) {
      dom.resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ---------- History ----------
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      return [];
    } catch (e) {
      return [];
    }
  }

  function persistHistory() {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history.slice(0, 10)));
    } catch (e) {
      // ignore quota errors
    }
  }

  function saveToHistory(result, sourceName) {
    const entry = {
      id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 7),
      overall: result.overall,
      grade: result.grade.label,
      roleKey: result.roleKey,
      roleLabel: result.roleLabel,
      wordCount: result.wordCount,
      matched: result.keywords.matched.length,
      totalKeywords: result.keywords.matched.length + result.keywords.missing.length,
      sourceName: sourceName || 'Pasted resume',
      analyzedAt: result.analyzedAt
    };
    state.history.unshift(entry);
    state.history = state.history.slice(0, 10);
    persistHistory();
    renderHistory();
  }

  function clearHistory() {
    if (state.history.length === 0) {
      showToast('History is already empty.');
      return;
    }
    const ok = window.confirm('Clear all saved scan history from this browser?');
    if (!ok) return;
    state.history = [];
    persistHistory();
    renderHistory();
    showToast('History cleared.');
  }

  function deleteHistoryItem(id) {
    state.history = state.history.filter(item => item.id !== id);
    persistHistory();
    renderHistory();
  }

  function scoreClass(score) {
    if (score >= 85) return 'history-score--good';
    if (score >= 70) return 'history-score--ok';
    if (score >= 50) return 'history-score--warn';
    return 'history-score--bad';
  }

  function renderHistory() {
    dom.historyBadge.textContent = String(state.history.length);
    if (state.history.length === 0) {
      dom.historyList.innerHTML = '';
      dom.historyEmpty.classList.add('is-visible');
      return;
    }
    dom.historyEmpty.classList.remove('is-visible');
    dom.historyList.innerHTML = state.history.map(item => {
      return '<div class="history-item">' +
        '<div class="history-score ' + scoreClass(item.overall) + '">' + item.overall + '</div>' +
        '<div class="history-item__main">' +
          '<p class="history-item__title">' + escapeHtml(item.roleLabel) + ' <span style="color:var(--text-soft); font-weight:500;">· ' + escapeHtml(item.grade) + '</span></p>' +
          '<div class="history-item__meta">' +
            '<span>' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="vertical-align:-2px"><path d="M8 7V3m8 4V3M4 11h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>' +
              escapeHtml(formatDate(item.analyzedAt)) +
            '</span>' +
            '<span>' + item.matched + '/' + item.totalKeywords + ' keywords</span>' +
            '<span>' + Number(item.wordCount || 0).toLocaleString() + ' words</span>' +
            '<span title="' + escapeHtml(item.sourceName || '') + '">' + escapeHtml(item.sourceName || 'Pasted resume') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="history-item__actions">' +
          '<button type="button" class="btn btn--ghost btn--sm" data-history-load="' + escapeHtml(item.id) + '">Load role</button>' +
          '<button type="button" class="btn btn--ghost btn--sm btn--danger-hover" data-history-delete="' + escapeHtml(item.id) + '" aria-label="Delete this scan">Delete</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function handleHistoryClick(e) {
    const loadBtn = e.target.closest('[data-history-load]');
    if (loadBtn) {
      const id = loadBtn.getAttribute('data-history-load');
      const item = state.history.find(h => h.id === id);
      if (item) {
        dom.roleSelect.value = item.roleKey;
        updateRoleHint();
        setActivePage('analyzer');
        showToast('Loaded "' + item.roleLabel + '" as the target role. Paste your resume and analyze again.');
        dom.roleSelect.focus();
      }
      return;
    }
    const delBtn = e.target.closest('[data-history-delete]');
    if (delBtn) {
      const id = delBtn.getAttribute('data-history-delete');
      deleteHistoryItem(id);
    }
  }

  // ---------- Sample resume ----------
  function loadSampleResume() {
    const sample = A.SAMPLE_RESUME || '';
    dom.resumeText.value = sample;
    updateCharCount(dom.resumeText, dom.resumeCharCount);
    setActiveTab('paste');
    // Set a sensible default role for the sample
    dom.roleSelect.value = 'web_developer';
    updateRoleHint();
    // Clear any uploaded PDF to avoid confusion
    clearPdf();
    showToast('Sample resume loaded. Click "Analyze My Resume" to see the score.', 'success');
    // Scroll to textarea a bit
    dom.resumeText.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- Reset ----------
  function resetAll() {
    const hasContent = (dom.resumeText.value && dom.resumeText.value.trim().length > 0) ||
                       (dom.jdText.value && dom.jdText.value.trim().length > 0) ||
                       (state.pdfText && state.pdfText.length > 0) ||
                       state.lastResult;

    if (hasContent) {
      const ok = window.confirm('Reset the form and clear the current results?');
      if (!ok) return;
    }

    dom.resumeText.value = '';
    dom.jdText.value = '';
    updateCharCount(dom.resumeText, dom.resumeCharCount);
    updateCharCount(dom.jdText, dom.jdCharCount);
    clearPdf();
    dom.roleSelect.value = 'web_developer';
    updateRoleHint();
    setActiveTab('upload');

    state.lastResult = null;
    dom.resultsContent.classList.remove('is-visible');
    dom.resultsContent.setAttribute('aria-hidden', 'true');
    dom.emptyState.classList.remove('is-hidden');
    dom.downloadReportBtn.disabled = true;
    dom.scoreValue.textContent = '0';
    dom.gaugeFill.style.transition = 'none';
    const circumference = 2 * Math.PI * 70;
    dom.gaugeFill.style.strokeDashoffset = String(circumference);
    dom.gradeBadge.textContent = '—';
    dom.gradeBadge.className = 'grade-badge';
    dom.scoreVerdict.textContent = 'Run an analysis to see your personalized verdict.';
    dom.categoryList.innerHTML = '';
    dom.matchedPills.innerHTML = '<span class="pill pill--empty">None yet</span>';
    dom.missingPills.innerHTML = '<span class="pill pill--empty">None yet</span>';
    dom.sectionChecklist.innerHTML = '';
    dom.suitabilityList.innerHTML = '';
    dom.tipsList.innerHTML = '';

    showToast('Cleared. Ready for a new resume.');
  }

  // ---------- Report download (print) ----------
  function downloadReport() {
    if (!state.lastResult) {
      showToast('Analyze a resume first to download a report.', 'error');
      return;
    }
    // Ensure results are visible for print
    dom.emptyState.classList.add('is-hidden');
    dom.resultsContent.classList.add('is-visible');
    // Small delay to let layout settle
    setTimeout(() => {
      window.print();
    }, 100);
  }

  // ---------- Event wiring ----------
  function bindEvents() {
    // Theme
    dom.themeToggle.addEventListener('click', toggleTheme);

    // Mobile nav
    dom.mobileMenuBtn.addEventListener('click', () => {
      if (dom.sidebar.classList.contains('is-open')) closeSidebar();
      else openSidebar();
    });
    dom.sidebarOverlay.addEventListener('click', closeSidebar);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSidebar();
    });

    // Nav
    dom.navItems.forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.getAttribute('data-nav');
        setActivePage(page === 'history' ? 'history' : 'analyzer');
      });
    });
    dom.historyGoAnalyze.addEventListener('click', () => setActivePage('analyzer'));

    // Tabs
    dom.tabBtnUpload.addEventListener('click', () => setActiveTab('upload'));
    dom.tabBtnPaste.addEventListener('click', () => setActiveTab('paste'));

    // Role
    dom.roleSelect.addEventListener('change', updateRoleHint);

    // Char counters
    dom.resumeText.addEventListener('input', () => updateCharCount(dom.resumeText, dom.resumeCharCount));
    dom.jdText.addEventListener('input', () => updateCharCount(dom.jdText, dom.jdCharCount));

    // Clear resume text
    dom.clearResumeBtn.addEventListener('click', () => {
      dom.resumeText.value = '';
      updateCharCount(dom.resumeText, dom.resumeCharCount);
      dom.resumeText.focus();
    });

    // Dropzone
    // The file input is a full-area overlay (CSS) so native clicks work on file:///.
    // This handler is a keyboard/fallback path only.
    dom.dropzone.addEventListener('click', (e) => {
      if (e.target.closest('#removeFileBtn')) return;
      // If the native input was the target, the browser will open the picker itself.
      if (e.target === dom.resumeFileInput) return;
      // Fallback for browsers that don't route the click to the input overlay.
      try { dom.resumeFileInput.click(); } catch (err) { /* ignore */ }
    });
    dom.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dom.resumeFileInput.click();
      }
    });
    dom.resumeFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      handlePdfFile(file);
    });

    ['dragenter', 'dragover'].forEach(evt => {
      dom.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dom.dropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach(evt => {
      dom.dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dom.dropzone.classList.remove('is-dragover');
      });
    });
    dom.dropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) {
        // Also sync the input so it reflects the file
        try {
          const dt = new DataTransfer();
          dt.items.add(file);
          dom.resumeFileInput.files = dt.files;
        } catch (err) { /* some browsers disallow */ }
        handlePdfFile(file);
      }
    });

    // Some browsers drop files outside the overlay target; prevent navigation and route to handler.
    document.addEventListener('dragover', (e) => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        e.preventDefault();
      }
    });
    document.addEventListener('drop', (e) => {
      if (e.target && dom.dropzone.contains(e.target)) return;
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) {
        e.preventDefault();
        handlePdfFile(file);
      }
    });

    // Actions
    dom.analyzeBtn.addEventListener('click', runAnalysis);
    dom.resetBtn.addEventListener('click', resetAll);
    dom.downloadReportBtn.addEventListener('click', downloadReport);
    dom.sampleResumeBtn.addEventListener('click', loadSampleResume);

    // History
    dom.clearHistoryBtn.addEventListener('click', clearHistory);
    dom.historyList.addEventListener('click', handleHistoryClick);

    // Keyboard shortcut: Ctrl/Cmd+Enter to analyze
    document.addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === 'Enter') {
        e.preventDefault();
        runAnalysis();
      }
    });
  }

  // ---------- Init ----------
  function init() {
    applyTheme(getPreferredTheme());
    updateRoleHint();
    updateCharCount(dom.resumeText, dom.resumeCharCount);
    updateCharCount(dom.jdText, dom.jdCharCount);
    state.history = loadHistory();
    renderHistory();
    bindEvents();

    // Expose a small debug hook (optional)
    window.ResuScoreApp = { getState: () => ({ ...state }) };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
