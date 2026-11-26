/* Hearth & Ledger — the wiring. Hash routes (#/dashboard, #/transactions,
   #/budgets, #/goals, #/insights), state kept on this device, and every
   control on the page doing what it says: add a transaction, change a
   budget, feed a goal, cancel a subscription. */

'use strict';

const STORE_KEY = 'hearth-ledger-v1';

/* Deep-copy the seed data so the page never mutates the original. */
function freshState() {
  return JSON.parse(JSON.stringify(BUDGET_DATA));
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return freshState();
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.transactions) || !Array.isArray(saved.categories)) return freshState();
    return saved;
  } catch (err) {
    return freshState();
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    /* Private browsing or a host that blocks storage: the page still
       works for this visit, it just does not remember changes. */
  }
}

let state = loadState();
let txFilter = { cat: 'all', q: '' };

function route() {
  const hash = window.location.hash || '#/dashboard';
  const page = hash.replace(/^#\//, '').split('/')[0] || 'dashboard';
  return ['dashboard', 'transactions', 'budgets', 'goals', 'insights'].indexOf(page) === -1 ? 'dashboard' : page;
}

function render() {
  const page = route();
  const view = document.getElementById('view');
  if (page === 'dashboard') view.innerHTML = viewDashboard(state);
  else if (page === 'transactions') view.innerHTML = viewTransactions(state, txFilter);
  else if (page === 'budgets') view.innerHTML = viewBudgets(state);
  else if (page === 'goals') view.innerHTML = viewGoals(state);
  else if (page === 'insights') view.innerHTML = viewInsights(state);
  document.querySelectorAll('[data-nav]').forEach(function (link) {
    link.classList.toggle('active', link.getAttribute('data-nav') === page);
  });
  wirePage(page);
  window.scrollTo(0, 0);
}

/* Wire the controls of the page that was just rendered. */
function wirePage(page) {
  if (page === 'transactions') {
    const form = document.getElementById('add-tx-form');
    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        const data = new FormData(form);
        const amount = Number(data.get('amount'));
        const merchant = String(data.get('merchant') || '').trim();
        const date = String(data.get('date') || '2026-11-27');
        if (!merchant || !(amount > 0)) return;
        state.transactions.push({
          date: date, merchant: merchant,
          category: String(data.get('category') || 'groceries'),
          amount: Math.round(amount * 100) / 100, note: 'Added by the family',
        });
        saveState(state);
        txFilter = { cat: 'all', q: '' };
        render();
      });
    }
    const search = document.getElementById('tx-search');
    if (search) {
      search.addEventListener('input', function () {
        txFilter.q = search.value;
        const view = document.getElementById('view');
        const pos = search.selectionStart;
        render();
        const again = document.getElementById('tx-search');
        if (again) { again.focus(); again.setSelectionRange(pos, pos); }
        void view;
      });
    }
    document.querySelectorAll('[data-cat]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        txFilter.cat = chip.getAttribute('data-cat');
        render();
      });
    });
  }

  if (page === 'budgets') {
    document.querySelectorAll('[data-save-budget]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-save-budget');
        const input = document.querySelector('[data-budget-for="' + id + '"]');
        const value = input ? Number(input.value) : NaN;
        if (!(value >= 0)) return;
        const cat = state.categories.find(function (c) { return c.id === id; });
        if (cat) cat.budget = Math.round(value * 100) / 100;
        saveState(state);
        render();
      });
    });
  }

  if (page === 'goals') {
    document.querySelectorAll('[data-add-goal]').forEach(function (button) {
      button.addEventListener('click', function () {
        const goal = state.goals.find(function (g) { return g.id === button.getAttribute('data-add-goal'); });
        if (!goal) return;
        goal.saved = Math.round((goal.saved + Number(button.getAttribute('data-amount'))) * 100) / 100;
        saveState(state);
        render();
      });
    });
    document.querySelectorAll('[data-add-goal-custom]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-add-goal-custom');
        const input = document.querySelector('[data-goal-amount="' + id + '"]');
        const value = input ? Number(input.value) : NaN;
        if (!(value > 0)) return;
        const goal = state.goals.find(function (g) { return g.id === id; });
        if (!goal) return;
        goal.saved = Math.round((goal.saved + value) * 100) / 100;
        saveState(state);
        render();
      });
    });
  }

  if (page === 'insights') {
    document.querySelectorAll('[data-cancel-sub]').forEach(function (button) {
      button.addEventListener('click', function () {
        const name = button.getAttribute('data-cancel-sub');
        state.transactions = state.transactions.filter(function (tx) {
          return !(tx.category === 'subscriptions' && tx.merchant === name);
        });
        saveState(state);
        render();
      });
    });
  }
}

window.addEventListener('hashchange', render);
render();
