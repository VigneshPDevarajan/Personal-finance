// ── Constants ─────────────────────────────────────────────────────────────────

const CATEGORIES = {
  expense: ['Food', 'Rent', 'Transport', 'Utilities', 'Entertainment', 'Health', 'Shopping', 'Other Expense'],
  income:  ['Salary', 'Freelance', 'Gift', 'Other Income'],
};

const PAGE_SIZE = 10;
const DB_KEY = 'pf_sqlitedb';

// ── State ─────────────────────────────────────────────────────────────────────

let db = null;
let currentPage = 1;
let filterMonth = '';
let filterCategory = '';

// ── Database ──────────────────────────────────────────────────────────────────

function saveDb() {
  const data = db.export();
  const binary = btoa(String.fromCharCode(...data));
  localStorage.setItem(DB_KEY, binary);
}

function initDb(SQL) {
  const saved = localStorage.getItem(DB_KEY);
  if (saved) {
    const binary = atob(saved);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    db = new SQL.Database(bytes);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      type     TEXT NOT NULL,
      amount   REAL NOT NULL,
      category TEXT NOT NULL,
      date     TEXT NOT NULL,
      note     TEXT NOT NULL DEFAULT ''
    )
  `);
  saveDb();
}

// ── Queries ───────────────────────────────────────────────────────────────────

function getTransactions() {
  const rows = [];
  const result = db.exec('SELECT * FROM transactions ORDER BY date DESC, id DESC');
  if (result.length === 0) return rows;
  const { columns, values } = result[0];
  for (const row of values) {
    const obj = {};
    columns.forEach((col, i) => obj[col] = row[i]);
    rows.push(obj);
  }
  return rows;
}

function insertTransaction({ type, amount, category, date, note }) {
  db.run(
    'INSERT INTO transactions (type, amount, category, date, note) VALUES (?, ?, ?, ?, ?)',
    [type, amount, category, date, note || '']
  );
  saveDb();
}

function removeTransaction(id) {
  db.run('DELETE FROM transactions WHERE id = ?', [id]);
  saveDb();
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatCurrency(amount) {
  return '₹' + Math.abs(amount).toFixed(2).replace(/(\d)(?=(\d\d)+\d(\.|$))/g, '$1,');
}

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`;
}

function monthLabel(key) {
  const [y, m] = key.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[parseInt(m, 10) - 1]} ${y}`;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

function updateDashboard() {
  const transactions = getTransactions();
  const monthKey = getCurrentMonthKey();
  let balance = 0, monthlyIncome = 0, monthlyExpense = 0;

  for (const t of transactions) {
    balance += t.type === 'income' ? t.amount : -t.amount;
    if (t.date.startsWith(monthKey)) {
      if (t.type === 'income') monthlyIncome += t.amount;
      else monthlyExpense += t.amount;
    }
  }

  document.getElementById('balance').textContent = formatCurrency(balance);
  document.getElementById('monthly-income').textContent = formatCurrency(monthlyIncome);
  document.getElementById('monthly-expense').textContent = formatCurrency(monthlyExpense);
}

// ── Category Dropdown ─────────────────────────────────────────────────────────

function populateCategoryDropdown(type) {
  const select = document.getElementById('category');
  select.innerHTML = '';
  for (const cat of CATEGORIES[type]) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  }
}

// ── Filter Dropdowns ──────────────────────────────────────────────────────────

function populateFilterDropdowns() {
  const transactions = getTransactions();

  const months = [...new Set(transactions.map(t => t.date.slice(0, 7)))].sort().reverse();
  const monthSelect = document.getElementById('filter-month');
  const prevMonth = monthSelect.value;
  monthSelect.innerHTML = '<option value="">All Months</option>';
  for (const m of months) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = monthLabel(m);
    monthSelect.appendChild(opt);
  }
  monthSelect.value = prevMonth;

  const allCats = [...new Set(transactions.map(t => t.category))].sort();
  const catSelect = document.getElementById('filter-category');
  const prevCat = catSelect.value;
  catSelect.innerHTML = '<option value="">All Categories</option>';
  for (const c of allCats) {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    catSelect.appendChild(opt);
  }
  catSelect.value = prevCat;
}

// ── Transaction List ──────────────────────────────────────────────────────────

function getFilteredTransactions() {
  let transactions = getTransactions();
  if (filterMonth) transactions = transactions.filter(t => t.date.startsWith(filterMonth));
  if (filterCategory) transactions = transactions.filter(t => t.category === filterCategory);
  return transactions;
}

function renderTransactionList() {
  const transactions = getFilteredTransactions();
  const total = transactions.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (currentPage > totalPages) currentPage = totalPages;

  const page = transactions.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const listEl = document.getElementById('transaction-list');

  if (total === 0) {
    listEl.innerHTML = '<p class="empty-state">No transactions yet. Add one above.</p>';
    renderPagination(0, 0);
    return;
  }

  listEl.innerHTML = page.map(t => `
    <div class="transaction-item" data-id="${t.id}">
      <div class="tx-left">
        <span class="tx-category">${t.category}</span>
        <span class="tx-meta">${formatDate(t.date)}${t.note ? ' · ' + t.note : ''}</span>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${t.type}">
          ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
        </span>
        <button class="btn-delete" data-id="${t.id}" title="Delete">✕</button>
      </div>
    </div>
  `).join('');

  renderPagination(currentPage, totalPages);
}

// ── Pagination ────────────────────────────────────────────────────────────────

function renderPagination(page, totalPages) {
  const el = document.getElementById('pagination');
  if (totalPages <= 1) { el.innerHTML = ''; return; }

  el.innerHTML = `
    <button id="btn-prev" ${page <= 1 ? 'disabled' : ''}>← Prev</button>
    <span class="page-info">Page ${page} of ${totalPages}</span>
    <button id="btn-next" ${page >= totalPages ? 'disabled' : ''}>Next →</button>
  `;

  document.getElementById('btn-prev').addEventListener('click', () => { currentPage--; renderTransactionList(); });
  document.getElementById('btn-next').addEventListener('click', () => { currentPage++; renderTransactionList(); });
}

// ── Delete ────────────────────────────────────────────────────────────────────

function deleteTransaction(id) {
  const confirmed = window.confirm('Are you sure you want to delete this transaction?');
  if (!confirmed) return;

  removeTransaction(id);
  populateFilterDropdowns();
  renderTransactionList();
  updateDashboard();
}

// ── Add Transaction ───────────────────────────────────────────────────────────

function handleFormSubmit(e) {
  e.preventDefault();

  const type = document.getElementById('type').value;
  const amount = parseFloat(document.getElementById('amount').value);
  const category = document.getElementById('category').value;
  const date = document.getElementById('date').value;
  const note = document.getElementById('note').value.trim();

  if (!amount || amount <= 0) return;

  insertTransaction({ type, amount, category, date, note });

  document.getElementById('amount').value = '';
  document.getElementById('note').value = '';

  currentPage = 1;
  filterMonth = '';
  filterCategory = '';
  document.getElementById('filter-month').value = '';
  document.getElementById('filter-category').value = '';

  populateFilterDropdowns();
  renderTransactionList();
  updateDashboard();
}

// ── Event Listeners ───────────────────────────────────────────────────────────

function bindEvents() {
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.dataset.type;
      document.getElementById('type').value = type;
      populateCategoryDropdown(type);
    });
  });

  document.getElementById('transaction-form').addEventListener('submit', handleFormSubmit);

  document.getElementById('transaction-list').addEventListener('click', e => {
    const btn = e.target.closest('.btn-delete');
    if (btn) deleteTransaction(Number(btn.dataset.id));
  });

  document.getElementById('filter-month').addEventListener('change', e => {
    filterMonth = e.target.value;
    currentPage = 1;
    renderTransactionList();
  });

  document.getElementById('filter-category').addEventListener('change', e => {
    filterCategory = e.target.value;
    currentPage = 1;
    renderTransactionList();
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────

async function init() {
  const SQL = await initSqlJs({
    locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${file}`
  });

  initDb(SQL);

  document.getElementById('date').value = new Date().toISOString().split('T')[0];
  populateCategoryDropdown('expense');
  populateFilterDropdowns();
  renderTransactionList();
  updateDashboard();
  bindEvents();
}

init();
