import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const API_URL = `${BASE_URL}/api/expenses`;
const API_URL_EARNINGS = `${BASE_URL}/api/earnings`;

const CATEGORIES = [
  { value: "Food", emoji: "🍔", color: "food" },
  { value: "Transport", emoji: "🚗", color: "transport" },
  { value: "Entertainment", emoji: "🎮", color: "entertainment" },
  { value: "Shopping", emoji: "🛍️", color: "shopping" },
  { value: "Bills", emoji: "📄", color: "bills" },
  { value: "Health", emoji: "💊", color: "health" },
  { value: "Other", emoji: "📦", color: "other" },
];

const CURRENCIES = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
};

const getTodayDateStr = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toDateInputValue = (dateValue) => {
  if (!dateValue) return getTodayDateStr();
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return getTodayDateStr();
  return parsed.toISOString().split("T")[0];
};

const formatDisplayDate = (dateValue) => {
  const isoDay = toDateInputValue(dateValue);
  const [y, m, d] = isoDay.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString();
};

const extractErrorMessage = (err, fallback) => {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === "ERR_NETWORK") {
    return `Cannot reach the server at ${BASE_URL}. Make sure the backend is running.`;
  }
  return err.message || fallback;
};

const loadSavedSettings = () => {
  try {
    const saved = localStorage.getItem("wealthwise_settings");
    return saved ? JSON.parse(saved) : { name: "User", currency: "USD" };
  } catch {
    return { name: "User", currency: "USD" };
  }
};

export default function Dashboard() {
  const [expenses, setExpenses] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showModal, setShowModal] = useState(false);
  const [showEarningModal, setShowEarningModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [editingEarning, setEditingEarning] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState("");
  const [modalError, setModalError] = useState("");

  // Persistent User Settings
  const [userSettings, setUserSettings] = useState(loadSavedSettings);

  const [formData, setFormData] = useState({
    amount: "",
    category: "Food",
    description: "",
    date: getTodayDateStr(),
  });

  const [earningFormData, setEarningFormData] = useState({
    amount: "",
    description: "",
    date: getTodayDateStr(),
  });

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    setApiError("");
    try {
      const [expRes, earnRes] = await Promise.all([
        axios.get(API_URL, { timeout: 20000 }),
        axios.get(API_URL_EARNINGS, { timeout: 20000 }),
      ]);
      setExpenses(Array.isArray(expRes.data) ? expRes.data : []);
      setEarnings(Array.isArray(earnRes.data) ? earnRes.data : []);
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setApiError(extractErrorMessage(err, "Failed to load transactions."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const openAddExpenseModal = () => {
    setEditingExpense(null);
    setModalError("");
    setFormData({ amount: "", category: "Food", description: "", date: getTodayDateStr() });
    setShowModal(true);
  };

  const openAddEarningModal = () => {
    setEditingEarning(null);
    setModalError("");
    setEarningFormData({ amount: "", description: "", date: getTodayDateStr() });
    setShowEarningModal(true);
  };

  const handleSaveSettings = () => {
    localStorage.setItem("wealthwise_settings", JSON.stringify(userSettings));
    showToast("✅ Settings Saved!");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError("");
    const parsedAmount = Number(formData.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setModalError("Please enter a valid amount greater than 0.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = { ...formData, amount: parsedAmount };
      if (editingExpense) {
        await axios.put(`${API_URL}/${editingExpense._id}`, payload);
      } else {
        await axios.post(API_URL, payload);
      }
      setShowModal(false);
      setEditingExpense(null);
      setFormData({ amount: "", category: "Food", description: "", date: getTodayDateStr() });
      await fetchAllData();
      showToast(editingExpense ? "✅ Expense updated!" : "✅ Expense recorded!");
    } catch (err) {
      setModalError(extractErrorMessage(err, "Error saving expense."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEarningSubmit = async (e) => {
    e.preventDefault();
    setModalError("");
    const parsedAmount = Number(earningFormData.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setModalError("Please enter a valid amount greater than 0.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = { ...earningFormData, amount: parsedAmount };
      if (editingEarning) {
        await axios.put(`${API_URL_EARNINGS}/${editingEarning._id}`, payload);
      } else {
        await axios.post(API_URL_EARNINGS, payload);
      }
      setShowEarningModal(false);
      setEditingEarning(null);
      setEarningFormData({ amount: "", description: "", date: getTodayDateStr() });
      await fetchAllData();
      showToast(editingEarning ? "✅ Earning updated!" : "✅ Earning recorded!");
    } catch (err) {
      setModalError(extractErrorMessage(err, "Error saving earning."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEarningEdit = (earning) => {
    setEditingEarning(earning);
    setModalError("");
    setEarningFormData({
      amount: String(earning.amount),
      description: earning.description || "",
      date: toDateInputValue(earning.date),
    });
    setShowEarningModal(true);
  };

  const handleEarningDelete = async (id) => {
    if (!window.confirm("Delete this earning?")) return;
    try {
      await axios.delete(`${API_URL_EARNINGS}/${id}`);
      await fetchAllData();
      showToast("🗑️ Earning deleted");
    } catch (err) {
      showToast(extractErrorMessage(err, "Error deleting earning"), "error");
    }
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setModalError("");
    setFormData({
      amount: String(expense.amount),
      category: expense.category,
      description: expense.description || "",
      date: toDateInputValue(expense.date),
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this expense?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      await fetchAllData();
      showToast("🗑️ Expense deleted");
    } catch (err) {
      showToast(extractErrorMessage(err, "Error deleting expense"), "error");
    }
  };

  const handleExportCSV = () => {
    setShowExportModal(true);
  };

  const confirmExport = async () => {
    setShowExportModal(false);
    try {
      const res = await axios.get(`${API_URL}/export/csv`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "text/csv;charset=utf-8;" }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "expenses.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast("📤 Expenses exported!");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to export CSV"), "error");
    }
  };

  const getCategoryData = (cat) => CATEGORIES.find((c) => c.value === cat) || CATEGORIES[6];
  const currencySymbol = CURRENCIES[userSettings.currency] || "$";

  // Calculations
  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const isCurrentMonth = (dateStr) => toDateInputValue(dateStr).slice(0, 7) === currentMonthKey;

  const monthlySpent = expenses
    .filter((e) => isCurrentMonth(e.date))
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const monthlyEarned = earnings
    .filter((e) => isCurrentMonth(e.date))
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const monthlyBalance = monthlyEarned - monthlySpent;

  const categoryTotals = CATEGORIES.map((cat) => ({
    ...cat,
    total: expenses
      .filter((e) => e.category === cat.value)
      .reduce((s, e) => s + Number(e.amount || 0), 0),
  })).filter((c) => c.total > 0);

  // Merge transactions for list
  const allTransactions = [
    ...expenses.map((e) => ({ ...e, type: "expense" })),
    ...earnings.map((e) => ({ ...e, type: "earning", category: "Income" })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  const renderTransactionRow = (item) => {
    const isExpense = item.type === "expense";
    const cat = isExpense ? getCategoryData(item.category) : { emoji: "💰", color: "success" };

    return (
      <div key={`${item.type}-${item._id}`} className="expense-item">
        <div
          className="expense-category-badge"
          style={!isExpense ? { background: "rgba(16, 185, 129, 0.2)", color: "#10b981" } : {}}
        >
          {isExpense ? <span className={`badge-${cat.color}`}>{cat.emoji}</span> : "💰"}
        </div>
        <div className="expense-details">
          <div className="expense-category">{isExpense ? item.category : "Earnings"}</div>
          <div className="expense-description">{item.description || "No description"}</div>
        </div>
        <div className="expense-meta">
          <div
            className="expense-amount"
            style={{ color: isExpense ? "var(--text-primary)" : "var(--success)" }}
          >
            {isExpense ? "-" : "+"}
            {currencySymbol}
            {Number(item.amount || 0).toFixed(2)}
          </div>
          <div className="expense-date">{formatDisplayDate(item.date)}</div>
        </div>
        <div className="expense-actions">
          {isExpense ? (
            <>
              <button className="btn btn-secondary btn-icon" title="Edit expense" onClick={() => handleEdit(item)}>✏️</button>
              <button className="btn btn-danger btn-icon" title="Delete expense" onClick={() => handleDelete(item._id)}>🗑️</button>
            </>
          ) : (
            <>
              <button className="btn btn-secondary btn-icon" title="Edit earning" onClick={() => handleEarningEdit(item)}>✏️</button>
              <button className="btn btn-danger btn-icon" title="Delete earning" onClick={() => handleEarningDelete(item._id)}>🗑️</button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          💰 <span>WealthWise</span>
        </div>
        <div style={{ marginBottom: "2rem", padding: "0 0.5rem", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          Hi, <strong style={{ color: "var(--text-primary)" }}>{userSettings.name}</strong>
        </div>
        <nav>
          <button className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`} onClick={() => setActiveTab("dashboard")}>
            📊 Dashboard
          </button>
          <button className={`nav-item ${activeTab === "transactions" ? "active" : ""}`} onClick={() => setActiveTab("transactions")}>
            💼 Transactions
          </button>
          <button className="nav-item" onClick={handleExportCSV}>
            📤 Export CSV
          </button>
          <button className={`nav-item ${activeTab === "profile" ? "active" : ""}`} onClick={() => setActiveTab("profile")}>
            👤 Profile
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Mobile Navigation */}
        <div className="mobile-nav">
          <button className={`btn btn-sm ${activeTab === "dashboard" ? "btn-primary" : "btn-secondary"}`} onClick={() => setActiveTab("dashboard")}>
            📊 Dashboard
          </button>
          <button className={`btn btn-sm ${activeTab === "transactions" ? "btn-primary" : "btn-secondary"}`} onClick={() => setActiveTab("transactions")}>
            💼 Transactions
          </button>
          <button className="btn btn-sm btn-secondary" onClick={handleExportCSV}>
            📤 Export
          </button>
          <button className={`btn btn-sm ${activeTab === "profile" ? "btn-primary" : "btn-secondary"}`} onClick={() => setActiveTab("profile")}>
            👤 Profile
          </button>
        </div>

        {/* Backend Connection Error Banner */}
        {apiError && (
          <div className="alert-error">
            <div>
              <strong>⚠️ Connection issue:</strong> {apiError}
            </div>
            <button className="btn btn-secondary btn-sm" onClick={fetchAllData}>
              Retry
            </button>
          </div>
        )}

        {activeTab === "dashboard" && (
          <>
            <div className="page-header">
              <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Dashboard</h1>
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                <button className="btn btn-secondary" onClick={openAddEarningModal}>
                  + Add Earning
                </button>
                <button className="btn btn-primary" onClick={openAddExpenseModal}>
                  + Add Expense
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Total Spent</div>
                <div className="stat-value">{currencySymbol}{totalSpent.toFixed(2)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">This Month (Balance)</div>
                <div className="stat-value" style={{ color: monthlyBalance >= 0 ? "var(--success)" : "var(--danger)" }}>
                  {monthlyBalance < 0 ? "-" : "+"}{currencySymbol}{Math.abs(monthlyBalance).toFixed(2)}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Transactions</div>
                <div className="stat-value">{allTransactions.length}</div>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Spending by Category</h2>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                {categoryTotals.map((cat) => (
                  <div key={cat.value} className={`category-summary-pill badge-${cat.color}`}>
                    {cat.emoji} {cat.value}: {currencySymbol}{cat.total.toFixed(2)}
                  </div>
                ))}
                {categoryTotals.length === 0 && <p style={{ color: "var(--text-secondary)" }}>No expenses yet</p>}
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Recent Transactions</h2>
                <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab("transactions")}>View All</button>
              </div>
              <div className="expense-list">
                {isLoading && allTransactions.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">⏳</div>
                    <p>Loading transactions...</p>
                  </div>
                ) : (
                  <>
                    {allTransactions.slice(0, 5).map(renderTransactionRow)}
                    {allTransactions.length === 0 && (
                      <div className="empty-state">
                        <div className="empty-state-icon">📝</div>
                        <p>No activity yet.</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* Transactions Tab */}
        {activeTab === "transactions" && (
          <>
            <div className="page-header">
              <h1 style={{ fontSize: "1.75rem", fontWeight: "700" }}>All Transactions</h1>
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                <button className="btn btn-secondary" onClick={openAddEarningModal}>
                  + Add Earning
                </button>
                <button className="btn btn-primary" onClick={openAddExpenseModal}>
                  + Add Expense
                </button>
              </div>
            </div>

            <div className="card">
              <div className="expense-list">
                {isLoading && allTransactions.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">⏳</div>
                    <p>Loading transactions...</p>
                  </div>
                ) : (
                  <>
                    {allTransactions.map(renderTransactionRow)}
                    {allTransactions.length === 0 && (
                      <div className="empty-state">
                        <div className="empty-state-icon">📝</div>
                        <p>No activity yet.</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === "profile" && (
          <>
            <h1 style={{ fontSize: "1.75rem", fontWeight: "700", marginBottom: "1.5rem" }}>Profile Settings</h1>
            <div className="card">
              <div className="form-group">
                <label className="form-label">Display Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Your Name"
                  value={userSettings.name}
                  onChange={(e) => setUserSettings({ ...userSettings, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <select
                  className="form-select"
                  value={userSettings.currency}
                  onChange={(e) => setUserSettings({ ...userSettings, currency: e.target.value })}
                >
                  <option value="USD">$ USD</option>
                  <option value="EUR">€ EUR</option>
                  <option value="GBP">£ GBP</option>
                  <option value="INR">₹ INR</option>
                </select>
              </div>
              <button className="btn btn-primary" onClick={handleSaveSettings}>Save Settings</button>
            </div>
            <div className="card" style={{ marginTop: "1.5rem" }}>
              <h2 className="card-title" style={{ marginBottom: "1rem" }}>🤖 AI Spending Tips</h2>
              <div style={{ background: "var(--bg-glass)", padding: "1rem", borderRadius: "var(--radius-md)", marginBottom: "0.75rem" }}>
                💡 <strong>Tip:</strong> {monthlyBalance < 0 ? "You're spending more than you earn this month!" : "Great job saving money this month!"}
              </div>
            </div>
          </>
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            style={{
              position: "fixed",
              bottom: "20px",
              right: "20px",
              background: toast.type === "error" ? "var(--danger)" : "var(--success)",
              color: "white",
              padding: "1rem 1.5rem",
              borderRadius: "var(--radius-md)",
              zIndex: 2000,
              animation: "slideUp 0.3s ease",
              maxWidth: "90vw",
            }}
          >
            {toast.message}
          </div>
        )}
      </main>

      {/* Add/Edit Expense Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => !isSaving && setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingExpense ? "Edit Expense" : "Add Expense"}</h2>
              <button className="modal-close" disabled={isSaving} onClick={() => setShowModal(false)}>×</button>
            </div>
            {modalError && <div className="alert-error" style={{ marginBottom: "1rem" }}>{modalError}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-input"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.emoji} {cat.value}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="What was this expense for?"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} disabled={isSaving} onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={isSaving}>
                  {isSaving ? "Saving..." : `${editingExpense ? "Update" : "Add"} Expense`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Earning Modal */}
      {showEarningModal && (
        <div className="modal-overlay" onClick={() => !isSaving && setShowEarningModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingEarning ? "Edit Earning" : "Add Earning"}</h2>
              <button className="modal-close" disabled={isSaving} onClick={() => setShowEarningModal(false)}>×</button>
            </div>
            {modalError && <div className="alert-error" style={{ marginBottom: "1rem" }}>{modalError}</div>}
            <form onSubmit={handleEarningSubmit}>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  placeholder="0.00"
                  value={earningFormData.amount}
                  onChange={(e) => setEarningFormData({ ...earningFormData, amount: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Where is this money from?"
                  value={earningFormData.description}
                  onChange={(e) => setEarningFormData({ ...earningFormData, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={earningFormData.date}
                  onChange={(e) => setEarningFormData({ ...earningFormData, date: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} disabled={isSaving} onClick={() => setShowEarningModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={isSaving}>
                  {isSaving ? "Saving..." : `${editingEarning ? "Update" : "Add"} Earning`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="modal-overlay" onClick={() => setShowExportModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "400px" }}>
            <div className="modal-header">
              <h2 className="modal-title">Export Data</h2>
              <button className="modal-close" onClick={() => setShowExportModal(false)}>×</button>
            </div>
            <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>Do you want to download your expenses as a CSV file?</p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowExportModal(false)}>No</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={confirmExport}>Yes, Download</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
