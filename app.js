(() => {
  const STORAGE_KEYS = {
    EXPENSES: 'chi_tieu_expenses_v1',
    BUDGET: 'chi_tieu_budget_v1',
    THEME: 'chi_tieu_theme_v1',
    GEMINI_KEY: 'gemini_api_key',
    AI_INSIGHTS: 'chi_tieu_ai_insights_v1',
  };

  const EXPENSE_CATEGORIES = [
    { id: 'food', name: 'Ăn uống', emoji: '🍜', color: '#f97316' },
    { id: 'transport', name: 'Di chuyển', emoji: '🛵', color: '#38bdf8' },
    { id: 'shopping', name: 'Mua sắm', emoji: '🛍️', color: '#ec4899' },
    { id: 'bills', name: 'Hóa đơn', emoji: '🧾', color: '#eab308' },
    { id: 'entertain', name: 'Giải trí', emoji: '🎮', color: '#a855f7' },
    { id: 'health', name: 'Sức khỏe', emoji: '💊', color: '#22c55e' },
    { id: 'coffee', name: 'Cà phê', emoji: '☕', color: '#d97706' },
    { id: 'other', name: 'Khác', emoji: '📦', color: '#64748b' },
  ];

  const INCOME_CATEGORIES = [
    { id: 'dad', name: 'Bố cho', emoji: '👨‍👦', color: '#10b981' },
    { id: 'mom', name: 'Mẹ / Gia đình', emoji: '🏠', color: '#34d399' },
    { id: 'work', name: 'Làm thêm', emoji: '💼', color: '#06b6d4' },
    { id: 'gift', name: 'Khác', emoji: '🎁', color: '#84cc16' },
  ];

  // State
  let expenses = loadJSON(STORAGE_KEYS.EXPENSES, []);
  let budget = Number(localStorage.getItem(STORAGE_KEYS.BUDGET) || 0);
  let txType = 'expense';
  let selectedCategory = EXPENSE_CATEGORIES[0].id;
  let activeFilter = 'all';
  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();

  // Elements
  const $ = (id) => document.getElementById(id);
  const currentMonthLabel = $('currentMonthLabel');
  const monthTotalEl = $('monthTotal');
  const todayTotalEl = $('todayTotal');
  const monthIncomeEl = $('monthIncome');
  const monthBalanceEl = $('monthBalance');
  const avgBadgeEl = $('avgBadge');
  const dailyAllowanceBox = $('dailyAllowanceBox');
  const allowanceLabel = $('allowanceLabel');
  const allowanceValue = $('allowanceValue');
  const budgetSection = $('budgetSection');
  const budgetText = $('budgetText');
  const budgetPercent = $('budgetPercent');
  const budgetBar = $('budgetBar');
  const filterPillsEl = $('filterPills');
  const searchInput = $('searchInput');
  const transactionList = $('transactionList');
  const statsIncomeEl = $('statsIncome');
  const statsExpenseEl = $('statsExpense');
  const statsBalanceEl = $('statsBalance');
  const statsPeakDayEl = $('statsPeakDay');
  const aiInsightContent = $('aiInsightContent');
  const analyzeAiBtn = $('analyzeAiBtn');
  const reanalyzeAiBtn = $('reanalyzeAiBtn');
  const donutContainer = $('donutContainer');
  const categoryBreakdown = $('categoryBreakdown');
  const dailyChart = $('dailyChart');

  const txModal = $('txModal');
  const txForm = $('txForm');
  const txIdInput = $('txId');
  const quickEntryInput = $('quickEntryInput');
  const txAmountInput = $('txAmount');
  const txDateInput = $('txDate');
  const txNoteInput = $('txNote');
  const categoryGrid = $('categoryGrid');
  const deleteTxBtn = $('deleteTxBtn');
  const saveTxBtn = $('saveTxBtn');
  const modalTitle = $('modalTitle');
  const settingsModal = $('settingsModal');
  const budgetInput = $('budgetInput');
  const geminiKeyInput = $('geminiKeyInput');
  const toggleGeminiKeyBtn = $('toggleGeminiKeyBtn');
  const saveGeminiKeyBtn = $('saveGeminiKeyBtn');
  const scanBillLabel = $('scanBillLabel');
  const scanBillText = $('scanBillText');
  const scanBillInput = $('scanBillInput');
  const openSettingsBtn = $('openSettingsBtn');
  const toastEl = $('toast');

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveExpenses() {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }

  function formatVND(num) {
    const sign = num < 0 ? '-' : '';
    return `${sign}${Math.round(Math.abs(num)).toLocaleString('vi-VN')} đ`;
  }

  function parseDigits(str) {
    return Number(String(str).replace(/\D/g, '')) || 0;
  }

  function toISODate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDayHeading(iso) {
    const todayIso = toISODate(new Date());
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayIso = toISODate(yesterday);

    if (iso === todayIso) return 'Hôm nay';
    if (iso === yesterdayIso) return 'Hôm qua';

    const [y, m, d] = iso.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return `${weekdays[dateObj.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }

  function showToast(msg) {
    toastEl.classList.remove('action-toast');
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 2200);
  }

  function showQuickActionToast(msg, onUndo, onEdit) {
    toastEl.classList.add('action-toast');
    toastEl.innerHTML = `
      <span class="toast-msg">${escapeHtml(msg)}</span>
      <div class="toast-actions">
        <button type="button" class="toast-btn danger" id="toastUndoBtn">Hoàn tác</button>
        <button type="button" class="toast-btn primary" id="toastEditBtn">Sửa</button>
      </div>
    `;
    toastEl.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 6500);

    $('toastUndoBtn').addEventListener('click', () => {
      clearTimeout(showToast._t);
      toastEl.classList.add('hidden');
      onUndo();
    });
    $('toastEditBtn').addEventListener('click', () => {
      clearTimeout(showToast._t);
      toastEl.classList.add('hidden');
      onEdit();
    });
  }

  function isIncome(item) {
    return item.type === 'income';
  }

  function getCategory(id, type = 'expense') {
    const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    return (
      list.find((c) => c.id === id) ||
      INCOME_CATEGORIES.find((c) => c.id === id) ||
      EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1]
    );
  }

  function getMonthItems() {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    return expenses.filter((e) => e.date.startsWith(prefix));
  }

  // Theme
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
    applyTheme(saved);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('#themeSegmented .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeVal === theme);
    });
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#09090b' : '#f2f2f7');
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  document.querySelectorAll('#themeSegmented .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themeVal));
  });

  // Render Filter Pills
  function renderFilterPills() {
    const pills = [
      { id: 'all', label: 'Tất cả' },
      { id: 'dad', label: '👨‍👦 Bố cho' },
      { id: 'income', label: '💰 Tiền vào' },
      ...EXPENSE_CATEGORIES.map((c) => ({ id: c.id, label: `${c.emoji} ${c.name}` })),
    ];

    filterPillsEl.innerHTML = pills
      .map(
        (p) =>
          `<button type="button" class="filter-pill ${activeFilter === p.id ? 'active' : ''}" data-filter="${p.id}">${p.label}</button>`
      )
      .join('');

    filterPillsEl.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        renderFilterPills();
        renderHome();
      });
    });
  }

  // Modal Type Toggle
  function setTxType(type) {
    txType = type;
    document.querySelectorAll('#txTypeToggle .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.type === type);
    });
    const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.some((c) => c.id === selectedCategory)) {
      selectedCategory = list[0].id;
    }
    saveTxBtn.textContent = type === 'income' ? 'Lưu tiền vào' : 'Lưu chi tiêu';
    renderCategoryGrid();
  }

  document.querySelectorAll('#txTypeToggle .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setTxType(btn.dataset.type));
  });

  // Render Categories in Modal
  function renderCategoryGrid() {
    const list = txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    categoryGrid.innerHTML = list
      .map(
        (cat) => `
      <button type="button" class="cat-btn ${cat.id === selectedCategory ? 'selected' : ''}" data-cat="${cat.id}">
        <span class="cat-emoji">${cat.emoji}</span>
        <span>${cat.name}</span>
      </button>
    `
      )
      .join('');

    categoryGrid.querySelectorAll('.cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        renderCategoryGrid();
      });
    });
  }

  // Render Home
  function renderHome() {
    currentMonthLabel.textContent = `Tháng ${viewMonth + 1}, ${viewYear}`;
    const monthItems = getMonthItems();
    const monthExpense = monthItems.filter((e) => !isIncome(e)).reduce((s, e) => s + e.amount, 0);
    const monthIncome = monthItems.filter((e) => isIncome(e)).reduce((s, e) => s + e.amount, 0);

    monthTotalEl.textContent = formatVND(monthExpense);
    monthIncomeEl.textContent = `+${formatVND(monthIncome)}`;
    monthBalanceEl.textContent = formatVND(monthIncome - monthExpense);

    const today = new Date();
    const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();
    const daysElapsed = isCurrentMonth
      ? today.getDate()
      : new Date(viewYear, viewMonth + 1, 0).getDate();
    const avgPerDay = monthExpense / Math.max(daysElapsed, 1);
    avgBadgeEl.textContent = `TB ${formatVND(avgPerDay)}/ngày`;

    const todayIso = toISODate(today);
    const todaySum = expenses
      .filter((e) => e.date === todayIso && !isIncome(e))
      .reduce((s, e) => s + e.amount, 0);
    todayTotalEl.textContent = formatVND(todaySum);

    const totalPool = monthIncome > 0 ? monthIncome : budget;
    if (isCurrentMonth && totalPool > 0) {
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const daysLeft = Math.max(daysInMonth - today.getDate() + 1, 1);
      const remaining = totalPool - monthExpense;
      const allowancePerDay = remaining / daysLeft;

      dailyAllowanceBox.classList.remove('hidden', 'warn', 'over');
      if (remaining <= 0 || allowancePerDay <= 0) {
        dailyAllowanceBox.classList.add('over');
        allowanceLabel.textContent = `⚠️ Còn ${daysLeft} ngày cuối tháng`;
        allowanceValue.textContent = 'Vượt hạn mức';
      } else if (avgPerDay > 0 && allowancePerDay < avgPerDay * 0.5) {
        dailyAllowanceBox.classList.add('warn');
        allowanceLabel.textContent = `⚡ Còn ${daysLeft} ngày · Nên tiết kiệm`;
        allowanceValue.textContent = `${formatVND(allowancePerDay)}/ngày`;
      } else {
        allowanceLabel.textContent = `🎯 Còn ${daysLeft} ngày · Được tiêu`;
        allowanceValue.textContent = `${formatVND(allowancePerDay)}/ngày`;
      }
    } else {
      dailyAllowanceBox.classList.add('hidden');
    }

    if (budget > 0) {
      budgetSection.classList.remove('hidden');
      const pct = Math.round((monthExpense / budget) * 100);
      budgetText.textContent = `Ngân sách: ${formatVND(budget)}`;
      budgetPercent.textContent = `${pct}%`;
      budgetBar.style.width = `${Math.min(pct, 100)}%`;
      budgetBar.classList.remove('warn', 'over');
      if (pct >= 100) budgetBar.classList.add('over');
      else if (pct >= 80) budgetBar.classList.add('warn');
    } else {
      budgetSection.classList.add('hidden');
    }

    const q = searchInput.value.trim().toLowerCase();
    const filtered = monthItems
      .filter((e) => {
        if (activeFilter === 'income' && !isIncome(e)) return false;
        else if (activeFilter !== 'all' && activeFilter !== 'income' && e.category !== activeFilter) {
          return false;
        }
        if (!q) return true;
        const cat = getCategory(e.category, e.type).name.toLowerCase();
        const note = (e.note || '').toLowerCase();
        return cat.includes(q) || note.includes(q);
      })
      .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)));

    if (filtered.length === 0) {
      transactionList.innerHTML = `
        <div class="empty-state">
          <span class="empty-emoji">💸</span>
          <div>Chưa có giao dịch nào phù hợp.</div>
          <small>Bấm nút <strong>+</strong> bên dưới để ghi lại ngay.</small>
        </div>
      `;
      return;
    }

    const groups = {};
    for (const item of filtered) {
      if (!groups[item.date]) groups[item.date] = [];
      groups[item.date].push(item);
    }

    transactionList.innerHTML = Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => {
        const items = groups[date];
        const dayExp = items.filter((e) => !isIncome(e)).reduce((s, e) => s + e.amount, 0);
        const dayInc = items.filter((e) => isIncome(e)).reduce((s, e) => s + e.amount, 0);
        const dayParts = [];
        if (dayInc > 0) dayParts.push(`+${formatVND(dayInc)}`);
        if (dayExp > 0) dayParts.push(`-${formatVND(dayExp)}`);

        const rows = items
          .map((item) => {
            const inc = isIncome(item);
            const cat = getCategory(item.category, item.type);
            return `
              <div class="tx-item" data-id="${item.id}">
                <div class="tx-icon" style="background: ${cat.color}22;">${cat.emoji}</div>
                <div class="tx-info">
                  <div class="tx-cat">${cat.name}</div>
                  ${item.note ? `<div class="tx-note">${escapeHtml(item.note)}</div>` : ''}
                </div>
                <div class="tx-amount ${inc ? 'income' : ''}">${inc ? '+' : '-'}${formatVND(item.amount)}</div>
              </div>
            `;
          })
          .join('');

        return `
          <div class="day-section">
            <div class="day-header">
              <span>${formatDayHeading(date)}</span>
              <span class="day-total">${dayParts.join(' · ')}</span>
            </div>
            <div class="day-group">${rows}</div>
          </div>
        `;
      })
      .join('');

    transactionList.querySelectorAll('.tx-item').forEach((el) => {
      el.addEventListener('click', () => openEditModal(el.dataset.id));
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[m]);
  }

  // Render Stats
  function renderStats() {
    const allMonthItems = getMonthItems();
    const monthIncome = allMonthItems.filter((e) => isIncome(e)).reduce((s, e) => s + e.amount, 0);
    const monthItems = allMonthItems.filter((e) => !isIncome(e));
    const total = monthItems.reduce((s, e) => s + e.amount, 0);
    const balance = monthIncome - total;

    statsIncomeEl.textContent = `+${formatVND(monthIncome)}`;
    statsExpenseEl.textContent = `-${formatVND(total)}`;
    statsBalanceEl.textContent = `${balance > 0 ? '+' : ''}${formatVND(balance)}`;
    statsBalanceEl.classList.remove('income', 'expense');
    if (balance > 0) statsBalanceEl.classList.add('income');
    else if (balance < 0) statsBalanceEl.classList.add('expense');

    if (total === 0) {
      donutContainer.innerHTML = '<div style="color:var(--text-muted);padding:20px;text-align:center;">Chưa có dữ liệu chi tiêu tháng này</div>';
      categoryBreakdown.innerHTML = '';
      statsPeakDayEl.textContent = '';
      dailyChart.innerHTML = '<div style="grid-column:1/-1;color:var(--text-muted);text-align:center;align-self:center;">Chưa có giao dịch chi</div>';
      renderAiInsightCard();
      return;
    }

    const byCat = {};
    for (const item of monthItems) {
      byCat[item.category] = (byCat[item.category] || 0) + item.amount;
    }

    const sortedCats = Object.entries(byCat)
      .map(([id, sum]) => ({ ...getCategory(id, 'expense'), sum }))
      .sort((a, b) => b.sum - a.sum);

    const size = 186;
    const stroke = 24;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const circles = sortedCats
      .map((cat) => {
        const frac = cat.sum / total;
        const dash = frac * circumference;
        const svg = `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${cat.color}" stroke-width="${stroke}" stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})" />`;
        offset += dash;
        return svg;
      })
      .join('');

    donutContainer.innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        ${circles}
        <text x="50%" y="47%" text-anchor="middle" fill="var(--text-muted)" font-size="11">Tổng chi</text>
        <text x="50%" y="59%" text-anchor="middle" fill="var(--text)" font-size="14" font-weight="700">${formatVND(total)}</text>
      </svg>
    `;

    categoryBreakdown.innerHTML = sortedCats
      .map((cat) => {
        const pct = ((cat.sum / total) * 100).toFixed(1);
        return `
          <div class="breakdown-row">
            <div class="breakdown-item">
              <span class="breakdown-dot" style="background:${cat.color}"></span>
              <span class="breakdown-name">${cat.emoji} ${cat.name}</span>
              <span class="breakdown-pct">${pct}%</span>
              <span class="breakdown-val">${formatVND(cat.sum)}</span>
            </div>
            <div class="cat-bar-track">
              <div class="cat-bar-fill" style="width:${pct}%; background:${cat.color}"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const dailyTotals = Array.from({ length: daysInMonth }, () => 0);
    for (const item of monthItems) {
      const day = Number(item.date.split('-')[2]);
      if (day >= 1 && day <= daysInMonth) dailyTotals[day - 1] += item.amount;
    }
    const maxVal = Math.max(...dailyTotals, 0);
    const maxDay = Math.max(maxVal, 1);
    const peakIdx = dailyTotals.indexOf(maxVal);
    statsPeakDayEl.textContent = maxVal > 0 ? `Cao nhất: Ngày ${peakIdx + 1} (${formatVND(maxVal)})` : '';

    dailyChart.style.setProperty('--days', String(daysInMonth));
    dailyChart.innerHTML = dailyTotals
      .map((val, idx) => {
        const dayNum = idx + 1;
        const h = Math.round((val / maxDay) * 115);
        const isPeak = maxVal > 0 && val === maxVal;
        const showLabel = dayNum === 1 || (dayNum % 5 === 0 && dayNum < daysInMonth - 1) || dayNum === daysInMonth;
        return `
          <div class="bar-col" title="Ngày ${dayNum}: ${formatVND(val)}">
            <div class="bar-fill ${isPeak ? 'peak' : ''}" style="height:${val > 0 ? Math.max(h, 4) : 2}px; opacity:${val > 0 ? 1 : 0.18}"></div>
            <span class="bar-label">${showLabel ? dayNum : ''}</span>
          </div>
        `;
      })
      .join('');

    renderAiInsightCard();
  }

  function getMonthKey() {
    return `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  }

  function formatAiTextToHtml(text) {
    return String(text || '')
      .split(/\n{2,}/)
      .map((para) => {
        const safe = escapeHtml(para.trim())
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n/g, '<br>');
        return safe ? `<p>${safe}</p>` : '';
      })
      .join('');
  }

  function renderAiInsightCard() {
    const cache = loadJSON(STORAGE_KEYS.AI_INSIGHTS, {});
    const cachedText = cache[getMonthKey()];
    if (cachedText) {
      aiInsightContent.innerHTML = formatAiTextToHtml(cachedText);
      aiInsightContent.classList.remove('hidden');
      reanalyzeAiBtn.classList.remove('hidden');
      analyzeAiBtn.classList.add('hidden');
    } else {
      aiInsightContent.innerHTML = '';
      aiInsightContent.classList.add('hidden');
      reanalyzeAiBtn.classList.add('hidden');
      analyzeAiBtn.classList.remove('hidden');
    }
  }

  async function runAiAnalysis() {
    const apiKey = (localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || '').trim();
    if (!apiKey) {
      showToast('Chưa có API Key! Vào Cài đặt (⚙️) để nhập key nhé.');
      return;
    }

    const allMonthItems = getMonthItems();
    const monthIncome = allMonthItems.filter((e) => isIncome(e)).reduce((s, e) => s + e.amount, 0);
    const expenseItems = allMonthItems.filter((e) => !isIncome(e));
    const monthExpense = expenseItems.reduce((s, e) => s + e.amount, 0);

    if (expenseItems.length === 0 && monthIncome === 0) {
      showToast('Tháng này chưa có giao dịch nào để phân tích.');
      return;
    }

    const today = new Date();
    const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysElapsed = isCurrentMonth ? today.getDate() : daysInMonth;
    const daysLeft = isCurrentMonth ? Math.max(daysInMonth - today.getDate() + 1, 1) : 0;
    const avgPerDay = Math.round(monthExpense / Math.max(daysElapsed, 1));

    const byCat = {};
    for (const item of expenseItems) {
      const catName = getCategory(item.category, 'expense').name;
      byCat[catName] = (byCat[catName] || 0) + item.amount;
    }
    const catSummary = Object.entries(byCat)
      .sort((a, b) => b[1] - a[1])
      .map(([name, sum]) => `- ${name}: ${formatVND(sum)}`)
      .join('\n');

    const top5 = expenseItems
      .slice()
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map((e, i) => `${i + 1}. ${formatVND(e.amount)} (${getCategory(e.category, 'expense').name}${e.note ? ` - ${e.note}` : ''}, ngày ${e.date})`)
      .join('\n');

    const prompt = `Bạn là một người bạn thân thẳng thắn, hài hước của một sinh viên Việt Nam. Hãy đọc dữ liệu chi tiêu tháng ${viewMonth + 1}/${viewYear} dưới đây và nhận xét thật ngắn gọn, thực tế:

- Tổng tiền vào (Thu): ${formatVND(monthIncome)}
- Tổng đã chi: ${formatVND(monthExpense)}
- Trung bình mỗi ngày: ${formatVND(avgPerDay)}
- Số ngày còn lại trong tháng: ${daysLeft} ngày
- Chi tiết theo danh mục:
${catSummary || 'Chưa có'}
- Top 5 khoản chi lớn nhất:
${top5 || 'Chưa có'}

Hãy trả lời gọn gàng bằng tiếng Việt, chia đúng 3 mục sau (dùng **in đậm** tiêu đề):
1. **Bắt bệnh đốt tiền:** chỉ thẳng danh mục/thói quen ngốn tiền nhất kèm con số cụ thể.
2. **Dự báo cuối tháng:** đánh giá tốc độ tiêu hiện tại cuối tháng an toàn hay sắp thiếu tiền.
3. **Gợi ý thực tế:** 2-3 mẹo cắt giảm áp dụng được ngay.`;

    analyzeAiBtn.disabled = true;
    reanalyzeAiBtn.disabled = true;
    const prevBtnText = analyzeAiBtn.textContent;
    analyzeAiBtn.textContent = '⏳ AI đang phân tích...';
    reanalyzeAiBtn.textContent = '⏳ Đang phân tích...';

    try {
      const reply = (await callGemini(apiKey, [{ text: prompt }])).trim();
      if (!reply) throw new Error('AI không trả về nội dung.');

      const cache = loadJSON(STORAGE_KEYS.AI_INSIGHTS, {});
      cache[getMonthKey()] = reply;
      localStorage.setItem(STORAGE_KEYS.AI_INSIGHTS, JSON.stringify(cache));
      renderAiInsightCard();
      showToast('Đã xong phân tích tháng!');
    } catch (err) {
      showToast(err?.message || 'Lỗi khi gọi AI phân tích');
    } finally {
      analyzeAiBtn.disabled = false;
      reanalyzeAiBtn.disabled = false;
      analyzeAiBtn.textContent = prevBtnText;
      reanalyzeAiBtn.textContent = '🔄 Phân tích lại';
    }
  }

  analyzeAiBtn.addEventListener('click', runAiAnalysis);
  reanalyzeAiBtn.addEventListener('click', runAiAnalysis);

  function renderAll() {
    renderHome();
    renderStats();
  }

  const QUICK_INCOME_RULES = [
    { keywords: ['bố cho'], category: 'dad' },
    { keywords: ['mẹ cho'], category: 'mom' },
    { keywords: ['lương', 'thưởng'], category: 'work' },
    { keywords: ['tiền vào', 'nhận tiền', 'hoàn tiền', 'trả nợ'], category: 'gift' },
  ];

  const QUICK_EXPENSE_RULES = [
    { category: 'food', keywords: ['đồ ăn', 'trà sữa', 'ăn', 'cơm', 'phở', 'bún', 'mì', 'bánh', 'lẩu', 'nướng'] },
    { category: 'coffee', keywords: ['cà phê', 'phúc long', 'highlands', 'cafe', 'cf'] },
    { category: 'transport', keywords: ['xanh sm', 'gửi xe', 'vé xe', 'xăng', 'grab', 'taxi', 'be'] },
    { category: 'entertain', keywords: ['karaoke', 'bi-a', 'net', 'game', 'phim', 'rạp'] },
    { category: 'bills', keywords: ['điện', 'nước', 'mạng', 'wifi', 'nhà', 'shopee', 'lazada', 'tiktok'] },
    { category: 'health', keywords: ['nha khoa', 'thuốc', 'khám', 'bệnh', 'gym'] },
    { category: 'shopping', keywords: ['quần', 'áo', 'giày', 'dép', 'đồ'] },
  ];

  function hasKeyword(lowerText, keyword) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'u').test(lowerText);
  }

  /**
   * Parse a 1-line Vietnamese quick entry like "ăn phở 40k" or "bố cho 5tr320".
   * Pure JS, no external API.
   */
  function parseQuickEntry(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return null;

    let amount = 0;
    let remaining = text;

    const millionMatch = remaining.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(?:tr|m)(?:\s*(\d+))?(?=\s|$)/i);
    const thousandMatch = remaining.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*k(?=\s|$)/i);
    const plainNumMatch = remaining.match(/(?:^|\s)(\d{1,3}(?:[.,]\d{3})+|\d+)(?=\s|$)/);

    if (millionMatch) {
      const whole = Number(millionMatch[1].replace(',', '.'));
      const fracDigits = millionMatch[2];
      const frac = fracDigits ? Number(`0.${fracDigits}`) : 0;
      amount = Math.round((whole + frac) * 1000000);
      remaining = remaining.replace(millionMatch[0], ' ');
    } else if (thousandMatch) {
      const val = Number(thousandMatch[1].replace(',', '.'));
      amount = Math.round(val * 1000);
      remaining = remaining.replace(thousandMatch[0], ' ');
    } else if (plainNumMatch) {
      amount = parseDigits(plainNumMatch[1]);
      remaining = remaining.replace(plainNumMatch[0], ' ');
    }

    const note = remaining.replace(/\s+/g, ' ').trim();
    const lower = text.toLowerCase();

    let type = 'expense';
    let category = 'other';

    const incomeRule = QUICK_INCOME_RULES.find((r) => r.keywords.some((kw) => hasKeyword(lower, kw)));
    if (incomeRule) {
      type = 'income';
      category = incomeRule.category;
    } else {
      const expRule = QUICK_EXPENSE_RULES.find((r) => r.keywords.some((kw) => hasKeyword(lower, kw)));
      if (expRule) category = expRule.category;
    }

    return { type, category, amount, note };
  }

  function applyQuickEntryToForm(text) {
    const parsed = parseQuickEntry(text);
    if (!parsed) return;
    selectedCategory = parsed.category;
    setTxType(parsed.type);
    txAmountInput.value = parsed.amount > 0 ? parsed.amount.toLocaleString('vi-VN') : '';
    txNoteInput.value = parsed.note;
  }

  quickEntryInput.addEventListener('input', () => {
    applyQuickEntryToForm(quickEntryInput.value);
  });

  quickEntryInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyQuickEntryToForm(quickEntryInput.value);
    }
  });

  function openAddModal() {
    txIdInput.value = '';
    quickEntryInput.value = '';
    txAmountInput.value = '';
    txDateInput.value = toISODate(new Date());
    txNoteInput.value = '';
    selectedCategory = EXPENSE_CATEGORIES[0].id;
    setTxType('expense');
    modalTitle.textContent = 'Thêm giao dịch';
    deleteTxBtn.classList.add('hidden');
    txModal.classList.remove('hidden');
    setTimeout(() => quickEntryInput.focus(), 50);
  }

  function openEditModal(id) {
    const item = expenses.find((e) => e.id === id);
    if (!item) return;
    txIdInput.value = item.id;
    quickEntryInput.value = '';
    txAmountInput.value = item.amount.toLocaleString('vi-VN');
    txDateInput.value = item.date;
    txNoteInput.value = item.note || '';
    selectedCategory = item.category;
    setTxType(item.type || 'expense');
    modalTitle.textContent = 'Sửa giao dịch';
    deleteTxBtn.classList.remove('hidden');
    txModal.classList.remove('hidden');
  }

  function closeModal() {
    txModal.classList.add('hidden');
  }

  $('openAddBtn').addEventListener('click', openAddModal);
  $('closeModalBtn').addEventListener('click', closeModal);
  txModal.addEventListener('click', (e) => {
    if (e.target === txModal) closeModal();
  });

  function attachAmountFormatter(input) {
    input.addEventListener('input', () => {
      const digits = parseDigits(input.value);
      input.value = digits > 0 ? digits.toLocaleString('vi-VN') : '';
    });
  }
  attachAmountFormatter(txAmountInput);
  attachAmountFormatter(budgetInput);

  document.querySelectorAll('.chip[data-add]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const current = parseDigits(txAmountInput.value);
      const next = current + Number(chip.dataset.add);
      txAmountInput.value = next.toLocaleString('vi-VN');
    });
  });

  txForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseDigits(txAmountInput.value);
    if (amount <= 0) {
      showToast('Vui lòng nhập số tiền hợp lệ');
      return;
    }

    const id = txIdInput.value;
    const date = txDateInput.value || toISODate(new Date());
    const note = txNoteInput.value.trim();

    if (id) {
      const idx = expenses.findIndex((item) => item.id === id);
      if (idx !== -1) {
        expenses[idx] = { ...expenses[idx], type: txType, amount, category: selectedCategory, date, note };
      }
      showToast('Đã cập nhật giao dịch');
    } else {
      expenses.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: txType,
        amount,
        category: selectedCategory,
        date,
        note,
        createdAt: Date.now(),
      });
      showToast(txType === 'income' ? 'Đã lưu tiền vào' : 'Đã lưu chi tiêu');
    }

    const [y, m] = date.split('-').map(Number);
    viewYear = y;
    viewMonth = m - 1;

    saveExpenses();
    renderAll();
    closeModal();
  });

  deleteTxBtn.addEventListener('click', () => {
    const id = txIdInput.value;
    if (!id) return;
    expenses = expenses.filter((e) => e.id !== id);
    saveExpenses();
    renderAll();
    closeModal();
    showToast('Đã xóa giao dịch');
  });

  $('prevMonthBtn').addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderAll();
  });

  $('nextMonthBtn').addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderAll();
  });

  searchInput.addEventListener('input', renderHome);

  function switchTab(tab) {
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-view').forEach((v) => v.classList.remove('active'));
    $(`view-${tab}`).classList.add('active');
    if (tab === 'stats') renderStats();
  }

  document.querySelectorAll('.nav-item[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  function openSettingsModal() {
    settingsModal.classList.remove('hidden');
    openSettingsBtn.classList.add('active');
  }

  function closeSettingsModal() {
    settingsModal.classList.add('hidden');
    openSettingsBtn.classList.remove('active');
  }

  openSettingsBtn.addEventListener('click', openSettingsModal);
  $('closeSettingsBtn').addEventListener('click', closeSettingsModal);
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettingsModal();
  });

  currentMonthLabel.addEventListener('click', () => {
    const today = new Date();
    viewYear = today.getFullYear();
    viewMonth = today.getMonth();
    renderAll();
    showToast('Đã về tháng hiện tại');
  });

  if (budget > 0) budgetInput.value = budget.toLocaleString('vi-VN');
  $('saveBudgetBtn').addEventListener('click', () => {
    budget = parseDigits(budgetInput.value);
    localStorage.setItem(STORAGE_KEYS.BUDGET, String(budget));
    renderHome();
    showToast(budget > 0 ? 'Đã lưu ngân sách tháng' : 'Đã tắt ngân sách');
  });

  // Gemini API Key Settings
  geminiKeyInput.value = localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || '';
  toggleGeminiKeyBtn.addEventListener('click', () => {
    const isHidden = geminiKeyInput.type === 'password';
    geminiKeyInput.type = isHidden ? 'text' : 'password';
    toggleGeminiKeyBtn.textContent = isHidden ? '🙈' : '👁️';
  });

  saveGeminiKeyBtn.addEventListener('click', () => {
    const key = geminiKeyInput.value.trim();
    if (key) {
      localStorage.setItem(STORAGE_KEYS.GEMINI_KEY, key);
      showToast('Đã lưu Gemini API Key');
    } else {
      localStorage.removeItem(STORAGE_KEYS.GEMINI_KEY);
      showToast('Đã xóa Gemini API Key');
    }
  });

  // Compress/resize image via HTML5 Canvas (maxWidth=1024, JPEG quality=0.8)
  function compressImageToBase64(file, maxWidth = 1024, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl.split(',')[1]);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Không thể đọc file ảnh'));
      };
      img.src = url;
    });
  }

  function matchCategoryByName(name, type) {
    const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const norm = String(name || '').trim().toLowerCase();
    const found = list.find((c) => c.name.toLowerCase() === norm) ||
      list.find((c) => norm.includes(c.name.toLowerCase()));
    return found ? found.id : list[list.length - 1].id;
  }

  async function callGemini(apiKey, parts) {
    const candidates = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite', 'gemini-1.5-flash'];
    const tryModel = async (modelName) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }] }),
      });
    };

    let res = null;
    for (const model of candidates) {
      res = await tryModel(model);
      if (res.status !== 404) break;
    }

    if (res && res.status === 404) {
      const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if (listRes.ok) {
        const listData = await listRes.json().catch(() => ({}));
        const available = (listData.models || []).filter((m) =>
          Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent')
        );
        const preferred = available.find((m) => /flash/i.test(m.name)) || available[0];
        if (preferred?.name) {
          const modelId = preferred.name.replace(/^models\//, '');
          res = await tryModel(modelId);
        }
      }
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const msg = errBody?.error?.message || '';
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        throw new Error('Gemini API Key không hợp lệ hoặc chưa được cấp quyền.');
      }
      if (res.status === 404) {
        throw new Error('Không tìm thấy model Gemini khả dụng cho API Key này.');
      }
      if (res.status === 429) {
        throw new Error('API Key đã hết hạn mức miễn phí (429). Vui lòng thử lại sau.');
      }
      throw new Error(msg || `Lỗi Gemini API (${res.status})`);
    }

    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  async function scanReceiptWithGemini(base64Image, apiKey) {
    const todayIso = toISODate(new Date());
    const prompt = `Bạn là trợ lý trích xuất hóa đơn và ảnh chuyển khoản ngân hàng Việt Nam.
Hãy đọc ảnh và trả về DUY NHẤT một đối tượng JSON thuần (không giải thích thêm) gồm đúng 5 trường sau:
- "type": "expense" (khoản chi / thanh toán / mua hàng) hoặc "income" (nhận tiền chuyển khoản / tiền vào).
- "amount": số tiền dạng số nguyên VNĐ (ví dụ 45000).
- "category": chọn 1 tên chính xác trong danh sách: nếu type="expense" chọn trong ["Ăn uống", "Di chuyển", "Mua sắm", "Hóa đơn", "Giải trí", "Sức khỏe", "Cà phê", "Khác"]; nếu type="income" chọn trong ["Bố cho", "Mẹ / Gia đình", "Làm thêm", "Khác"].
- "note": tóm tắt ngắn nội dung giao dịch / tên quán / người nhận (tối đa 5-6 từ).
- "date": ngày trên hóa đơn theo định dạng "YYYY-MM-DD" (nếu không thấy hoặc không rõ ngày thì dùng "${todayIso}").`;

    const rawText = await callGemini(apiKey, [
      { text: prompt },
      { inline_data: { mime_type: 'image/jpeg', data: base64Image } },
    ]);
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new Error('Không đọc được dữ liệu JSON từ hóa đơn. Thử ảnh rõ hơn nhé.');
    }
    return parsed;
  }

  scanBillLabel.addEventListener('click', (e) => {
    const apiKey = (localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || '').trim();
    if (!apiKey) {
      e.preventDefault();
      showToast('Chưa có API Key! Vào Cài đặt (⚙️) để dán key nhé.');
    }
  });

  scanBillInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const apiKey = (localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || '').trim();
    if (!apiKey) {
      showToast('Chưa có API Key! Vào Cài đặt (⚙️) để dán key nhé.');
      return;
    }

    scanBillLabel.classList.add('loading');
    scanBillText.textContent = '⏳ Đang đọc hóa đơn...';
    saveTxBtn.disabled = true;
    scanBillInput.disabled = true;

    try {
      const base64 = await compressImageToBase64(file, 1024, 0.8);
      const result = await scanReceiptWithGemini(base64, apiKey);

      const type = result.type === 'income' ? 'income' : 'expense';
      const amount = Math.round(Number(result.amount) || 0);
      selectedCategory = matchCategoryByName(result.category, type);
      setTxType(type);

      if (amount > 0) {
        txAmountInput.value = amount.toLocaleString('vi-VN');
      }
      if (typeof result.note === 'string' && result.note.trim()) {
        txNoteInput.value = result.note.trim().slice(0, 60);
      }
      if (typeof result.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(result.date)) {
        txDateInput.value = result.date;
      }

      showToast('Đã trích xuất hóa đơn! Kiểm tra rồi bấm Lưu');
    } catch (err) {
      showToast(err?.message || 'Lỗi khi quét hóa đơn');
    } finally {
      scanBillLabel.classList.remove('loading');
      scanBillText.textContent = '📷 Quét bill / Ảnh chuyển khoản';
      saveTxBtn.disabled = false;
      scanBillInput.disabled = false;
    }
  });

  $('exportCsvBtn').addEventListener('click', () => {
    if (expenses.length === 0) {
      showToast('Chưa có dữ liệu để xuất');
      return;
    }
    const header = ['Ngày', 'Loại (Chi/Thu)', 'Danh mục', 'Số tiền', 'Ghi chú'];
    const rows = expenses
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => [
        e.date,
        isIncome(e) ? 'Thu' : 'Chi',
        getCategory(e.category, e.type).name,
        e.amount,
        `"${(e.note || '').replace(/"/g, '""')}"`,
      ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadFile(csv, `chitieu_report_${toISODate(new Date())}.csv`, 'text/csv;charset=utf-8;');
    showToast('Đã xuất báo cáo Excel (.csv)');
  });

  $('exportJsonBtn').addEventListener('click', () => {
    const payload = JSON.stringify({ expenses, budget, exportedAt: new Date().toISOString() }, null, 2);
    downloadFile(payload, `chitieu_backup_${toISODate(new Date())}.json`, 'application/json');
    showToast('Đã tải file sao lưu (.json)');
  });

  $('importJsonInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        const importedExpenses = Array.isArray(data) ? data : data.expenses;
        if (!Array.isArray(importedExpenses)) {
          showToast('File sao lưu không đúng định dạng');
          return;
        }
        const isValid = importedExpenses.every(
          (item) => item && typeof item.amount === 'number' && typeof item.date === 'string'
        );
        if (!isValid) {
          showToast('Dữ liệu trong file sao lưu không hợp lệ');
          return;
        }
        if (!confirm(`Khôi phục ${importedExpenses.length} giao dịch từ file? Dữ liệu hiện tại sẽ bị ghi đè.`)) {
          return;
        }
        expenses = importedExpenses;
        saveExpenses();
        if (!Array.isArray(data) && typeof data.budget === 'number') {
          budget = data.budget;
          localStorage.setItem(STORAGE_KEYS.BUDGET, String(budget));
          budgetInput.value = budget > 0 ? budget.toLocaleString('vi-VN') : '';
        }
        renderAll();
        closeSettingsModal();
        showToast('Khôi phục dữ liệu thành công');
      } catch {
        showToast('File sao lưu không hợp lệ');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  $('clearAllBtn').addEventListener('click', () => {
    if (!confirm('Bạn chắc chắn muốn xóa toàn bộ giao dịch?')) return;
    expenses = [];
    saveExpenses();
    renderAll();
    showToast('Đã xóa toàn bộ dữ liệu');
  });

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) renderAll();
  });

  function handleQuickUrlParam() {
    if (!window.location.search) return;
    const params = new URLSearchParams(window.location.search);
    const rawQuick = params.get('quick');
    if (rawQuick === null) return;

    window.history.replaceState({}, '', window.location.pathname);

    const quickText = rawQuick.trim();
    if (!quickText) return;

    const parsed = parseQuickEntry(quickText);
    if (parsed && parsed.amount > 0) {
      const today = new Date();
      const newId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newItem = {
        id: newId,
        type: parsed.type,
        amount: parsed.amount,
        category: parsed.category,
        date: toISODate(today),
        note: parsed.note,
        createdAt: Date.now(),
      };

      expenses.push(newItem);
      viewYear = today.getFullYear();
      viewMonth = today.getMonth();
      saveExpenses();
      renderAll();

      const catName = getCategory(newItem.category, newItem.type).name;
      const sign = newItem.type === 'income' ? '+' : '-';
      const notePrefix = newItem.note ? `${newItem.note} ` : '';
      showQuickActionToast(
        `Đã lưu nhanh: ${notePrefix}${sign}${formatVND(newItem.amount)} (${catName})`,
        () => {
          expenses = expenses.filter((e) => e.id !== newId);
          saveExpenses();
          renderAll();
          showToast('Đã hoàn tác giao dịch');
        },
        () => openEditModal(newId)
      );
    } else {
      openAddModal();
      quickEntryInput.value = quickText;
      applyQuickEntryToForm(quickText);
      setTimeout(() => txAmountInput.focus(), 60);
      showToast('Chưa nhận diện được số tiền, vui lòng kiểm tra lại');
    }
  }

  initTheme();
  renderFilterPills();
  renderAll();
  handleQuickUrlParam();
})();
