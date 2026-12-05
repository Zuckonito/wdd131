const STORAGE_KEYS = {
  budget: `clearbudget_monthly_limit`,
  expenses: `clearbudget_expenses`
};

const CATEGORIES = [`Food`, `Transport`, `Housing`, `Utilities`, `Entertainment`];

const DEFAULT_EXPENSES = [
  { id: `exp-1`, name: `Supermarket`, amount: 120, category: `Food`, date: `2026-12-01` },
  { id: `exp-2`, name: `Electric Bill`, amount: 85, category: `Utilities`, date: `2026-12-02` },
  { id: `exp-3`, name: `Gas Station`, amount: 45, category: `Transport`, date: `2026-12-03` }
];

function loadBudget() {
  const saved = Number(localStorage.getItem(STORAGE_KEYS.budget));
  return Number.isFinite(saved) && saved > 0 ? saved : 1000;
}

function saveBudget(amount) {
  localStorage.setItem(STORAGE_KEYS.budget, `${amount}`);
}

function loadExpenses() {
  const raw = localStorage.getItem(STORAGE_KEYS.expenses);
  if (!raw) {
    localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(DEFAULT_EXPENSES));
    return [...DEFAULT_EXPENSES];
  }
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

function saveExpenses(expenses) {
  localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
}

function formatMoney(value) {
  const sign = value < 0 ? `-` : ``;
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

function buildCategoryTotals(expenses) {
  return CATEGORIES.map((category) => {
    const matches = expenses.filter((item) => item.category === category);
    const total = matches.reduce((sum, item) => sum + item.amount, 0);
    return { category, count: matches.length, total };
  });
}

function setupNavigation() {
  const yearEl = document.querySelector(`#current-year`);
  if (yearEl) {
    yearEl.textContent = `${new Date().getFullYear()}`;
  }

  const toggle = document.querySelector(`#menu-toggle`);
  const nav = document.querySelector(`#primary-nav`);
  if (!toggle || !nav) return;

  toggle.addEventListener(`click`, () => {
    const isOpen = nav.classList.toggle(`open`);
    toggle.setAttribute(`aria-expanded`, `${isOpen}`);
  });
}

function renderTracker() {
  const budget = loadBudget();
  const expenses = loadExpenses();
  const filterSelect = document.querySelector(`#category-filter`);
  const selectedCategory = filterSelect ? filterSelect.value : `All`;

  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const remaining = budget - totalSpent;
  const percentUsed = budget > 0 ? Math.round((totalSpent / budget) * 100) : 0;

  document.querySelector(`#total-budget-display`).textContent = `${formatMoney(budget)}`;
  document.querySelector(`#total-spent-display`).textContent = `${formatMoney(totalSpent)}`;

  const remainingEl = document.querySelector(`#remaining-display`);
  remainingEl.textContent = `${formatMoney(remaining)}`;
  remainingEl.classList.toggle(`over-budget`, remaining < 0);

  document.querySelector(`#usage-percent-display`).textContent = `${percentUsed}% of budget used`;

  const statusEl = document.querySelector(`#budget-status-display`);
  if (remaining < 0) {
    statusEl.textContent = `Over budget by ${formatMoney(Math.abs(remaining))}.`;
  } else if (percentUsed >= 80) {
    statusEl.textContent = `Close to your monthly limit.`;
  } else {
    statusEl.textContent = `On track for this month.`;
  }

  const visibleExpenses = selectedCategory === `All`
    ? expenses
    : expenses.filter((item) => item.category === selectedCategory);

  const listEl = document.querySelector(`#expense-list`);
  if (visibleExpenses.length === 0) {
    listEl.innerHTML = `<li class="muted">No expenses match this view.</li>`;
  } else {
    listEl.innerHTML = visibleExpenses
      .map(
        (item) => `
          <li class="expense-item">
            <div>
              <strong>${item.name}</strong>
              <span class="expense-meta">${item.category} &middot; ${item.date}</span>
            </div>
            <span class="expense-amount">${formatMoney(item.amount)}</span>
            <button type="button" class="delete-btn" data-id="${item.id}" aria-label="Delete ${item.name}">X</button>
          </li>`
      )
      .join(``);
  }

  const topCategoryEl = document.querySelector(`#top-category-display`);
  const ranked = buildCategoryTotals(expenses).sort((a, b) => b.total - a.total);
  if (ranked[0] && ranked[0].total > 0) {
    const share = totalSpent > 0 ? Math.round((ranked[0].total / totalSpent) * 100) : 0;
    topCategoryEl.textContent = `Highest category: ${ranked[0].category} (${formatMoney(ranked[0].total)}, ${share}% of spending).`;
  } else {
    topCategoryEl.textContent = `No expenses logged yet.`;
  }
}

function initTrackerPage() {
  const dateInput = document.querySelector(`#expense-date`);
  if (dateInput) {
    dateInput.value = `${new Date().toISOString().slice(0, 10)}`;
  }

  const budgetInput = document.querySelector(`#budget-input`);
  if (budgetInput) {
    budgetInput.value = `${loadBudget()}`;
  }

  document.querySelector(`#budget-form`).addEventListener(`submit`, (event) => {
    event.preventDefault();
    const nextBudget = Number(budgetInput.value);
    if (!Number.isFinite(nextBudget) || nextBudget <= 0) return;
    saveBudget(nextBudget);
    renderTracker();
  });

  document.querySelector(`#expense-form`).addEventListener(`submit`, (event) => {
    event.preventDefault();
    const nameEl = document.querySelector(`#expense-name`);
    const amountEl = document.querySelector(`#expense-amount`);
    const categoryEl = document.querySelector(`#expense-category`);
    const feedbackEl = document.querySelector(`#form-feedback`);

    const name = nameEl.value.trim();
    const amount = Number(amountEl.value);
    const category = categoryEl.value;
    const date = dateInput.value;

    if (!name || !category || !Number.isFinite(amount) || amount <= 0) {
      feedbackEl.textContent = `Enter a description, category, and positive amount.`;
      return;
    }

    const expenses = loadExpenses();
    expenses.unshift({
      id: `exp-${Date.now()}`,
      name,
      amount,
      category,
      date
    });

    saveExpenses(expenses);
    event.target.reset();
    dateInput.value = `${new Date().toISOString().slice(0, 10)}`;
    feedbackEl.textContent = `Saved ${name} (${formatMoney(amount)}).`;
    renderTracker();
  });

  document.querySelector(`#category-filter`).addEventListener(`change`, renderTracker);

  document.querySelector(`#expense-list`).addEventListener(`click`, (event) => {
    const target = event.target.closest(`.delete-btn`);
    if (!target) return;
    const updated = loadExpenses().filter((item) => item.id !== target.dataset.id);
    saveExpenses(updated);
    renderTracker();
  });

  renderTracker();
}

function renderReportPage() {
  const budget = loadBudget();
  const expenses = loadExpenses();
  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const remaining = budget - totalSpent;
  const breakdown = buildCategoryTotals(expenses);

  document.querySelector(`#report-budget`).textContent = `${formatMoney(budget)}`;
  document.querySelector(`#report-spent`).textContent = `${formatMoney(totalSpent)}`;
  document.querySelector(`#report-remaining`).textContent = `${formatMoney(remaining)}`;

  document.querySelector(`#category-breakdown-body`).innerHTML = breakdown
    .map((row) => {
      const share = totalSpent > 0 ? Math.round((row.total / totalSpent) * 100) : 0;
      return `
        <tr>
          <td>${row.category}</td>
          <td>${row.count}</td>
          <td>${formatMoney(row.total)}</td>
          <td>${share}%</td>
        </tr>`;
    })
    .join(``);

  const lines = breakdown.map((row) => `- ${row.category}: ${formatMoney(row.total)} (${row.count})`);
  const summaryText = [
    `ClearBudget Summary`,
    `Budget: ${formatMoney(budget)}`,
    `Spent: ${formatMoney(totalSpent)}`,
    `Remaining: ${formatMoney(remaining)}`,
    `By Category:`,
    ...lines
  ].join(`\n`);

  document.querySelector(`#text-report-output`).textContent = `${summaryText}`;
}

function initReportPage() {
  const feedbackEl = document.querySelector(`#report-feedback`);

  document.querySelector(`#copy-report-btn`).addEventListener(`click`, async () => {
    const text = document.querySelector(`#text-report-output`).textContent;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      feedbackEl.textContent = `Summary copied to clipboard.`;
    } else {
      feedbackEl.textContent = `Select the summary box to copy it manually.`;
    }
  });

  document.querySelector(`#clear-data-btn`).addEventListener(`click`, () => {
    saveExpenses([]);
    feedbackEl.textContent = `All saved expenses were cleared.`;
    renderReportPage();
  });

  renderReportPage();
}

function initGuidePage() {
  const budget = loadBudget();
  const targets = [
    { label: `Needs (50%)`, ratio: 0.5, note: `Housing, utilities, groceries, transit` },
    { label: `Wants (30%)`, ratio: 0.3, note: `Entertainment, dining out, upgrades` },
    { label: `Savings (20%)`, ratio: 0.2, note: `Emergency fund and debt payoff` }
  ];

  document.querySelector(`#split-output`).innerHTML = targets
    .map(
      (item) => `
        <div class="split-item">
          <strong>${item.label}</strong>
          <p class="metric">${formatMoney(budget * item.ratio)}</p>
          <p class="muted">${item.note}</p>
        </div>`
    )
    .join(``);
}

setupNavigation();

const currentPage = document.body.dataset.page;
if (currentPage === `tracker`) {
  initTrackerPage();
} else if (currentPage === `report`) {
  initReportPage();
} else if (currentPage === `guide`) {
  initGuidePage();
}