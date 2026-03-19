// ============================================================
// Expense Tracker — app.js
// Client-side JavaScript: fetch API, DOM updates, filtering
// ============================================================

const API = 'api.php';

// ── State ───────────────────────────────────────────────────
let allExpenses  = [];
let allCategories = [];

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  setTodayDate();
  loadCategories().then(() => {
    loadExpenses();
    loadSummary();
  });
});

function setTodayDate() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('add-date').value = today;
}

// ============================================================
// NAVIGATION
// ============================================================
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));

  document.getElementById(`page-${name}`).classList.add('active');
  const idx = { dashboard: 0, expenses: 1, add: 2, summary: 3 }[name] ?? 0;
  document.querySelectorAll('nav button')[idx].classList.add('active');

  if (name === 'dashboard') renderDashboard();
  if (name === 'summary')   loadSummary();
  if (name === 'expenses')  renderExpensesTable();
}

// ============================================================
// CATEGORIES
// ============================================================
async function loadCategories() {
  const res  = await apiFetch(`${API}?action=get_categories`);
  allCategories = res.data || [];
  populateCategorySelects();
}

function populateCategorySelects() {
  const ids = ['add-category', 'edit-category', 'filter-cat'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const isFilter = id === 'filter-cat';
    el.innerHTML = isFilter ? '<option value="">All</option>' : '';
    allCategories.forEach(c => {
      el.innerHTML += `<option value="${c.id}">${esc(c.name)}</option>`;
    });
  });
}

// ============================================================
// EXPENSES — LOAD & RENDER
// ============================================================
async function loadExpenses() {
  const res   = await apiFetch(`${API}?action=get_expenses`);
  allExpenses  = res.data || [];
  renderExpensesTable();
  renderDashboard();
}

function renderExpensesTable() {
  const tbody   = document.getElementById('expenses-body');
  const empty   = document.getElementById('expenses-empty');
  const filtered = applyFilters(allExpenses);

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  tbody.innerHTML = filtered.map(e => `
    <tr>
      <td>${formatDate(e.expense_date)}</td>
      <td><strong>${esc(e.title)}</strong></td>
      <td><span class="tag">${esc(e.category)}</span></td>
      <td><strong>${formatMoney(e.amount)}</strong></td>
      <td>${e.notes ? esc(e.notes) : '<span style="color:#94a3b8">—</span>'}</td>
      <td class="actions-cell">
        <button class="btn-icon edit" onclick="openEdit(${e.id})" title="Edit">✏️</button>
        <button class="btn-icon del"  onclick="deleteExpense(${e.id})" title="Delete">🗑️</button>
      </td>
    </tr>`).join('');
}

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const now   = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2,'0')}`;

  const total      = allExpenses.reduce((s, e) => s + parseFloat(e.amount), 0);
  const monthTotal = allExpenses
    .filter(e => e.expense_date.startsWith(month))
    .reduce((s, e) => s + parseFloat(e.amount), 0);

  // Top category
  const catTotals = {};
  allExpenses.forEach(e => {
    catTotals[e.category] = (catTotals[e.category] || 0) + parseFloat(e.amount);
  });
  const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0]?.[0] || '—';

  document.getElementById('dash-total').textContent = formatMoney(total);
  document.getElementById('dash-month').textContent = formatMoney(monthTotal);
  document.getElementById('dash-count').textContent = allExpenses.length;
  document.getElementById('dash-top').textContent   = topCat;

  // Recent 5
  const recent = [...allExpenses].slice(0, 5);
  document.getElementById('recent-body').innerHTML = recent.length
    ? recent.map(e => `
        <tr>
          <td>${formatDate(e.expense_date)}</td>
          <td>${esc(e.title)}</td>
          <td><span class="tag">${esc(e.category)}</span></td>
          <td><strong>${formatMoney(e.amount)}</strong></td>
        </tr>`).join('')
    : `<tr><td colspan="4" class="empty"><div class="icon">📭</div><p>No expenses yet.</p></td></tr>`;
}

// ============================================================
// SUMMARY
// ============================================================
async function loadSummary() {
  const res = await apiFetch(`${API}?action=get_summary`);

  document.getElementById('sum-total').textContent = formatMoney(res.total || 0);

  // Category bars
  const catEl  = document.getElementById('cat-bars');
  const cats   = (res.by_category || []).filter(c => parseFloat(c.total) > 0);
  const maxCat = cats.length ? Math.max(...cats.map(c => parseFloat(c.total))) : 1;

  catEl.innerHTML = cats.length
    ? cats.map(c => `
        <div class="cat-bar">
          <div class="cat-label">
            <span>${esc(c.category)}</span>
            <span><strong>${formatMoney(c.total)}</strong></span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${(parseFloat(c.total)/maxCat*100).toFixed(1)}%"></div>
          </div>
        </div>`).join('')
    : '<p style="color:var(--clr-muted);font-size:.9rem">No data yet.</p>';

  // Monthly bars
  const monEl  = document.getElementById('month-bars');
  const months = res.by_month || [];
  const maxMon = months.length ? Math.max(...months.map(m => parseFloat(m.total))) : 1;

  monEl.innerHTML = months.length
    ? months.map(m => `
        <div class="cat-bar">
          <div class="cat-label">
            <span>${formatMonth(m.month)}</span>
            <span><strong>${formatMoney(m.total)}</strong></span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${(parseFloat(m.total)/maxMon*100).toFixed(1)}%"></div>
          </div>
        </div>`).join('')
    : '<p style="color:var(--clr-muted);font-size:.9rem">No data for this year.</p>';
}

// ============================================================
// ADD EXPENSE
// ============================================================
async function submitAdd(e) {
  e.preventDefault();
  const payload = {
    title:        document.getElementById('add-title').value.trim(),
    category_id:  document.getElementById('add-category').value,
    amount:       document.getElementById('add-amount').value,
    expense_date: document.getElementById('add-date').value,
    notes:        document.getElementById('add-notes').value.trim(),
  };

  const res = await apiFetch(`${API}?action=add_expense`, 'POST', payload);
  if (res.success) {
    showToast('Expense added! ✅', 'success');
    resetAddForm();
    await loadExpenses();
    showPage('expenses');
  } else {
    showToast(res.error || 'Error adding expense.', 'error');
  }
}

function resetAddForm() {
  document.getElementById('add-form').reset();
  setTodayDate();
}

// ============================================================
// EDIT EXPENSE
// ============================================================
async function openEdit(id) {
  const res = await apiFetch(`${API}?action=get_expense&id=${id}`);
  if (!res.success) { showToast('Could not load expense.', 'error'); return; }

  const e = res.data;
  document.getElementById('edit-id').value       = e.id;
  document.getElementById('edit-title').value    = e.title;
  document.getElementById('edit-category').value = e.category_id;
  document.getElementById('edit-amount').value   = e.amount;
  document.getElementById('edit-date').value     = e.expense_date;
  document.getElementById('edit-notes').value    = e.notes || '';

  document.getElementById('edit-overlay').classList.add('open');
}

function closeModal() {
  document.getElementById('edit-overlay').classList.remove('open');
}

async function submitEdit(e) {
  e.preventDefault();
  const payload = {
    id:           document.getElementById('edit-id').value,
    title:        document.getElementById('edit-title').value.trim(),
    category_id:  document.getElementById('edit-category').value,
    amount:       document.getElementById('edit-amount').value,
    expense_date: document.getElementById('edit-date').value,
    notes:        document.getElementById('edit-notes').value.trim(),
  };

  const res = await apiFetch(`${API}?action=update_expense`, 'PUT', payload);
  if (res.success) {
    showToast('Expense updated! ✅', 'success');
    closeModal();
    await loadExpenses();
  } else {
    showToast(res.error || 'Error updating expense.', 'error');
  }
}

// ============================================================
// DELETE EXPENSE
// ============================================================
async function deleteExpense(id) {
  if (!confirm('Delete this expense? This cannot be undone.')) return;
  const res = await apiFetch(`${API}?action=delete_expense&id=${id}`, 'DELETE');
  if (res.success) {
    showToast('Expense deleted.', 'success');
    await loadExpenses();
  } else {
    showToast(res.error || 'Error deleting expense.', 'error');
  }
}

// ============================================================
// FILTERING
// ============================================================
function applyFilters(data) {
  const search = document.getElementById('filter-search')?.value.toLowerCase() || '';
  const cat    = document.getElementById('filter-cat')?.value || '';
  const from   = document.getElementById('filter-from')?.value || '';
  const to     = document.getElementById('filter-to')?.value || '';

  return data.filter(e => {
    if (search && !e.title.toLowerCase().includes(search)) return false;
    if (cat    && String(e.category) !== getCategoryName(cat))    return false;
    if (from   && e.expense_date < from) return false;
    if (to     && e.expense_date > to)   return false;
    return true;
  });
}

function getCategoryName(id) {
  return allCategories.find(c => String(c.id) === String(id))?.name || '';
}

function filterExpenses() {
  renderExpensesTable();
}

function clearFilters() {
  document.getElementById('filter-search').value = '';
  document.getElementById('filter-cat').value    = '';
  document.getElementById('filter-from').value   = '';
  document.getElementById('filter-to').value     = '';
  renderExpensesTable();
}

// Close modal when clicking overlay backdrop
document.getElementById('edit-overlay').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// ============================================================
// UTILITIES
// ============================================================
async function apiFetch(url, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  try {
    const res  = await fetch(url, opts);
    return await res.json();
  } catch (err) {
    console.error('API error:', err);
    return { error: 'Network error. Is the server running?' };
  }
}

function formatMoney(val) {
  return '₱' + parseFloat(val).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-PH', { year:'numeric', month:'short', day:'numeric' });
}

function formatMonth(ym) {
  const [y, m] = ym.split('-');
  return new Date(y, m - 1).toLocaleString('en-PH', { month: 'long', year: 'numeric' });
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

let toastTimer;
function showToast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className   = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 3000);
}