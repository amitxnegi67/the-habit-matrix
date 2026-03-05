// ══════════════════════════════════════════
// ULTIMATE HABIT TRACKER — script.js
// ══════════════════════════════════════════

const STORAGE_KEY = 'habitTracker_ultimate_v1';
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Demographic
const BIRTH_DATE = new Date(1997, 6, 19);
const LIFE_EXPECTANCY = 80;

// Icon & Color Options
const ICON_OPTIONS = ['zap', 'book', 'moon', 'target', 'star', 'heart', 'sun', 'coffee', 'droplet', 'music', 'code', 'dumbbell', 'flame', 'smile', 'eye', 'compass'];
const COLOR_OPTIONS = ['#6c5ce7', '#00b894', '#ff7675', '#fdcb6e', '#74b9ff', '#fd79a8', '#55efc4', '#ffeaa7'];

const DEFAULT_HABITS = [
  { id: 1, name: 'Exercise 30 mins', icon: 'zap', color: '#6c5ce7' },
  { id: 2, name: 'Read 20 pages', icon: 'book', color: '#00b894' },
  { id: 3, name: 'Meditate 10 mins', icon: 'moon', color: '#74b9ff' },
  { id: 4, name: 'Drink 2L Water', icon: 'droplet', color: '#55efc4' },
  { id: 5, name: 'Sleep 8 Hours', icon: 'star', color: '#fdcb6e' },
];

let appState = {
  currentDate: new Date(),
  currentDayOffset: 0,
  data: {},
  theme: 'default'
};

let selectedIcon = 'star';
let selectedColor = '#6c5ce7';

// ── Utilities ──
function getMonthKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function getDaysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }

function generateDefaultHabits(days) {
  return DEFAULT_HABITS.map(h => ({ ...h, checks: Array(days).fill(false) }));
}

function ensureMonthData(key, date) {
  if (!appState.data[key]) {
    const days = getDaysInMonth(date.getFullYear(), date.getMonth());
    appState.data[key] = {
      habits: generateDefaultHabits(days),
      notes: '',
    };
  }
}

async function pushDataToServer() {
  try {
    const payload = JSON.stringify({
      currentDate: appState.currentDate.toISOString(),
      data: appState.data,
    });
    // Flash save local for immediately available UI sync
    localStorage.setItem(STORAGE_KEY, payload);

    await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    });
    console.log('Backed up state to data.json successfully.');
  } catch (err) {
    console.error('Failed to backup state to file', err);
  }
}

function saveData() {
  // UI relies on this to update local state immediately
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    currentDate: appState.currentDate.toISOString(),
    data: appState.data,
    theme: appState.theme
  }));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// ── Time Percentages ──
function getLifePct() {
  const now = new Date();
  const end = new Date(BIRTH_DATE.getFullYear() + LIFE_EXPECTANCY, BIRTH_DATE.getMonth(), BIRTH_DATE.getDate());
  return Math.min(100, Math.max(0, Math.round(((now - BIRTH_DATE) / (end - BIRTH_DATE)) * 100)));
}
function getYearPct(d) {
  const s = new Date(d.getFullYear(), 0, 1);
  const e = new Date(d.getFullYear() + 1, 0, 1);
  return Math.round(((d - s) / (e - s)) * 100);
}
function getMonthPct(d) {
  const s = new Date(d.getFullYear(), d.getMonth(), 1);
  const e = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return Math.round(((d - s) / (e - s)) * 100);
}
function getWeekPct(d) {
  const dow = d.getDay() === 0 ? 6 : d.getDay() - 1;
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
  const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7);
  return Math.round(((d - s) / (e - s)) * 100);
}

// ── Streak Engine ──
function computeStreaks(monthData, daysInMonth) {
  const threshold = 0.8;
  const numHabits = monthData.habits.length;
  if (numHabits === 0) return { current: 0, best: 0 };

  const today = new Date();
  const todayDay = today.getDate() - 1;
  let current = 0;
  let best = 0;
  let tempStreak = 0;

  for (let i = 0; i < daysInMonth; i++) {
    let done = 0;
    monthData.habits.forEach(h => { if (h.checks[i]) done++; });
    const pct = done / numHabits;
    if (pct >= threshold) {
      tempStreak++;
      best = Math.max(best, tempStreak);
    } else {
      tempStreak = 0;
    }
  }

  // Current streak from today backwards
  current = 0;
  for (let i = Math.min(todayDay, daysInMonth - 1); i >= 0; i--) {
    let done = 0;
    monthData.habits.forEach(h => { if (h.checks[i]) done++; });
    if ((done / numHabits) >= threshold) current++;
    else break;
  }

  return { current, best };
}

function getHabitStreak(habit, daysInMonth) {
  let streak = 0;
  const today = new Date();
  const todayDay = Math.min(today.getDate() - 1, daysInMonth - 1);
  for (let i = todayDay; i >= 0; i--) {
    if (habit.checks[i]) streak++;
    else break;
  }
  return streak;
}

function getHabitBestStreak(habit, daysInMonth) {
  let best = 0, s = 0;
  for (let i = 0; i < daysInMonth; i++) {
    if (habit.checks[i]) { s++; best = Math.max(best, s); }
    else s = 0;
  }
  return best;
}

// ── Gamification Engine ──
function calculateLevel(xp) {
  const level = Math.floor((1 + Math.sqrt(1 + 8 * (xp / 100))) / 2);
  const prevLevelXp = (level * (level - 1) / 2) * 100;
  const nextLevelXp = ((level + 1) * level / 2) * 100;
  const xpIntoLevel = xp - prevLevelXp;
  const xpRequired = nextLevelXp - prevLevelXp;
  const progressPct = Math.round((xpIntoLevel / xpRequired) * 100);
  return { level, progressPct, xpIntoLevel, xpRequired, nextLevelXp };
}

function computeTotalXP() {
  let totalChecks = 0;
  for (const mKey in appState.data) {
    appState.data[mKey].habits.forEach(h => {
      h.checks.forEach(chk => { if (chk) totalChecks++; });
    });
  }
  return totalChecks * 10;
}

// ── Initialization ──
async function init() {
  try {
    const res = await fetch('/api/data');
    if (res.ok) {
      const parsed = await res.json();
      if (!parsed.error && parsed.data) {
        appState.currentDate = new Date(parsed.currentDate);
        appState.data = parsed.data;
        console.log("Loaded data from server data.json file.");
      } else {
        console.log("No server data yet, attempting fallback.");
        loadLocalFallback();
      }
    } else {
      loadLocalFallback();
    }
  } catch (err) {
    console.warn("Server unavailable, loading from local storage.", err);
    loadLocalFallback();
  }

  loadCurrentMonth();
  initIconPicker();
  initColorPicker();
  initCharts();

  // Explicit user requirement: Save data to JSON file every 5 minutes (300,000 ms)
  setInterval(() => {
    pushDataToServer();
    showToast('Auto-saved data to file');
  }, 300000);

  // Backup edge case on tab close
  window.addEventListener('beforeunload', () => pushDataToServer());
}

function loadLocalFallback() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    appState.currentDate = new Date(parsed.currentDate);
    appState.data = parsed.data;
    if (parsed.theme) appState.theme = parsed.theme;
  }
}

function loadCurrentMonth() {
  applyTheme(appState.theme || 'default');
  const year = appState.currentDate.getFullYear();
  const month = appState.currentDate.getMonth();
  const mKey = getMonthKey(appState.currentDate);
  ensureMonthData(mKey, appState.currentDate);

  const today = new Date();
  if (year === today.getFullYear() && month === today.getMonth()) {
    appState.currentDayOffset = Math.floor((today.getDate() - 1) / 7) * 7;
  } else {
    appState.currentDayOffset = 0;
  }

  document.getElementById('current-month-display').innerText = `${MONTH_NAMES[month]} ${year}`;
  document.getElementById('current-year-display').innerText = year;

  const notesEl = document.getElementById('general-notes');
  if (notesEl) notesEl.value = appState.data[mKey].notes || '';

  renderHeaders(year, month);
  renderHabits();
  updateHeroStats();
  updateAnalytics();
}

// ── Render Headers ──
function renderHeaders(year, month) {
  const container = document.getElementById('days-header-container');
  container.innerHTML = '';
  const daysInMonth = getDaysInMonth(year, month);
  const start = appState.currentDayOffset || 0;
  const end = Math.min(start + 7, daysInMonth);

  for (let i = start + 1; i <= end; i++) {
    const d = new Date(year, month, i);
    const div = document.createElement('div');
    div.className = 'day-head';
    const today = new Date();
    if (d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear()) {
      div.classList.add('today');
    }
    div.innerHTML = `<div class="day-num">${i}</div><div class="day-word">${DAY_NAMES[d.getDay()]}</div>`;
    container.appendChild(div);
  }
}

// ── Render Habits ──
function renderHabits() {
  const container = document.getElementById('tracker-body');
  container.innerHTML = '';
  const mKey = getMonthKey(appState.currentDate);
  const monthData = appState.data[mKey];
  const daysInMonth = getDaysInMonth(appState.currentDate.getFullYear(), appState.currentDate.getMonth());

  monthData.habits.forEach((habit, hIdx) => {
    const row = document.createElement('div');
    row.className = 'habit-row';

    const streak = getHabitStreak(habit, daysInMonth);
    const streakHtml = streak > 0 ? `<span class="habit-streak-pill">🔥 ${streak}</span>` : '';

    const iconBg = habit.color || '#6c5ce7';
    const nameHtml = `
      <div class="habit-name">
        <div class="habit-icon" style="background: ${iconBg}20; color: ${iconBg};">
          <i data-lucide="${habit.icon || 'star'}"></i>
        </div>
        <span>${habit.name}</span>
        ${streakHtml}
      </div>`;

    let daysHtml = '<div class="habit-days">';
    const start = appState.currentDayOffset || 0;
    const end = Math.min(start + 7, daysInMonth);
    for (let i = start; i < end; i++) {
      const checked = habit.checks[i] ? 'checked' : '';
      const cbDate = new Date(appState.currentDate.getFullYear(), appState.currentDate.getMonth(), i + 1);
      const todayDate = new Date(); todayDate.setHours(0, 0, 0, 0); cbDate.setHours(0, 0, 0, 0);
      const diff = Math.round((todayDate - cbDate) / 86400000);
      const disabled = diff > 3 ? 'disabled' : '';
      daysHtml += `<div class="day-check"><input type="checkbox" class="custom-checkbox" id="cb-${hIdx}-${i}" onchange="toggleHabit(${hIdx}, ${i}, event)" ${checked} ${disabled}></div>`;
    }
    daysHtml += '</div>';

    let weekHits = 0;
    for (let i = start; i < end; i++) { if (habit.checks[i]) weekHits++; }
    const weekPct = (end - start) > 0 ? Math.round((weekHits / (end - start)) * 100) : 0;

    const statsHtml = `
      <div class="habit-stats">
        <div class="habit-progress-ring">
          <svg viewBox="0 0 36 36">
            <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
            <path class="circle" stroke-dasharray="${weekPct}, 100" style="stroke: ${iconBg};" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
          </svg>
        </div>
      </div>`;

    const actionsHtml = `
      <div class="habit-actions">
        <button class="habit-action-btn" onclick="deleteHabit(${hIdx})" title="Delete habit">
          <i data-lucide="trash-2"></i>
        </button>
      </div>`;

    row.innerHTML = nameHtml + daysHtml + actionsHtml + statsHtml;
    container.appendChild(row);
  });

  lucide.createIcons();
}

function spawnXPAnimation(e, amount) {
  if (!e) return;
  const el = document.createElement('div');
  el.textContent = amount > 0 ? `+${amount} XP` : `${amount} XP`;
  el.style.position = 'fixed';
  el.style.left = `${e.clientX}px`;
  el.style.top = `${e.clientY - 20}px`;
  el.style.color = amount > 0 ? '#fdcb6e' : '#ff7675';
  el.style.fontWeight = 'bold';
  el.style.fontSize = '1.2rem';
  el.style.textShadow = '0 2px 4px rgba(0,0,0,0.5)';
  el.style.pointerEvents = 'none';
  el.style.zIndex = '9999';
  el.style.transition = 'all 0.8s ease-out';
  el.style.opacity = '1';
  document.body.appendChild(el);

  // Trigger reflow
  el.offsetHeight;

  el.style.top = `${e.clientY - 60}px`;
  el.style.opacity = '0';

  setTimeout(() => el.remove(), 800);
}

// ── Toggle Habit ──
function toggleHabit(hIdx, day, event) {
  const mKey = getMonthKey(appState.currentDate);
  const isChecked = !appState.data[mKey].habits[hIdx].checks[day];
  appState.data[mKey].habits[hIdx].checks[day] = isChecked;

  if (event) {
    spawnXPAnimation(event, isChecked ? 10 : -10);
  }

  saveData();
  renderHabits();
  updateHeroStats();
  updateAnalytics();
}

// ── Delete Habit ──
function deleteHabit(hIdx) {
  const mKey = getMonthKey(appState.currentDate);
  const name = appState.data[mKey].habits[hIdx].name;
  appState.data[mKey].habits.splice(hIdx, 1);
  saveData();
  renderHabits();
  updateHeroStats();
  updateAnalytics();
  showToast(`"${name}" deleted`);
}

// ── Hero Stats ──
function updateHeroStats() {
  const mKey = getMonthKey(appState.currentDate);
  const monthData = appState.data[mKey];
  const daysInMonth = getDaysInMonth(appState.currentDate.getFullYear(), appState.currentDate.getMonth());
  const numHabits = monthData.habits.length;

  // Gamification (Level/XP)
  const totalXp = computeTotalXP();
  const gamification = calculateLevel(totalXp);

  const levelEl = document.getElementById('stat-level');
  if (levelEl) levelEl.textContent = `Lvl ${gamification.level}`;

  const xpEl = document.getElementById('stat-xp');
  if (xpEl) xpEl.textContent = `${gamification.xpIntoLevel} / ${gamification.xpRequired} XP`;

  const xpBar = document.getElementById('stat-xp-bar');
  if (xpBar) xpBar.style.width = `${gamification.progressPct}%`;

  // Streak
  const streaks = computeStreaks(monthData, daysInMonth);
  document.getElementById('stat-streak').textContent = streaks.current;
  document.getElementById('stat-best-streak').textContent = `Best: ${streaks.best}`;

  // Today
  const today = new Date();
  const todayIdx = today.getDate() - 1;
  let todayDone = 0;
  if (appState.currentDate.getMonth() === today.getMonth() && appState.currentDate.getFullYear() === today.getFullYear()) {
    monthData.habits.forEach(h => { if (h.checks[todayIdx]) todayDone++; });
  }
  document.getElementById('stat-today').textContent = `${todayDone}/${numHabits}`;
  const todayPct = numHabits > 0 ? Math.round((todayDone / numHabits) * 100) : 0;
  const ring = document.getElementById('stat-today-ring');
  if (ring) ring.setAttribute('stroke-dasharray', `${todayPct}, 100`);

  // Week
  const start = appState.currentDayOffset || 0;
  const end = Math.min(start + 7, daysInMonth);
  let weekChecks = 0, weekMax = (end - start) * numHabits;
  for (let i = start; i < end; i++) {
    monthData.habits.forEach(h => { if (h.checks[i]) weekChecks++; });
  }
  const weekPct = weekMax > 0 ? Math.round((weekChecks / weekMax) * 100) : 0;
  document.getElementById('stat-week').textContent = `${weekPct}%`;
  const bar = document.getElementById('stat-week-bar');
  if (bar) bar.style.width = `${weekPct}%`;

  // Month
  let totalChecks = 0, maxChecks = numHabits * daysInMonth;
  monthData.habits.forEach(h => h.checks.forEach(v => { if (v) totalChecks++; }));
  const monthPct = maxChecks > 0 ? Math.round((totalChecks / maxChecks) * 100) : 0;
  document.getElementById('stat-month').textContent = `${monthPct}%`;

  const trendEl = document.getElementById('stat-month-trend');
  if (trendEl) {
    if (monthPct >= 80) { trendEl.textContent = '🟢 On Track'; trendEl.style.color = '#00b894'; }
    else if (monthPct >= 50) { trendEl.textContent = '🟡 Improving'; trendEl.style.color = '#fdcb6e'; }
    else { trendEl.textContent = '🔴 Needs Focus'; trendEl.style.color = '#ff7675'; }
  }
}

// ── Analytics ──
function updateAnalytics() {
  const mKey = getMonthKey(appState.currentDate);
  const monthData = appState.data[mKey];
  const daysInMonth = getDaysInMonth(appState.currentDate.getFullYear(), appState.currentDate.getMonth());
  const numHabits = monthData.habits.length;

  // Daily averages
  const dailyPcts = [];
  for (let i = 0; i < daysInMonth; i++) {
    let done = 0;
    monthData.habits.forEach(h => { if (h.checks[i]) done++; });
    dailyPcts.push(numHabits > 0 ? Math.round((done / numHabits) * 100) : 0);
  }

  // Heatmap
  const heatmapEl = document.getElementById('heatmap-container');
  heatmapEl.innerHTML = '';
  for (let i = 0; i < daysInMonth; i++) {
    const cell = document.createElement('div');
    cell.className = 'heatmap-cell';
    const p = dailyPcts[i];
    if (p === 0) cell.classList.add('lv0');
    else if (p < 50) cell.classList.add('lv1');
    else if (p < 80) cell.classList.add('lv2');
    else cell.classList.add('lv3');
    cell.title = `Day ${i + 1}: ${p}%`;
    heatmapEl.appendChild(cell);
  }

  // Trend Chart
  const avg = dailyPcts.length > 0 ? Math.round(dailyPcts.reduce((a, b) => a + b, 0) / dailyPcts.length) : 0;
  const avgEl = document.getElementById('trend-avg');
  if (avgEl) avgEl.textContent = `${avg}%`;

  if (window.trendChartInstance) {
    window.trendChartInstance.data.labels = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    window.trendChartInstance.data.datasets[0].data = dailyPcts;
    window.trendChartInstance.update();
  }

  // Donut Chart
  const habitPcts = monthData.habits.map(h => {
    const done = h.checks.filter(Boolean).length;
    return daysInMonth > 0 ? Math.round((done / daysInMonth) * 100) : 0;
  });
  const overallAvg = habitPcts.length > 0 ? Math.round(habitPcts.reduce((a, b) => a + b, 0) / habitPcts.length) : 0;
  const donutCenter = document.getElementById('donut-center');
  if (donutCenter) donutCenter.textContent = `${overallAvg}%`;

  if (window.donutChartInstance) {
    window.donutChartInstance.data.labels = monthData.habits.map(h => h.name);
    window.donutChartInstance.data.datasets[0].data = habitPcts;
    window.donutChartInstance.data.datasets[0].backgroundColor = monthData.habits.map(h => h.color || '#6c5ce7');
    window.donutChartInstance.update();
  }

  // Leaderboard
  const lbEl = document.getElementById('leaderboard-list');
  lbEl.innerHTML = '';
  const sorted = monthData.habits.map((h, i) => ({
    ...h, bestStreak: getHabitBestStreak(h, daysInMonth), idx: i
  })).sort((a, b) => b.bestStreak - a.bestStreak);

  const maxStreak = sorted.length > 0 ? sorted[0].bestStreak : 1;
  sorted.forEach((h, rank) => {
    const barW = maxStreak > 0 ? Math.round((h.bestStreak / maxStreak) * 100) : 0;
    lbEl.innerHTML += `
      <div class="lb-row">
        <span class="lb-rank">${rank + 1}</span>
        <div class="lb-icon" style="background: ${h.color || '#6c5ce7'}20; color: ${h.color || '#6c5ce7'};">
          <i data-lucide="${h.icon || 'star'}"></i>
        </div>
        <span class="lb-name">${h.name}</span>
        <span class="lb-streak">🔥 ${h.bestStreak}</span>
        <div class="lb-bar-track"><div class="lb-bar-fill" style="width: ${barW}%; background: ${h.color || '#6c5ce7'};"></div></div>
      </div>`;
  });

  // Time Stats
  const now = new Date();
  const tsEl = document.getElementById('time-stats-grid');
  const todayIdx = now.getDate() - 1;
  let todayDone = 0;
  if (appState.currentDate.getMonth() === now.getMonth()) {
    monthData.habits.forEach(h => { if (h.checks[todayIdx]) todayDone++; });
  }
  const dayPct = numHabits > 0 ? Math.round((todayDone / numHabits) * 100) : 0;
  const weekP = getWeekPct(now);
  const monthP = getMonthPct(now);
  const yearP = getYearPct(now);
  const lifeP = getLifePct();

  const timeData = [
    { label: 'Day', value: `${dayPct}%`, pct: dayPct },
    { label: 'Week', value: `${weekP}%`, pct: weekP },
    { label: 'Month', value: `${monthP}%`, pct: monthP },
    { label: 'Year', value: `${yearP}%`, pct: yearP },
    { label: 'Life', value: `${lifeP}%`, pct: lifeP },
  ];

  tsEl.innerHTML = timeData.map(t => `
    <div class="time-stat">
      <div class="time-stat-ring">
        <svg viewBox="0 0 36 36">
          <path fill="none" stroke="#242428" stroke-width="4" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
          <path fill="none" stroke="#6c5ce7" stroke-dasharray="${t.pct}, 100" stroke-width="4" stroke-linecap="round" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
        </svg>
      </div>
      <div class="time-stat-value">${t.value}</div>
      <div class="time-stat-label">${t.label}</div>
    </div>
  `).join('');

  lucide.createIcons();
}

// ── Charts ──
function initCharts() {
  Chart.defaults.color = '#8a8a8e';
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.font.size = 11;

  // Trend
  const ctxTrend = document.getElementById('trendChart').getContext('2d');
  const gradient = ctxTrend.createLinearGradient(0, 0, 0, 180);
  gradient.addColorStop(0, 'rgba(108, 92, 231, 0.3)');
  gradient.addColorStop(1, 'rgba(108, 92, 231, 0.0)');

  window.trendChartInstance = new Chart(ctxTrend, {
    type: 'line',
    data: {
      labels: Array.from({ length: 31 }, (_, i) => i + 1),
      datasets: [{
        label: 'Consistency',
        data: Array(31).fill(0),
        fill: true,
        backgroundColor: gradient,
        borderColor: '#6c5ce7',
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 0,
        pointHitRadius: 10,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#6c5ce7',
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
        y: { min: 0, max: 100, grid: { color: '#1c1c1f' }, ticks: { callback: v => v + '%' } }
      },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${ctx.raw}%` } }
      }
    }
  });

  // Donut
  const ctxDonut = document.getElementById('donutChart').getContext('2d');
  window.donutChartInstance = new Chart(ctxDonut, {
    type: 'doughnut',
    data: {
      labels: [],
      datasets: [{
        data: [],
        backgroundColor: [],
        borderWidth: 0,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${ctx.label}: ${ctx.raw}%` } }
      }
    }
  });

  updateAnalytics();
  updateChartColors();
}

function updateChartColors() {
  if (!window.trendChartInstance) return;
  const accentAttr = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#6c5ce7';

  const ctxTrend = document.getElementById('trendChart').getContext('2d');
  const gradient = ctxTrend.createLinearGradient(0, 0, 0, 180);
  gradient.addColorStop(0, accentAttr.replace(')', ', 0.3)').replace('rgb', 'rgba'));
  gradient.addColorStop(1, accentAttr.replace(')', ', 0.0)').replace('rgb', 'rgba'));
  // If hex
  if (accentAttr.startsWith('#')) {
    gradient.addColorStop(0, accentAttr + '4D'); // 30%
    gradient.addColorStop(1, accentAttr + '00'); // 0%
  }

  window.trendChartInstance.data.datasets[0].backgroundColor = gradient;
  window.trendChartInstance.data.datasets[0].borderColor = accentAttr;
  window.trendChartInstance.data.datasets[0].pointHoverBackgroundColor = accentAttr;
  window.trendChartInstance.update();
}

function applyTheme(themeName) {
  appState.theme = themeName;
  document.body.setAttribute('data-theme', themeName);

  const accentHex = {
    default: '#6c5ce7',
    matrix: '#00b894',
    cyberpunk: '#e056fd',
    solar: '#e17055',
    ocean: '#0984e3'
  }[themeName] || '#6c5ce7';

  // Notify particles
  window.dispatchEvent(new CustomEvent('themeChanged', { detail: { color: accentHex } }));

  saveData();
  updateChartColors();
}

// ── Icon & Color Pickers ──
function initIconPicker() {
  const container = document.getElementById('icon-picker');
  container.innerHTML = '';
  ICON_OPTIONS.forEach(icon => {
    const btn = document.createElement('div');
    btn.className = 'icon-option' + (icon === selectedIcon ? ' selected' : '');
    btn.innerHTML = `<i data-lucide="${icon}"></i>`;
    btn.onclick = () => {
      selectedIcon = icon;
      container.querySelectorAll('.icon-option').forEach(el => el.classList.remove('selected'));
      btn.classList.add('selected');
    };
    container.appendChild(btn);
  });
  lucide.createIcons();
}

function initColorPicker() {
  const container = document.getElementById('color-picker');
  container.innerHTML = '';
  COLOR_OPTIONS.forEach(color => {
    const btn = document.createElement('div');
    btn.className = 'color-option' + (color === selectedColor ? ' selected' : '');
    btn.style.background = color;
    btn.onclick = () => {
      selectedColor = color;
      container.querySelectorAll('.color-option').forEach(el => el.classList.remove('selected'));
      btn.classList.add('selected');
    };
    container.appendChild(btn);
  });
}

// ── Event Listeners ──
// Month Nav
document.getElementById('prev-month').addEventListener('click', () => {
  appState.currentDate.setMonth(appState.currentDate.getMonth() - 1);
  loadCurrentMonth();
});
document.getElementById('next-month').addEventListener('click', () => {
  appState.currentDate.setMonth(appState.currentDate.getMonth() + 1);
  loadCurrentMonth();
});

// Week Nav
document.getElementById('prev-week-btn').addEventListener('click', () => {
  if (appState.currentDayOffset > 0) {
    appState.currentDayOffset -= 7;
    loadCurrentMonth();
  }
});
document.getElementById('next-week-btn').addEventListener('click', () => {
  const daysInMonth = getDaysInMonth(appState.currentDate.getFullYear(), appState.currentDate.getMonth());
  if (appState.currentDayOffset + 7 < daysInMonth) {
    appState.currentDayOffset += 7;
    loadCurrentMonth();
  }
});

// Theme Selector
const themeBtn = document.getElementById('theme-btn');
const themeMenu = document.getElementById('theme-menu');
themeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  themeMenu.classList.toggle('hidden');
});
document.querySelectorAll('.theme-option').forEach(btn => {
  btn.addEventListener('click', () => {
    applyTheme(btn.dataset.theme);
    themeMenu.classList.add('hidden');
  });
});
document.addEventListener('click', (e) => {
  if (!themeMenu.contains(e.target) && e.target !== themeBtn) {
    themeMenu.classList.add('hidden');
  }
});

// Notes
document.getElementById('general-notes').addEventListener('input', (e) => {
  const mKey = getMonthKey(appState.currentDate);
  appState.data[mKey].notes = e.target.value;
  saveData();
});

// Export
document.getElementById('export-btn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(appState.data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `habit-tracker-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Data exported! 📦');
});

// Modal
const modal = document.getElementById('modal');
const modalInput = document.getElementById('modal-input');
const modalTitle = document.getElementById('modal-title');

document.getElementById('add-habit-btn').addEventListener('click', () => {
  modalTitle.innerText = 'Add New Habit';
  modalInput.value = '';
  selectedIcon = 'star';
  selectedColor = '#6c5ce7';
  initIconPicker();
  initColorPicker();
  modal.style.display = 'flex';
  setTimeout(() => modalInput.focus(), 100);
});

document.getElementById('close-modal').addEventListener('click', () => {
  modal.style.display = 'none';
});

document.getElementById('modal-save-btn').addEventListener('click', () => {
  const val = modalInput.value.trim();
  if (val) {
    const mKey = getMonthKey(appState.currentDate);
    const daysInMonth = getDaysInMonth(appState.currentDate.getFullYear(), appState.currentDate.getMonth());
    appState.data[mKey].habits.push({
      id: Date.now(),
      name: val,
      icon: selectedIcon,
      color: selectedColor,
      checks: Array(daysInMonth).fill(false),
    });
    saveData();
    renderHabits();
    updateHeroStats();
    updateAnalytics();
    showToast(`"${val}" added! ✨`);
  }
  modal.style.display = 'none';
});

// Close modal on backdrop click
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.style.display = 'none';
});

// Start
window.onload = init;
