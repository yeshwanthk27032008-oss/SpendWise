
document.addEventListener("DOMContentLoaded", () => {
  // ELEMENTS
  const $ = (id) => document.getElementById(id);

  const elements = {
    welcomeScreen: $("welcomeScreen"),
    totalBalance: $("totalBalance"),
    totalIncome: $("totalIncome"),
    totalExpense: $("totalExpense"),
    transactionList: $("transactionList"),
    clearTransactions: $("clearTransactions"),

    budgetSpent: $("budgetSpent"),
    budgetLimitText: $("budgetLimitText"),
    budgetProgress: $("budgetProgress"),
    budgetMessage: $("budgetMessage"),
    budgetRemaining: $("budgetRemaining"),
    editBudget: $("editBudget"),

    addIncomeBtn: $("addIncomeBtn"),
    addExpenseBtn: $("addExpenseBtn"),

    monthlyIncome: $("monthlyIncome"),
    monthlyExpense: $("monthlyExpense"),
    monthlySavings: $("monthlySavings"),

    transactionModal: $("transactionModal"),
    closeModal: $("closeModal"),
    modalTitle: $("modalTitle"),
    transactionForm: $("transactionForm"),
    transactionType: $("transactionType"),
    description: $("description"),
    amount: $("amount"),
    category: $("category"),
    transactionDate: $("transactionDate"),

    budgetModal: $("budgetModal"),
    closeBudgetModal: $("closeBudgetModal"),
    budgetForm: $("budgetForm"),
    newBudget: $("newBudget")
  };

  // STORAGE
  let transactions = JSON.parse(
    localStorage.getItem("spendwise_transactions") || "[]"
  );

  let monthlyBudget = Number(
    localStorage.getItem("spendwise_monthly_budget") || 10000
  );

  if (!Array.isArray(transactions)) transactions = [];
  if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) {
    monthlyBudget = 10000;
  }

  // HELPERS
  const saveData = () => {
    localStorage.setItem(
      "spendwise_transactions",
      JSON.stringify(transactions)
    );

    localStorage.setItem(
      "spendwise_monthly_budget",
      String(monthlyBudget)
    );
  };

  const money = (value) =>
    "₹" + Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  if (elements.transactionDate) {
    elements.transactionDate.value = todayString;
  }

  // ANIMATED MONEY COUNTERS
  function animateValue(element, target) {
    if (!element) return;

    const duration = 900;
    const start = performance.now();

    const previous = Number(
      element.dataset.currentValue || 0
    );

    function update(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      const value = previous + (target - previous) * eased;

      element.textContent = money(value);

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = money(target);
        element.dataset.currentValue = String(target);
      }
    }

    requestAnimationFrame(update);
  }

  // MONTHLY DATA
  function getMonthlyTransactions() {
    const month = today.getMonth();
    const year = today.getFullYear();

    return transactions.filter((item) => {
      const date = new Date(item.date + "T00:00:00");

      return (
        date.getMonth() === month &&
        date.getFullYear() === year
      );
    });
  }

  function calculateTotals() {
    const monthly = getMonthlyTransactions();

    const income = monthly
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const expense = monthly
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    return {
      income,
      expense,
      balance: income - expense
    };
  }

  // DASHBOARD
  function updateDashboard() {
    const totals = calculateTotals();

    animateValue(elements.totalIncome, totals.income);
    animateValue(elements.totalExpense, totals.expense);
    animateValue(elements.totalBalance, totals.balance);

    if (elements.monthlyIncome) {
      elements.monthlyIncome.textContent = money(totals.income);
    }

    if (elements.monthlyExpense) {
      elements.monthlyExpense.textContent = money(totals.expense);
    }

    if (elements.monthlySavings) {
      elements.monthlySavings.textContent = money(totals.balance);
    }

    updateBudget(totals.expense);
    renderTransactions();
    updateCharts();
  }

  // TRANSACTIONS
  function renderTransactions() {
    if (!elements.transactionList) return;

    const sorted = [...transactions].sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );

    if (sorted.length === 0) {
      elements.transactionList.innerHTML = `
        <p style="text-align:center;padding:25px;color:#8fa1bb;">
          No transactions yet. Add your first transaction!
        </p>
      `;
      return;
    }

    elements.transactionList.innerHTML = sorted.map((item) => `
      <div class="transaction-item">
        <div>
          <strong>${escapeHTML(item.description)}</strong>
          <small>
            ${escapeHTML(item.category)} · ${escapeHTML(item.date)}
          </small>
        </div>

        <div>
          <strong class="${item.type === "income" ? "income" : "expense"}">
            ${item.type === "income" ? "+" : "-"}${money(item.amount)}
          </strong>

          <button
            type="button"
            class="delete-transaction"
            data-id="${escapeHTML(item.id)}"
            aria-label="Delete transaction"
          >✕</button>
        </div>
      </div>
    `).join("");
  }

  function addTransaction(event) {
    event.preventDefault();

    const description = elements.description?.value.trim();
    const amount = Number(elements.amount?.value);
    const type = elements.transactionType?.value;
    const category = elements.category?.value;
    const date = elements.transactionDate?.value;

    if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
      alert("Please enter valid transaction details.");
      return;
    }

    if (!["income", "expense"].includes(type)) {
      alert("Please select a valid transaction type.");
      return;
    }

    transactions.push({
      id: Date.now().toString() + Math.random().toString(16).slice(2),
      description,
      amount,
      type,
      category: category || "Other",
      date
    });

    saveData();
    elements.transactionForm.reset();

    if (elements.transactionDate) {
      elements.transactionDate.value = todayString;
    }

    closeTransactionModal();
    updateDashboard();
  }

  function deleteTransaction(id) {
    transactions = transactions.filter(
      (item) => String(item.id) !== String(id)
    );

    saveData();
    updateDashboard();
  }

  // BUDGET
  function updateBudget(expense) {
    if (elements.budgetSpent) {
      elements.budgetSpent.textContent = money(expense);
    }

    if (elements.budgetLimitText) {
      elements.budgetLimitText.textContent = money(monthlyBudget);
    }

    const percentage = monthlyBudget > 0
      ? (expense / monthlyBudget) * 100
      : expense > 0 ? 100 : 0;

    if (elements.budgetProgress) {
      elements.budgetProgress.style.width =
        Math.min(percentage, 100) + "%";

      elements.budgetProgress.style.background =
        percentage >= 100 ? "#ff647c" : "";
    }

    if (elements.budgetRemaining) {
      elements.budgetRemaining.textContent =
        money(Math.max(monthlyBudget - expense, 0));
    }

    if (elements.budgetMessage) {
      if (expense > monthlyBudget) {
        elements.budgetMessage.textContent =
          "Warning! You have exceeded your monthly budget.";
      } else if (percentage >= 80) {
        elements.budgetMessage.textContent =
          "Careful! You are close to your budget limit.";
      } else {
        elements.budgetMessage.textContent =
          "Great! You are managing your budget well.";
      }
    }
  }

  function saveBudget(event) {
    event.preventDefault();

    const value = Number(elements.newBudget?.value);

    if (!Number.isFinite(value) || value <= 0) {
      alert("Please enter a valid budget amount.");
      return;
    }

    monthlyBudget = value;
    saveData();
    closeBudgetModal();
    updateDashboard();
  }

  // MODALS
  function openTransactionModal(type) {
    if (!elements.transactionModal) return;

    if (elements.transactionType) {
      elements.transactionType.value = type;
    }

    if (elements.modalTitle) {
      elements.modalTitle.textContent =
        type === "income" ? "Add Income" : "Add Expense";
    }

    if (elements.transactionDate) {
      elements.transactionDate.value = todayString;
    }

    elements.transactionModal.classList.add("show");
  }

  function closeTransactionModal() {
    elements.transactionModal?.classList.remove("show");
  }

  function openBudgetModal() {
    if (!elements.budgetModal) return;

    if (elements.newBudget) {
      elements.newBudget.value = monthlyBudget;
    }

    elements.budgetModal.classList.add("show");
  }

  function closeBudgetModal() {
    elements.budgetModal?.classList.remove("show");
  }

  // BUTTON EVENTS
  elements.addIncomeBtn?.addEventListener("click", () => {
    openTransactionModal("income");
  });

  elements.addExpenseBtn?.addEventListener("click", () => {
    openTransactionModal("expense");
  });

  elements.closeModal?.addEventListener("click", closeTransactionModal);

  elements.closeBudgetModal?.addEventListener(
    "click",
    closeBudgetModal
  );

  elements.editBudget?.addEventListener("click", openBudgetModal);

  elements.transactionForm?.addEventListener(
    "submit",
    addTransaction
  );

  elements.budgetForm?.addEventListener(
    "submit",
    saveBudget
  );

  elements.transactionList?.addEventListener("click", (event) => {
    const button = event.target.closest(".delete-transaction");

    if (button) {
      deleteTransaction(button.dataset.id);
    }
  });

  elements.clearTransactions?.addEventListener("click", () => {
    if (transactions.length === 0) {
      alert("There are no transactions to clear.");
      return;
    }

    if (confirm("Are you sure you want to delete all transactions?")) {
      transactions = [];
      saveData();
      updateDashboard();
    }
  });

  // CLOSE MODAL WHEN CLICKING OUTSIDE
  elements.transactionModal?.addEventListener("click", (event) => {
    if (event.target === elements.transactionModal) {
      closeTransactionModal();
    }
  });

  elements.budgetModal?.addEventListener("click", (event) => {
    if (event.target === elements.budgetModal) {
      closeBudgetModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeTransactionModal();
      closeBudgetModal();
    }
  });

  // CHARTS
  let incomeExpenseChart = null;
  let expenseCategoryChart = null;

  function updateCharts() {
    if (typeof Chart === "undefined") return;

    const barCanvas = $("incomeExpenseChart");
    const doughnutCanvas = $("expenseCategoryChart");

    const monthly = getMonthlyTransactions();

    if (barCanvas) {
      const income = monthly
        .filter((item) => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const expense = monthly
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
      }

      incomeExpenseChart = new Chart(barCanvas, {
        type: "bar",
        data: {
          labels: ["Income", "Expenses"],
          datasets: [{
            label: "Amount",
            data: [income, expense],
            backgroundColor: ["#22c58b", "#ff647c"],
            borderRadius: 9,
            borderSkipped: false
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: {
              ticks: { color: "#a9b8cc" },
              grid: { display: false }
            },
            y: {
              beginAtZero: true,
              ticks: { color: "#a9b8cc" },
              grid: { color: "#ffffff12" }
            }
          }
        }
      });
    }

    if (doughnutCanvas) {
      const categories = {};

      monthly
        .filter((item) => item.type === "expense")
        .forEach((item) => {
          categories[item.category] =
            (categories[item.category] || 0) + Number(item.amount);
        });

      if (expenseCategoryChart) {
        expenseCategoryChart.destroy();
      }

      expenseCategoryChart = new Chart(doughnutCanvas, {
        type: "doughnut",
        data: {
          labels: Object.keys(categories).length
            ? Object.keys(categories)
            : ["No expenses"],
          datasets: [{
            data: Object.keys(categories).length
              ? Object.values(categories)
              : [1],
            backgroundColor: [
              "#22c58b",
              "#5c91ff",
              "#ff647c",
              "#f6c85f",
              "#a78bfa",
              "#38bdf8"
            ],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          cutout: "65%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#a9b8cc",
                padding: 15
              }
            }
          }
        }
      });
    }
  }

  // SMOOTH NAVIGATION
  document.querySelectorAll(".sidebar nav a").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".sidebar nav a").forEach((item) => {
        item.classList.remove("active");
      });

      link.classList.add("active");
    });
  });

  // WELCOME SCREEN
  if (elements.welcomeScreen) {
    setTimeout(() => {
      elements.welcomeScreen.style.opacity = "0";
      elements.welcomeScreen.style.visibility = "hidden";
      elements.welcomeScreen.style.pointerEvents = "none";
    }, 2800);
  }

  // INITIAL LOAD
  updateDashboard();

  console.log("SpendWise initialized successfully!");
});
