/* Hearth & Ledger — the five pages. Each view is a function that takes
   the household state and returns HTML for <main id="view">. All figures
   are computed from the transactions, so adding one updates every page. */

'use strict';

/* --- shared helpers -------------------------------------------------- */

function categoryById(state, id) {
  return state.categories.find(function (c) { return c.id === id; }) || { name: id, color: '#999' };
}

function totalIncome(state) {
  return state.income.reduce(function (sum, row) { return sum + row.amount; }, 0);
}

function spentByCategory(state) {
  const spent = {};
  for (const tx of state.transactions) {
    spent[tx.category] = (spent[tx.category] || 0) + tx.amount;
  }
  return spent;
}

function totalSpent(state) {
  return state.transactions.reduce(function (sum, tx) { return sum + tx.amount; }, 0);
}

function totalBudget(state) {
  return state.categories.reduce(function (sum, c) { return sum + c.budget; }, 0);
}

function totalSavedToGoals(state) {
  return state.goals.reduce(function (sum, g) { return sum + g.monthly; }, 0);
}

function statusPill(spent, budget) {
  const ratio = budget > 0 ? spent / budget : 0;
  if (ratio > 1) return '<span class="pill over">Over budget</span>';
  if (ratio >= 0.9) return '<span class="pill watch">Almost there</span>';
  return '<span class="pill ok">On track</span>';
}

function transactionRows(state, list) {
  return list.map(function (tx) {
    const cat = categoryById(state, tx.category);
    return '<tr><td>' + shortDate(tx.date) + '</td>' +
      '<td><span class="cat-dot" style="background:' + cat.color + '"></span>' + esc(tx.merchant) +
      '<br><span class="muted">' + esc(tx.note || '') + '</span></td>' +
      '<td>' + esc(cat.name) + '</td>' +
      '<td class="num">' + money(tx.amount) + '</td></tr>';
  }).join('');
}

/* --- dashboard ------------------------------------------------------- */

function viewDashboard(state) {
  const income = totalIncome(state);
  const spent = totalSpent(state);
  const saved = totalSavedToGoals(state);
  const left = income - spent - saved;
  const budget = totalBudget(state);
  const byCat = spentByCategory(state);
  const slices = state.categories
    .map(function (c) { return { name: c.name, amount: byCat[c.id] || 0, color: c.color }; })
    .filter(function (s) { return s.amount > 0; })
    .sort(function (a, b) { return b.amount - a.amount; });
  const topBudgets = state.categories
    .map(function (c) { return { cat: c, spent: byCat[c.id] || 0 }; })
    .sort(function (a, b) { return (b.spent / b.cat.budget) - (a.spent / a.cat.budget); })
    .slice(0, 5);
  const recent = state.transactions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 8);
  const goalTotal = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
  const goalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);

  return '<section class="page-head"><h1>Good evening, Rivera family</h1>' +
    '<p>November is nearly done: ' + money(spent) + ' spent of ' + money(income) +
    ' earned, ' + money(saved) + ' set aside for goals, and ' + money(left) +
    ' still free. Here is where the month stands.</p></section>' +

    '<section class="grid grid-4" aria-label="Month summary">' +
    '<div class="card stat good"><p class="label">Income</p><p class="value">' + money(income) + '</p>' +
    '<p class="note">Salary, freelance &amp; child benefit</p></div>' +
    '<div class="card stat"><p class="label">Spent</p><p class="value">' + money(spent) + '</p>' +
    '<p class="note">of ' + money(budget) + ' budgeted &middot; <span class="delta-up">' + Math.round((spent / budget) * 100) + '% used</span></p></div>' +
    '<div class="card stat good"><p class="label">Saved to goals</p><p class="value">' + money(saved) + '</p>' +
    '<p class="note">' + money(goalTotal) + ' of ' + money(goalTarget) + ' saved overall</p></div>' +
    '<div class="card stat"><p class="label">Safe to spend</p><p class="value">' + money(left) + '</p>' +
    '<p class="note">Left after spending &amp; saving</p></div>' +
    '</section>' +

    '<section class="grid grid-main" style="margin-top:16px">' +
    '<div class="card"><h2>Where the money went</h2><p class="sub">Spending by category, November 1–26</p>' +
    '<div class="donut-wrap">' + donutChart(slices, spent) +
    '<ul class="legend">' + slices.slice(0, 6).map(function (s) {
      return '<li><span><span class="cat-dot" style="background:' + s.color + '"></span>' + esc(s.name) +
        '</span><span class="amt">' + money(s.amount) + '</span></li>';
    }).join('') + '</ul></div></div>' +

    '<div class="card"><h2>Budgets to watch</h2><p class="sub">Closest to their monthly limit</p>' +
    topBudgets.map(function (row) {
      const pct = Math.min(Math.round((row.spent / row.cat.budget) * 100), 100);
      const cls = row.spent > row.cat.budget ? 'over' : (row.spent / row.cat.budget >= 0.9 ? 'warn' : '');
      return '<div class="budget-row"><span><b>' + esc(row.cat.name) + '</b> ' + statusPill(row.spent, row.cat.budget) +
        '</span><span class="amounts"><b>' + money(row.spent) + '</b> of ' + money(row.cat.budget) + '</span>' +
        '<div class="bar"><i class="' + cls + '" style="width:' + pct + '%"></i></div></div>';
    }).join('') +
    '<p style="margin:12px 0 0"><a href="#/budgets">See all twelve budgets &rarr;</a></p></div>' +
    '</section>' +

    '<section class="grid grid-main" style="margin-top:16px">' +
    '<div class="card"><h2>Recent spending</h2><p class="sub">The latest eight transactions</p>' +
    '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead>' +
    '<tbody>' + transactionRows(state, recent) + '</tbody></table>' +
    '<p style="margin:12px 0 0"><a href="#/transactions">All ' + state.transactions.length + ' transactions &rarr;</a></p></div>' +

    '<div><div class="card"><h2>Goals at a glance</h2><p class="sub">' + money(goalTotal) + ' saved toward ' + money(goalTarget) + '</p>' +
    state.goals.map(function (g) {
      const pct = Math.min(Math.round((g.saved / g.target) * 100), 100);
      return '<div class="budget-row"><span><b>' + esc(g.name) + '</b></span>' +
        '<span class="amounts"><b>' + money(g.saved) + '</b> of ' + money(g.target) + '</span>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div></div>';
    }).join('') +
    '<p style="margin:12px 0 0"><a href="#/goals">Open savings goals &rarr;</a></p></div>' +

    '<div class="card" style="margin-top:16px"><h2>Coming up</h2><p class="sub">Bills due in the next two weeks</p>' +
    state.bills.slice(0, 3).map(function (b) {
      return '<div class="bill-row"><span>' + esc(b.due) + ' &middot; ' + esc(b.name) + '</span><span class="amt">' + money(b.amount) + '</span></div>';
    }).join('') + '</div></div>' +
    '</section>';
}

/* --- transactions ---------------------------------------------------- */

function viewTransactions(state, filter) {
  const query = (filter.q || '').toLowerCase();
  const list = state.transactions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); })
    .filter(function (tx) {
      if (filter.cat && filter.cat !== 'all' && tx.category !== filter.cat) return false;
      if (query && (tx.merchant.toLowerCase().indexOf(query) === -1) && ((tx.note || '').toLowerCase().indexOf(query) === -1)) return false;
      return true;
    });
  const shownTotal = list.reduce(function (s, tx) { return s + tx.amount; }, 0);
  const options = state.categories.map(function (c) {
    return '<option value="' + c.id + '"' + (filter.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
  }).join('');

  return '<section class="page-head"><h1>Transactions</h1>' +
    '<p>Every dollar the family spent in November — ' + state.transactions.length +
    ' records, ' + money(totalSpent(state)) + ' in all. Filter by category, search by shop or note, or add a new one below.</p></section>' +

    '<section class="card"><h2>Add a transaction</h2><p class="sub">It appears at once, and every total on the site updates.</p>' +
    '<form class="inline-form" id="add-tx-form">' +
    '<label class="field">Date<input type="date" name="date" value="2026-11-27" required></label>' +
    '<label class="field">Merchant<input type="text" name="merchant" placeholder="e.g. GreenMart" required maxlength="60"></label>' +
    '<label class="field">Category<select name="category">' + options + '</select></label>' +
    '<label class="field">Amount ($)<input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<button class="btn" type="submit">Add transaction</button>' +
    '</form></section>' +

    '<section class="card" style="margin-top:16px"><h2>All transactions</h2>' +
    '<p class="sub">' + list.length + ' shown &middot; ' + money(shownTotal) + '</p>' +
    '<div class="toolbar"><input class="search" type="search" id="tx-search" placeholder="Search shop or note…" value="' + esc(filter.q || '') + '" aria-label="Search transactions">' +
    '<div class="chips" role="group" aria-label="Filter by category">' +
    '<button class="chip' + ((!filter.cat || filter.cat === 'all') ? ' active' : '') + '" data-cat="all">All</button>' +
    state.categories.map(function (c) {
      return '<button class="chip' + (filter.cat === c.id ? ' active' : '') + '" data-cat="' + c.id + '">' + esc(c.name) + '</button>';
    }).join('') + '</div></div>' +
    (list.length ? '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead>' +
      '<tbody>' + transactionRows(state, list) + '</tbody></table>' :
      '<p>No transactions match that filter. Try another category or clear the search.</p>') +
    '</section>';
}

/* --- budgets --------------------------------------------------------- */

function viewBudgets(state) {
  const byCat = spentByCategory(state);
  const budget = totalBudget(state);
  const spent = totalSpent(state);
  const over = state.categories.filter(function (c) { return (byCat[c.id] || 0) > c.budget; }).length;
  return '<section class="page-head"><h1>Monthly budgets</h1>' +
    '<p>Twelve envelopes for November. ' + money(spent) + ' spent of ' + money(budget) +
    ' budgeted' + (over ? ', with ' + over + ' categor' + (over === 1 ? 'y' : 'ies') + ' over its limit.' : ', and nothing over its limit.') +
    ' Tap a budget to change it — the new limit applies everywhere at once.</p></section>' +

    '<section class="grid grid-2">' +
    state.categories.map(function (c) {
      const s = byCat[c.id] || 0;
      const remaining = c.budget - s;
      const pct = Math.min(Math.round((s / c.budget) * 100), 100);
      const cls = s > c.budget ? 'over' : (s / c.budget >= 0.9 ? 'warn' : '');
      return '<div class="card"><div class="goal-head"><h2><span class="cat-dot" style="background:' + c.color + '"></span>' + esc(c.name) + '</h2>' +
        statusPill(s, c.budget) + '</div>' +
        '<p class="goal-amount">' + money(s) + ' <span class="muted" style="font-size:1rem">of ' + money(c.budget) + '</span></p>' +
        '<div class="bar"><i class="' + cls + '" style="width:' + pct + '%"></i></div>' +
        '<p style="margin:10px 0 0">' + (remaining >= 0 ? '<span class="pos">' + money(remaining) + ' left</span>' : '<span class="neg">' + money(-remaining) + ' over</span>') +
        ' &middot; ' + pct + '% used</p>' +
        '<div class="goal-actions"><label class="field" style="flex:1">Monthly budget ($)' +
        '<input type="number" min="0" step="5" value="' + c.budget + '" data-budget-for="' + c.id + '" aria-label="Monthly budget for ' + esc(c.name) + '"></label>' +
        '<button class="btn small" data-save-budget="' + c.id + '">Save</button></div>' +
        '</div>';
    }).join('') +
    '</section>' +

    '<section class="card" style="margin-top:16px"><h2>How the envelopes work</h2>' +
    '<p class="sub">The Rivera rule, agreed at the kitchen table in January</p>' +
    '<p>Each category gets one envelope of money for the month. When an envelope is empty, spending in that category waits until next month — except housing and utilities, which are paid first and never borrowed from. Anything left in an envelope on the 30th moves to the emergency fund.</p>' +
    '<p style="margin:0">Rent is fixed at ' + money(1850) + '. The other eleven envelopes share ' + money(budget - 1850) + ', and groceries get the biggest share because four people eat three meals a day.</p></section>';
}

/* --- goals ----------------------------------------------------------- */

function viewGoals(state) {
  const goalTotal = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
  const goalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);
  const overall = Math.round((goalTotal / goalTarget) * 100);
  return '<section class="page-head"><h1>Savings goals</h1>' +
    '<p>' + money(goalTotal) + ' saved toward ' + money(goalTarget) + ' across four goals — ' + overall + '% of the way there. ' +
    money(totalSavedToGoals(state)) + ' goes in every month, split between the goals below.</p></section>' +

    '<section class="grid grid-2">' +
    state.goals.map(function (g) {
      const pct = Math.min(Math.round((g.saved / g.target) * 100), 100);
      const left = g.target - g.saved;
      const months = g.monthly > 0 ? Math.ceil(left / g.monthly) : null;
      return '<div class="card"><div class="goal-head"><h2>' + esc(g.name) + '</h2>' +
        '<span class="target">' + pct + '% funded</span></div>' +
        '<p class="goal-amount">' + money(g.saved) + ' <span class="muted" style="font-size:1rem">of ' + money(g.target) + '</span></p>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<p style="margin:10px 0 0">' + money(left) + ' to go &middot; ' + money(g.monthly) + ' a month' +
        (months ? ' &middot; done in about ' + months + ' month' + (months === 1 ? '' : 's') : '') + '</p>' +
        '<p class="muted">' + esc(g.note) + '</p>' +
        '<div class="goal-actions">' +
        '<button class="btn small" data-add-goal="' + g.id + '" data-amount="50">+ $50</button>' +
        '<button class="btn small ghost" data-add-goal="' + g.id + '" data-amount="100">+ $100</button>' +
        '<input type="number" min="1" step="1" placeholder="Other amount" data-goal-amount="' + g.id + '" aria-label="Amount to add to ' + esc(g.name) + '">' +
        '<button class="btn small" data-add-goal-custom="' + g.id + '">Add</button>' +
        '</div></div>';
    }).join('') +
    '</section>' +

    '<section class="card" style="margin-top:16px"><h2>How the family saves</h2>' +
    '<p class="sub">Pay yourselves first — the money moves on payday, not at month end</p>' +
    '<p>On the 1st of the month, ' + money(totalSavedToGoals(state)) + ' leaves the current account before any spending: ' +
    state.goals.map(function (g) { return money(g.monthly) + ' to ' + g.name.toLowerCase(); }).join(', ') + '. ' +
    'The emergency fund comes first because it protects everything else; once it is full in March, its $500 a month moves to the holiday fund.</p>' +
    '<p style="margin:0">The college fund is the slow one — ' + money(6400) + ' of ' + money(20000) + ' — but $150 a month since 2022 has already covered two years of fees at the state college.</p></section>';
}

/* --- insights -------------------------------------------------------- */

function viewInsights(state) {
  const byCat = spentByCategory(state);
  const oct = {};
  state.october.forEach(function (row) { oct[row.id] = row.spent; });
  const rows = state.categories.map(function (c) {
    const now = byCat[c.id] || 0;
    const before = oct[c.id] || 0;
    const change = before > 0 ? Math.round(((now - before) / before) * 100) : 0;
    const changeText = change === 0 ? 'same as Oct' : (change > 0 ? '+' + change + '% vs Oct' : change + '% vs Oct');
    const cls = change > 0 ? 'neg' : 'pos';
    return '<div class="compare-row"><span><span class="cat-dot" style="background:' + c.color + '"></span>' + esc(c.name) + '</span>' +
      compareBars(now, before) +
      '<span class="amt">' + money(now) + '<br><span class="' + cls + '" style="font-size:.82rem">' + changeText + '</span></span></div>';
  }).join('');
  const novTotal = totalSpent(state);
  const octTotal = state.october.reduce(function (s, r) { return s + r.spent; }, 0);
  const subTotal = byCat.subscriptions || 0;

  return '<section class="page-head"><h1>Insights</h1>' +
    '<p>November against October: ' + money(novTotal) + ' spent this month versus ' + money(octTotal) +
    ' last month — ' + money(octTotal - novTotal) + ' less (' + Math.round(((octTotal - novTotal) / octTotal) * 100) + '% down). ' +
    'The green bar is November, the gold bar October.</p></section>' +

    '<section class="grid grid-main">' +
    '<div class="card"><h2>November vs October</h2><p class="sub">Spending by category, month on month</p>' + rows + '</div>' +
    '<div><div class="card"><h2>Subscriptions</h2><p class="sub">' + money(subTotal) + ' a month across six services</p>' +
    '<table><thead><tr><th>Service</th><th class="num">Monthly</th><th></th></tr></thead><tbody>' +
    state.transactions.filter(function (tx) { return tx.category === 'subscriptions'; })
      .map(function (tx) {
        return '<tr data-sub-row="' + esc(tx.merchant) + '"><td>' + esc(tx.merchant) + '<br><span class="muted">' + esc(tx.note || '') + '</span></td>' +
          '<td class="num">' + money(tx.amount) + '</td>' +
          '<td class="num"><button class="btn small ghost" data-cancel-sub="' + esc(tx.merchant) + '">Cancel</button></td></tr>';
      }).join('') +
    '</tbody></table>' +
    '<p style="margin:12px 0 0">Cancelling removes the subscription from the list and from the monthly total.</p></div>' +

    '<div class="card" style="margin-top:16px"><div class="callout"><b>Biggest easy win:</b> PhotoVault at $30 a month. Its annual plan costs $300 a year — $60 saved, for the same 2 TB of family photos.</div></div>' +
    '</div></section>' +

    '<section class="card" style="margin-top:16px"><h2>Five things the numbers say</h2><p class="sub">Read on the 26th, with four days of the month left</p>' +
    '<ul class="tips">' + state.tips.map(function (t) {
      return '<li><b>' + esc(t.title) + '.</b> ' + esc(t.body) + '</li>';
    }).join('') + '</ul></section>';
}
