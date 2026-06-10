/**
 * VORTEX IQ - SALES KPI DASHBOARD ENGINE
 * High-performance, interactive analytical sales dashboard.
 */

// --- CONFIGURATION & GLOBAL CONSTANTS ---
const REGIONS = ['North America', 'Europe', 'APAC', 'LATAM'];
const CATEGORIES = ['Enterprise SaaS', 'Professional Services', 'Hardware Integrations', 'Cloud Consulting'];
const REPS = [
  { name: 'Sarah Connor', avatar: 'SC', region: 'North America', color: '#8b5cf6' },
  { name: 'Luke Skywalker', avatar: 'LS', region: 'APAC', color: '#0ea5e9' },
  { name: 'Tony Stark', avatar: 'TS', region: 'North America', color: '#ec4899' },
  { name: 'Bruce Wayne', avatar: 'BW', region: 'Europe', color: '#f59e0b' },
  { name: 'Diana Prince', avatar: 'DP', region: 'Europe', color: '#10b981' },
  { name: 'Clark Kent', avatar: 'CK', region: 'LATAM', color: '#ef4444' }
];

const CUSTOMERS = [
  'Stark Industries', 'Wayne Enterprises', 'Acme Corp', 'Umbrella Corp', 'Cyberdyne Systems',
  'Oscorp', 'Tyrell Corp', 'Hooli', 'Initech', 'Globex', 'Soylent Corp', 'Aperture Science',
  'LexCorp', 'Gekko & Co', 'Vandelay Industries', 'Dunder Mifflin', 'Sterling Cooper', 'Halcyon'
];

// --- APP STATE ---
const state = {
  allTransactions: [],
  filteredTransactions: [],
  dateRange: '30d',      // 'today' | '7d' | '30d' | 'ytd'
  filterRegion: 'all',
  filterCategory: 'all',
  filterStatus: 'all',   // 'all' | 'Completed' | 'Pending' | 'Cancelled'
  searchQuery: '',
  currentPage: 1,
  pageSize: 10,
  sortColumn: 'date',
  sortOrder: 'desc',
  charts: {}
};

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  lucide.createIcons();

  // Update date/time
  updateSystemClock();
  setInterval(updateSystemClock, 60000);

  // Generate Mock Data
  generateMockData();

  // Setup Event Listeners
  setupEventListeners();

  // Render Dashboard
  renderDashboard();

  // Global keybind for search (⌘K / Ctrl+K)
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('global-search').focus();
    }
  });
});

// --- DATA SIMULATION ENGINE ---
function generateMockData() {
  const transactions = [];
  const today = new Date();
  
  // Set time-frame: 12 months back
  const startDate = new Date();
  startDate.setMonth(today.getMonth() - 12);
  
  const totalDays = 365;
  const targetRecords = 450;
  
  for (let i = 0; i < targetRecords; i++) {
    // Distribute transactions across days (with weekend dips and seasonal peaks)
    const randomDayOffset = Math.floor(Math.random() * totalDays);
    const txDate = new Date(startDate.getTime());
    txDate.setDate(txDate.getDate() + randomDayOffset);
    
    // Skip some transactions on weekends to make data look authentic
    const isWeekend = txDate.getDay() === 0 || txDate.getDay() === 6;
    if (isWeekend && Math.random() > 0.4) {
      continue;
    }
    
    // Choose representative
    const rep = REPS[Math.floor(Math.random() * REPS.length)];
    
    // Category distribution
    const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    
    // Amount ranges based on Category to make data logical
    let amount = 0;
    if (category === 'Enterprise SaaS') {
      amount = Math.floor(Math.random() * 18000) + 5000; // $5k - $23k
    } else if (category === 'Professional Services') {
      amount = Math.floor(Math.random() * 8000) + 2000;  // $2k - $10k
    } else if (category === 'Hardware Integrations') {
      amount = Math.floor(Math.random() * 15000) + 4000; // $4k - $19k
    } else { // Cloud Consulting
      amount = Math.floor(Math.random() * 6000) + 1500;  // $1.5k - $7.5k
    }
    
    // Status probability: Completed (72%), Pending (18%), Cancelled (10%)
    const statusRand = Math.random();
    let status = 'Completed';
    if (statusRand > 0.72 && statusRand <= 0.90) {
      status = 'Pending';
    } else if (statusRand > 0.90) {
      status = 'Cancelled';
    }
    
    // Account name
    const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)] + ' ' + (Math.random() > 0.6 ? 'HQ' : 'Corp');
    
    const id = `VTX-${1000 + i}`;
    
    transactions.push({
      id,
      date: txDate,
      customer,
      category,
      rep: rep.name,
      repAvatar: rep.avatar,
      repColor: rep.color,
      region: rep.region,
      amount,
      status
    });
  }

  // Sort generated data by date descending initially
  state.allTransactions = transactions.sort((a, b) => b.date - a.date);
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
  // Sidebar toggling (Mobile Drawer)
  const sidebar = document.getElementById('app-sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('mobile-open');
    });
  }

  // Close mobile sidebar on layout click
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 992 && sidebar.classList.contains('mobile-open')) {
      if (!sidebar.contains(e.target) && e.target !== sidebarToggle) {
        sidebar.classList.remove('mobile-open');
      }
    }
  });

  // Sidebar link clicks (Visual active state)
  const navItems = document.querySelectorAll('.sidebar-nav li');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      showToast('Navigation', `Switched to ${item.querySelector('span').innerText} workspace`, 'info');
    });
  });

  // Date Range Presets
  const presetButtons = document.querySelectorAll('#date-range-presets .preset-btn');
  presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      presetButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.dateRange = btn.getAttribute('data-range');
      state.currentPage = 1;
      renderDashboard();
      showToast('Date Period Updated', `Showing data for the selected period`, 'success');
    });
  });

  // Region and Category Dropdown filters
  document.getElementById('filter-region').addEventListener('change', (e) => {
    state.filterRegion = e.target.value;
    state.currentPage = 1;
    renderDashboard();
  });

  document.getElementById('filter-category').addEventListener('change', (e) => {
    state.filterCategory = e.target.value;
    state.currentPage = 1;
    renderDashboard();
  });

  // Status Filters (Table Header)
  const statusFilters = document.querySelectorAll('#table-status-filters .status-filter-btn');
  statusFilters.forEach(btn => {
    btn.addEventListener('click', () => {
      statusFilters.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filterStatus = btn.getAttribute('data-status');
      state.currentPage = 1;
      renderDashboard();
    });
  });

  // Global Text Search
  const searchInput = document.getElementById('global-search');
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.toLowerCase().trim();
    state.currentPage = 1;
    renderDashboard();
  });

  // Refresh Button
  document.getElementById('refresh-data-btn').addEventListener('click', () => {
    renderDashboard();
    showToast('Data Synced', 'Successfully refreshed current dataset', 'success');
  });

  // Regenerate Data Button
  document.getElementById('regenerate-data-btn').addEventListener('click', () => {
    generateMockData();
    state.currentPage = 1;
    renderDashboard();
    showToast('Simulation Complete', 'Generated fresh dataset of transactions', 'info');
  });

  // Export Trigger & Dropdown Menu
  const exportTrigger = document.getElementById('export-trigger');
  const exportMenu = document.getElementById('export-menu-dropdown');
  
  exportTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    exportMenu.classList.toggle('show');
  });

  document.addEventListener('click', () => {
    exportMenu.classList.remove('show');
  });

  document.getElementById('export-csv-btn').addEventListener('click', () => {
    exportToCSV();
  });

  document.getElementById('export-json-btn').addEventListener('click', () => {
    exportToJSON();
  });

  // Sorting columns in table
  const sortableHeaders = document.querySelectorAll('#transactions-table th.sortable');
  sortableHeaders.forEach(th => {
    th.addEventListener('click', () => {
      const col = th.getAttribute('data-sort');
      if (state.sortColumn === col) {
        state.sortOrder = state.sortOrder === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortColumn = col;
        state.sortOrder = 'desc'; // Default to desc on first click
      }
      
      // Update visual icons
      sortableHeaders.forEach(header => {
        const icon = header.querySelector('.sort-icon');
        if (icon) icon.className = 'sort-icon lucide-chevrons-up-down';
      });
      
      const currentIcon = th.querySelector('.sort-icon');
      if (currentIcon) {
        currentIcon.className = `sort-icon lucide-chevron-${state.sortOrder === 'asc' ? 'up' : 'down'}`;
      }
      
      renderDashboard(true); // render only dashboard data layers
    });
  });

  // Pagination clicks
  document.getElementById('prev-page-btn').addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderTransactionsTable();
    }
  });

  document.getElementById('next-page-btn').addEventListener('click', () => {
    const totalPages = Math.ceil(state.filteredTransactions.length / state.pageSize);
    if (state.currentPage < totalPages) {
      state.currentPage++;
      renderTransactionsTable();
    }
  });
}

// --- UTILITY METHODS ---
function updateSystemClock() {
  const dateEl = document.getElementById('current-date-time');
  if (dateEl) {
    const now = new Date();
    const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    dateEl.innerHTML = `<span class="pulse-dot"></span> System Live // ${now.toLocaleDateString('en-US', options)}`;
  }
}

function formatCurrency(val) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(val);
}

function formatPercent(val) {
  return `${val > 0 ? '+' : ''}${val.toFixed(1)}%`;
}

function formatDate(dateObj) {
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });
}

function getDateRangeBounds(preset) {
  const end = new Date();
  // Ensure end includes full day
  end.setHours(23, 59, 59, 999);
  
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  if (preset === 'today') {
    // start is already today
  } else if (preset === '7d') {
    start.setDate(end.getDate() - 7);
  } else if (preset === '30d') {
    start.setDate(end.getDate() - 30);
  } else if (preset === 'ytd') {
    start.setMonth(0, 1); // Jan 1st
  }
  
  return { start, end };
}

// --- FILTERING & COMPILING STATE ---
function compileFilteredData() {
  const bounds = getDateRangeBounds(state.dateRange);
  
  state.filteredTransactions = state.allTransactions.filter(item => {
    // 1. Date filter
    const dateMatch = item.date >= bounds.start && item.date <= bounds.end;
    if (!dateMatch) return false;
    
    // 2. Region filter
    if (state.filterRegion !== 'all' && item.region !== state.filterRegion) return false;
    
    // 3. Category filter
    if (state.filterCategory !== 'all' && item.category !== state.filterCategory) return false;
    
    // 4. Status filter
    if (state.filterStatus !== 'all' && item.status !== state.filterStatus) return false;
    
    // 5. Search Text Query
    if (state.searchQuery) {
      const matchText = `${item.id} ${item.customer} ${item.rep} ${item.category} ${item.region}`.toLowerCase();
      if (!matchText.includes(state.searchQuery)) return false;
    }
    
    return true;
  });
}

// --- CORE RENDERING PIPELINE ---
function renderDashboard(tableOnly = false) {
  // Compile current dataset based on filters
  compileFilteredData();
  
  // Sort dataset
  sortTransactions();

  if (tableOnly) {
    renderTransactionsTable();
    return;
  }

  // Calculate Metrics and Trends
  const metrics = calculateMetrics();
  
  // Update KPI card numbers and trends in UI
  updateKPICardsUI(metrics);

  // Draw sparkline canvas metrics
  renderSparklines();

  // Render Charts
  renderCharts();

  // Render Leaderboard
  renderLeaderboard();

  // Render Transactions table
  renderTransactionsTable();
}

// --- SORTING ALGORITHM ---
function sortTransactions() {
  state.filteredTransactions.sort((a, b) => {
    let valA = a[state.sortColumn];
    let valB = b[state.sortColumn];

    // Handles case-insensitive string sorting
    if (typeof valA === 'string') {
      valA = valA.toLowerCase();
      valB = valB.toLowerCase();
    }
    
    if (valA < valB) return state.sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return state.sortOrder === 'asc' ? 1 : -1;
    return 0;
  });
}

// --- KPI CALCULATIONS ---
function calculateMetrics() {
  const currentBounds = getDateRangeBounds(state.dateRange);
  
  // Calculate size of interval for previous comparison bounds
  const durationMs = currentBounds.end.getTime() - currentBounds.start.getTime();
  const compStart = new Date(currentBounds.start.getTime() - durationMs);
  const compEnd = new Date(currentBounds.end.getTime() - durationMs);

  // Filter raw data for primary and comparison periods
  const currentSet = state.allTransactions.filter(item => {
    if (item.date < currentBounds.start || item.date > currentBounds.end) return false;
    if (state.filterRegion !== 'all' && item.region !== state.filterRegion) return false;
    if (state.filterCategory !== 'all' && item.category !== state.filterCategory) return false;
    return true;
  });

  const comparisonSet = state.allTransactions.filter(item => {
    if (item.date < compStart || item.date > compEnd) return false;
    if (state.filterRegion !== 'all' && item.region !== state.filterRegion) return false;
    if (state.filterCategory !== 'all' && item.category !== state.filterCategory) return false;
    return true;
  });

  const compileStats = (set) => {
    const validTransactions = set.filter(x => x.status !== 'Cancelled');
    const revenue = validTransactions.reduce((acc, curr) => acc + curr.amount, 0);
    const deals = validTransactions.length;
    
    // Conversion rate = Completed / (Completed + Pending + Cancelled)
    const completedCount = set.filter(x => x.status === 'Completed').length;
    const totalCount = set.length;
    const conversion = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
    
    const aov = deals > 0 ? revenue / deals : 0;
    
    return { revenue, deals, conversion, aov, list: validTransactions };
  };

  const currStats = compileStats(currentSet);
  const compStats = compileStats(comparisonSet);

  const calculateGrowth = (curr, prev) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return ((curr - prev) / prev) * 100;
  };

  return {
    current: currStats,
    comparison: compStats,
    growth: {
      revenue: calculateGrowth(currStats.revenue, compStats.revenue),
      deals: calculateGrowth(currStats.deals, compStats.deals),
      conversion: currStats.conversion - compStats.conversion, // Percentage point difference
      aov: calculateGrowth(currStats.aov, compStats.aov)
    }
  };
}

// --- UPDATE KPI CARD METRICS ---
function updateKPICardsUI(metrics) {
  // Update Revenue
  document.getElementById('kpi-revenue-val').innerText = formatCurrency(metrics.current.revenue);
  updateTrendBadge('kpi-revenue-trend', metrics.growth.revenue);

  // Update Deals Count
  document.getElementById('kpi-deals-val').innerText = metrics.current.deals.toLocaleString();
  updateTrendBadge('kpi-deals-trend', metrics.growth.deals);

  // Update Conversion Rate
  document.getElementById('kpi-conversion-val').innerText = `${metrics.current.conversion.toFixed(1)}%`;
  updateTrendBadge('kpi-conversion-trend', metrics.growth.conversion, true); // percentage point

  // Update AOV
  document.getElementById('kpi-aov-val').innerText = formatCurrency(metrics.current.aov);
  updateTrendBadge('kpi-aov-trend', metrics.growth.aov);
}

function updateTrendBadge(elementId, val, diffType = false) {
  const badge = document.getElementById(elementId);
  if (!badge) return;
  
  const formatted = diffType ? `${val >= 0 ? '+' : ''}${val.toFixed(1)} pp` : formatPercent(val);
  const isUp = val >= 0;
  
  badge.className = `kpi-trend ${isUp ? 'up' : 'down'}`;
  badge.innerHTML = `
    <i data-lucide="${isUp ? 'trending-up' : 'trending-down'}" class="trend-icon"></i>
    <span>${formatted}</span>
    <span class="trend-text">vs last period</span>
  `;
  lucide.createIcons(); // Refresh inline lucide elements
}

// --- RENDER KPI MINI SPARKLINE CHARTS ---
function renderSparklines() {
  const cardNames = ['revenue', 'deals', 'conversion', 'aov'];
  const bounds = getDateRangeBounds(state.dateRange);
  
  cardNames.forEach(card => {
    const canvas = document.getElementById(`sparkline-${card}`);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Destroy previous chart if exists
    if (state.charts[`spark-${card}`]) {
      state.charts[`spark-${card}`].destroy();
    }
    
    // Segment bounds into 8 chronological buckets
    const duration = bounds.end.getTime() - bounds.start.getTime();
    const interval = duration / 8;
    const dataPoints = Array(8).fill(0);
    const countPoints = Array(8).fill(0);
    const completedCounts = Array(8).fill(0);
    
    state.allTransactions.forEach(item => {
      if (item.date < bounds.start || item.date > bounds.end) return;
      if (state.filterRegion !== 'all' && item.region !== state.filterRegion) return;
      if (state.filterCategory !== 'all' && item.category !== state.filterCategory) return;
      
      const bucketIdx = Math.min(Math.floor((item.date.getTime() - bounds.start.getTime()) / interval), 7);
      
      countPoints[bucketIdx]++;
      if (item.status === 'Completed') {
        completedCounts[bucketIdx]++;
      }
      
      if (item.status !== 'Cancelled') {
        dataPoints[bucketIdx] += item.amount;
      }
    });

    let sparkData = [];
    if (card === 'revenue') {
      sparkData = dataPoints;
    } else if (card === 'deals') {
      // closed deals count
      sparkData = countPoints;
    } else if (card === 'conversion') {
      sparkData = countPoints.map((total, idx) => total > 0 ? (completedCounts[idx] / total) * 100 : 0);
    } else if (card === 'aov') {
      sparkData = dataPoints.map((revenue, idx) => countPoints[idx] > 0 ? revenue / countPoints[idx] : 0);
    }
    
    const strokeColor = card === 'revenue' ? '#8b5cf6' : card === 'deals' ? '#0ea5e9' : card === 'conversion' ? '#10b981' : '#f59e0b';
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, strokeColor + '33');
    gradient.addColorStop(1, strokeColor + '00');

    state.charts[`spark-${card}`] = new Chart(canvas, {
      type: 'line',
      data: {
        labels: Array(8).fill(''),
        datasets: [{
          data: sparkData,
          borderColor: strokeColor,
          borderWidth: 2,
          fill: true,
          backgroundColor: gradient,
          tension: 0.45,
          pointRadius: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: { display: false },
          y: { display: false }
        }
      }
    });
  });
}

// --- MAIN CHART DRAWING ---
function renderCharts() {
  const chartType = document.getElementById('chart-type-bar').classList.contains('active') ? 'bar' : 'line';
  const bounds = getDateRangeBounds(state.dateRange);
  
  // 1. MAIN REVENUE TREND CHART
  const trendCanvas = document.getElementById('main-trend-chart');
  if (trendCanvas) {
    if (state.charts.mainTrend) {
      state.charts.mainTrend.destroy();
    }

    // Determine grouping resolution (Daily vs Monthly)
    const totalDays = Math.ceil((bounds.end - bounds.start) / (1000 * 60 * 60 * 24));
    let labels = [];
    let revenueData = [];
    let dealData = [];

    if (totalDays <= 8) {
      // Group by Day of Week
      const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      labels = Array(totalDays).fill().map((_, i) => {
        const d = new Date(bounds.start);
        d.setDate(d.getDate() + i);
        return weekdays[d.getDay()];
      });

      revenueData = Array(totalDays).fill(0);
      dealData = Array(totalDays).fill(0);

      state.filteredTransactions.forEach(item => {
        const diffDays = Math.floor((item.date - bounds.start) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < totalDays) {
          if (item.status !== 'Cancelled') {
            revenueData[diffDays] += item.amount;
            dealData[diffDays]++;
          }
        }
      });
    } else {
      // Group into 12 chronological buckets (suitable for 30d or YTD)
      const bucketCount = 12;
      const intervalMs = (bounds.end - bounds.start) / bucketCount;
      
      labels = Array(bucketCount).fill().map((_, i) => {
        const d = new Date(bounds.start.getTime() + (intervalMs * i));
        return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
      });

      revenueData = Array(bucketCount).fill(0);
      dealData = Array(bucketCount).fill(0);

      state.filteredTransactions.forEach(item => {
        const bucketIdx = Math.min(Math.floor((item.date - bounds.start) / intervalMs), bucketCount - 1);
        if (bucketIdx >= 0 && bucketIdx < bucketCount) {
          if (item.status !== 'Cancelled') {
            revenueData[bucketIdx] += item.amount;
            dealData[bucketIdx]++;
          }
        }
      });
    }

    const ctx = trendCanvas.getContext('2d');
    const pGrad = ctx.createLinearGradient(0, 0, 0, 300);
    pGrad.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
    pGrad.addColorStop(1, 'rgba(139, 92, 246, 0.0)');
    
    const lineOptions = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: { color: '#94a3b8', font: { family: 'Outfit' } }
        },
        tooltip: {
          backgroundColor: '#0f111a',
          titleColor: '#fff',
          bodyColor: '#94a3b8',
          borderColor: 'rgba(255,255,255,0.08)',
          borderWidth: 1,
          padding: 12,
          usePointStyle: true,
          bodyFont: { family: 'Outfit' }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#64748b', font: { family: 'Outfit', size: 11 } }
        },
        y: {
          grid: { color: 'rgba(255, 255, 255, 0.03)' },
          ticks: {
            color: '#64748b',
            font: { family: 'Outfit', size: 11 },
            callback: (v) => formatCurrency(v)
          }
        }
      }
    };

    // Toggle logic between Line and Bar charts
    const typeBtnLine = document.getElementById('chart-type-line');
    const typeBtnBar = document.getElementById('chart-type-bar');
    
    typeBtnLine.onclick = () => {
      typeBtnBar.classList.remove('active');
      typeBtnLine.classList.add('active');
      renderCharts();
    };

    typeBtnBar.onclick = () => {
      typeBtnLine.classList.remove('active');
      typeBtnBar.classList.add('active');
      renderCharts();
    };

    state.charts.mainTrend = new Chart(trendCanvas, {
      type: chartType,
      data: {
        labels,
        datasets: [
          {
            label: 'Revenue ($)',
            data: revenueData,
            borderColor: '#8b5cf6',
            backgroundColor: chartType === 'line' ? pGrad : 'rgba(139, 92, 246, 0.85)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            order: 2
          }
        ]
      },
      options: lineOptions
    });
  }

  // 2. CATEGORY BREAKDOWN DOUGHNUT
  const doughnutCanvas = document.getElementById('category-doughnut-chart');
  if (doughnutCanvas) {
    if (state.charts.categoryDoughnut) {
      state.charts.categoryDoughnut.destroy();
    }

    const categorySums = {};
    CATEGORIES.forEach(cat => categorySums[cat] = 0);

    state.filteredTransactions.forEach(item => {
      if (item.status !== 'Cancelled') {
        categorySums[item.category] += item.amount;
      }
    });

    state.charts.categoryDoughnut = new Chart(doughnutCanvas, {
      type: 'doughnut',
      data: {
        labels: Object.keys(categorySums),
        datasets: [{
          data: Object.values(categorySums),
          backgroundColor: ['#8b5cf6', '#0ea5e9', '#ec4899', '#f59e0b'],
          borderColor: '#0f111a',
          borderWidth: 2,
          hoverOffset: 12
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              boxWidth: 8,
              usePointStyle: true,
              color: '#94a3b8',
              font: { family: 'Outfit', size: 10 }
            }
          },
          tooltip: {
            backgroundColor: '#0f111a',
            bodyColor: '#fff',
            padding: 10,
            usePointStyle: true,
            callbacks: {
              label: (item) => ` ${item.label}: ${formatCurrency(item.raw)}`
            }
          }
        }
      }
    });
  }

  // 3. REGIONAL HORIZONTAL BAR CHART
  const regionCanvas = document.getElementById('region-bar-chart');
  if (regionCanvas) {
    if (state.charts.regionBar) {
      state.charts.regionBar.destroy();
    }

    const regionSums = {};
    REGIONS.forEach(reg => regionSums[reg] = 0);

    state.filteredTransactions.forEach(item => {
      if (item.status !== 'Cancelled') {
        regionSums[item.region === 'North America' ? 'North America' : item.region] += item.amount;
      }
    });

    state.charts.regionBar = new Chart(regionCanvas, {
      type: 'bar',
      data: {
        labels: ['North America', 'Europe', 'APAC', 'LATAM'],
        datasets: [{
          label: 'Revenue',
          data: [regionSums['North America'], regionSums['Europe'], regionSums['APAC'], regionSums['LATAM']],
          backgroundColor: ['#a855f7', '#3b82f6', '#14b8a6', '#f43f5e'],
          borderRadius: 4,
          maxBarThickness: 15
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f111a',
            callbacks: {
              label: (item) => ` Revenue: ${formatCurrency(item.raw)}`
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.02)' },
            ticks: {
              color: '#64748b',
              font: { family: 'Outfit', size: 10 },
              callback: (v) => formatCurrency(v)
            }
          },
          y: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { family: 'Outfit', size: 10 } }
          }
        }
      }
    });
  }
}

// --- RENDER LEADERS TABLE ---
function renderLeaderboard() {
  const container = document.getElementById('sales-leaderboard-container');
  if (!container) return;

  // Calculate totals per representative
  const repsData = {};
  REPS.forEach(rep => {
    repsData[rep.name] = { ...rep, revenue: 0, deals: 0 };
  });

  state.filteredTransactions.forEach(item => {
    if (item.status === 'Completed') {
      repsData[item.rep].revenue += item.amount;
      repsData[item.rep].deals++;
    }
  });

  // Convert to sorted array
  const sortedReps = Object.values(repsData).sort((a, b) => b.revenue - a.revenue);
  const maxRevenue = Math.max(...sortedReps.map(r => r.revenue), 1); // Avoid division by zero

  container.innerHTML = sortedReps.map((rep, idx) => {
    const progressPercent = (rep.revenue / maxRevenue) * 100;
    return `
      <div class="rep-item">
        <div class="rep-rank">${idx + 1}</div>
        <div class="rep-avatar" style="background: linear-gradient(135deg, ${rep.color}, rgba(255,255,255,0.2));">
          ${rep.avatar}
        </div>
        <div class="rep-details">
          <div class="rep-name-group">
            <span class="rep-name">${rep.name}</span>
            <span class="rep-metric">${formatCurrency(rep.revenue)}</span>
          </div>
          <div class="rep-bar-container">
            <div class="rep-progress-bar" style="width: ${progressPercent}%; background: ${rep.color};"></div>
          </div>
          <div class="rep-deals-count">${rep.deals} deals completed</div>
        </div>
      </div>
    `;
  }).join('');
}

// --- RENDER TRANSACTIONS DATA TABLE ---
function renderTransactionsTable() {
  const tbody = document.getElementById('transactions-table-body');
  if (!tbody) return;

  const count = state.filteredTransactions.length;
  
  if (count === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; color: var(--text-dim); padding: 30px;">
          No transactions found matching active criteria.
        </td>
      </tr>
    `;
    document.getElementById('table-pagination-info').innerText = 'Showing 0-0 of 0 entries';
    document.getElementById('prev-page-btn').disabled = true;
    document.getElementById('next-page-btn').disabled = true;
    document.getElementById('pagination-pages-list').innerHTML = '';
    return;
  }

  const totalPages = Math.ceil(count / state.pageSize);
  
  // Bound check page number
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  if (state.currentPage < 1) state.currentPage = 1;

  const startIndex = (state.currentPage - 1) * state.pageSize;
  const endIndex = Math.min(startIndex + state.pageSize, count);
  const paginatedItems = state.filteredTransactions.slice(startIndex, endIndex);

  // Render rows
  tbody.innerHTML = paginatedItems.map(item => `
    <tr>
      <td class="order-id-cell">${item.id}</td>
      <td>${formatDate(item.date)}</td>
      <td>${item.customer}</td>
      <td>
        <span style="font-size: 11px; padding: 2px 6px; border-radius: 4px; background: rgba(255,255,255,0.03); border: 1px solid var(--border-color);">
          ${item.category}
        </span>
      </td>
      <td>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="display: inline-flex; width: 20px; height: 20px; font-size: 9px; font-weight: 700; border-radius: 50%; color: #fff; background: ${item.repColor}; align-items: center; justify-content: center;">
            ${item.repAvatar}
          </span>
          <span>${item.rep}</span>
        </div>
      </td>
      <td class="amount-cell">${formatCurrency(item.amount)}</td>
      <td class="status-cell">
        <span class="status-badge ${item.status.toLowerCase()}">${item.status}</span>
      </td>
    </tr>
  `).join('');

  // Update Footer pagination indicators
  document.getElementById('table-pagination-info').innerText = `Showing ${startIndex + 1}-${endIndex} of ${count} entries`;
  
  document.getElementById('prev-page-btn').disabled = state.currentPage === 1;
  document.getElementById('next-page-btn').disabled = state.currentPage === totalPages;

  // Pagination page buttons logic
  let pageListHTML = '';
  // Show up to 5 surrounding pages
  const startPage = Math.max(1, state.currentPage - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  
  for (let i = startPage; i <= endPage; i++) {
    pageListHTML += `
      <button class="page-num ${state.currentPage === i ? 'active' : ''}" onclick="gotoTablePage(${i})">
        ${i}
      </button>
    `;
  }
  document.getElementById('pagination-pages-list').innerHTML = pageListHTML;
}

// Global scope access to page jumper
window.gotoTablePage = (page) => {
  state.currentPage = page;
  renderTransactionsTable();
};

// --- DATA EXPORTS ---
function exportToCSV() {
  if (state.filteredTransactions.length === 0) {
    showToast('Export Failed', 'No records found to export', 'error');
    return;
  }

  const csvRows = [];
  // Headers
  const headers = ['Order ID', 'Date', 'Customer', 'Category', 'Representative', 'Region', 'Amount', 'Status'];
  csvRows.push(headers.join(','));

  state.filteredTransactions.forEach(item => {
    const row = [
      item.id,
      formatDate(item.date),
      `"${item.customer.replace(/"/g, '""')}"`,
      `"${item.category}"`,
      `"${item.rep}"`,
      `"${item.region}"`,
      item.amount,
      item.status
    ];
    csvRows.push(row.join(','));
  });

  const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `VortexIQ_Sales_Export_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Export Successful', `Exported ${state.filteredTransactions.length} records to CSV`, 'success');
}

function exportToJSON() {
  if (state.filteredTransactions.length === 0) {
    showToast('Export Failed', 'No records found to export', 'error');
    return;
  }

  // Create clean representations for export
  const exportData = state.filteredTransactions.map(item => ({
    order_id: item.id,
    date: item.date.toISOString(),
    customer: item.customer,
    category: item.category,
    rep_name: item.rep,
    region: item.region,
    amount: item.amount,
    status: item.status
  }));

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
  const link = document.createElement("a");
  link.setAttribute("href", dataStr);
  link.setAttribute("download", `VortexIQ_Sales_Export_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Export Successful', `Exported ${state.filteredTransactions.length} records to JSON`, 'success');
}

// --- TOAST NOTIFICATIONS UTILITY ---
function showToast(title, desc, type = 'info') {
  const container = document.getElementById('toast-notifications-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Icon choosing mapping
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  else if (type === 'warning') iconName = 'alert-triangle';
  else if (type === 'error') iconName = 'x-circle';

  toast.innerHTML = `
    <i data-lucide="${iconName}" class="toast-icon"></i>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-desc">${desc}</div>
    </div>
    <button class="toast-close">
      <i data-lucide="x"></i>
    </button>
  `;

  container.appendChild(toast);
  lucide.createIcons(); // Initialize dynamic Lucide icons inside toast

  // Close event listener
  const closeBtn = toast.querySelector('.toast-close');
  closeBtn.onclick = () => {
    removeToast(toast);
  };

  // Auto remove after 4.5 seconds
  setTimeout(() => {
    removeToast(toast);
  }, 4500);
}

function removeToast(toast) {
  if (toast.parentNode) {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }
}
