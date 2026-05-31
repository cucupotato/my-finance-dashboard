import { useState, useEffect } from "react";

const DEFAULT_DATA = {
  accounts: {
    bank: { name: "Bank", balance_ils: 0, balance_usd: 0 },
    broker: { name: "Interactive Brokers IL", balance_usd: 0, pnl_usd: 0 },
    bybit: { name: "Bybit (BTC Earn)", balance_usd: 0, btc_amount: 0 },
  },
  expenses: [],
  budgets: { food: 2000, transport: 800, entertainment: 1000, other: 1500 },
};

const CATEGORIES = ["food", "transport", "entertainment", "other"];
const CATEGORY_COLORS = {
  food: "#6366f1",
  transport: "#f59e0b",
  entertainment: "#10b981",
  other: "#f43f5e",
};

const USD_ILS = 3.72;

function formatILS(n) { return "₪" + Number(n).toLocaleString("he-IL", { maximumFractionDigits: 0 }); }
function formatUSD(n) { return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 }); }

export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem("finance_data");
      return saved ? JSON.parse(saved) : DEFAULT_DATA;
    } catch { return DEFAULT_DATA; }
  });
  const [tab, setTab] = useState("overview");
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showEditAccounts, setShowEditAccounts] = useState(false);
  const [newExpense, setNewExpense] = useState({ desc: "", amount: "", category: "food", currency: "ILS" });
  const [editAccounts, setEditAccounts] = useState(null);

  useEffect(() => {
    localStorage.setItem("finance_data", JSON.stringify(data));
  }, [data]);

  // Totals
  const bankUSD = Number(data.accounts.bank.balance_usd) + Number(data.accounts.bank.balance_ils) / USD_ILS;
  const brokerUSD = Number(data.accounts.broker.balance_usd);
  const bybitUSD = Number(data.accounts.bybit.balance_usd);
  const totalUSD = bankUSD + brokerUSD + bybitUSD;
  const totalILS = totalUSD * USD_ILS;

  // This month expenses
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthExpenses = data.expenses.filter(e => e.date?.startsWith(thisMonth));
  const spentByCategory = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = monthExpenses.filter(e => e.category === cat).reduce((s, e) => s + Number(e.amount_ils), 0);
    return acc;
  }, {});
  const totalSpent = Object.values(spentByCategory).reduce((a, b) => a + b, 0);
  const totalBudget = Object.values(data.budgets).reduce((a, b) => a + Number(b), 0);

  function addExpense() {
    if (!newExpense.desc || !newExpense.amount) return;
    const amount_ils = newExpense.currency === "ILS" ? Number(newExpense.amount) : Number(newExpense.amount) * USD_ILS;
    const expense = {
      id: Date.now(),
      desc: newExpense.desc,
      amount_ils,
      category: newExpense.category,
      date: new Date().toISOString().split("T")[0],
      currency: newExpense.currency,
      amount_orig: newExpense.amount,
    };
    setData(d => ({ ...d, expenses: [expense, ...d.expenses] }));
    setNewExpense({ desc: "", amount: "", category: "food", currency: "ILS" });
    setShowAddExpense(false);
  }

  function deleteExpense(id) {
    setData(d => ({ ...d, expenses: d.expenses.filter(e => e.id !== id) }));
  }

  function saveAccounts() {
    setData(d => ({ ...d, accounts: editAccounts }));
    setShowEditAccounts(false);
  }

  function updateBudget(cat, val) {
    setData(d => ({ ...d, budgets: { ...d.budgets, [cat]: val } }));
  }

  const tabs = ["overview", "portfolio", "expenses", "budget"];

  return (
    <div style={{ fontFamily: "'Inter', system-ui, sans-serif", background: "#0f0f13", minHeight: "100vh", color: "#e2e8f0", padding: "0 0 40px" }}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)", padding: "24px 24px 0", borderBottom: "1px solid #1e293b" }}>
        <div style={{ maxWidth: 700, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 4 }}>Total Net Worth</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: "#fff" }}>{formatUSD(totalUSD)}</div>
              <div style={{ fontSize: 14, color: "#94a3b8" }}>{formatILS(totalILS)}</div>
            </div>
            <button onClick={() => { setEditAccounts(JSON.parse(JSON.stringify(data.accounts))); setShowEditAccounts(true); }}
              style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13 }}>
              ✏️ Edit Accounts
            </button>
          </div>
          {/* Tabs */}
          <div style={{ display: "flex", gap: 4 }}>
            {tabs.map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                background: tab === t ? "#6366f1" : "transparent",
                color: tab === t ? "#fff" : "#64748b",
                border: "none", borderRadius: "8px 8px 0 0", padding: "8px 18px",
                cursor: "pointer", fontSize: 13, fontWeight: tab === t ? 600 : 400, textTransform: "capitalize"
              }}>{t}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 700, margin: "0 auto", padding: "24px 24px 0" }}>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
              {[
                { label: "🏦 Bank", val: formatUSD(bankUSD), sub: formatILS(Number(data.accounts.bank.balance_ils)), color: "#6366f1" },
                { label: "📈 IBKR", val: formatUSD(brokerUSD), sub: `P&L: ${data.accounts.broker.pnl_usd >= 0 ? "+" : ""}${formatUSD(data.accounts.broker.pnl_usd)}`, color: "#10b981" },
                { label: "₿ Bybit", val: formatUSD(bybitUSD), sub: `${data.accounts.bybit.btc_amount} BTC`, color: "#f59e0b" },
              ].map(card => (
                <div key={card.label} style={{ background: "#1e293b", borderRadius: 12, padding: 16, borderTop: `3px solid ${card.color}` }}>
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 6 }}>{card.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>{card.val}</div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{card.sub}</div>
                </div>
              ))}
            </div>

            {/* Allocation Bar */}
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 24 }}>
              <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 12 }}>Allocation</div>
              <div style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden", marginBottom: 12 }}>
                {totalUSD > 0 && [
                  { val: bankUSD, color: "#6366f1" },
                  { val: brokerUSD, color: "#10b981" },
                  { val: bybitUSD, color: "#f59e0b" },
                ].map((seg, i) => (
                  <div key={i} style={{ width: `${(seg.val / totalUSD) * 100}%`, background: seg.color }} />
                ))}
              </div>
              <div style={{ display: "flex", gap: 16 }}>
                {[["🏦 Bank", bankUSD, "#6366f1"], ["📈 IBKR", brokerUSD, "#10b981"], ["₿ Bybit", bybitUSD, "#f59e0b"]].map(([lbl, val, color]) => (
                  <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
                    <span style={{ color: "#94a3b8" }}>{lbl}</span>
                    <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{totalUSD > 0 ? Math.round((val / totalUSD) * 100) : 0}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* This month summary */}
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ fontSize: 13, color: "#94a3b8" }}>This Month Spending</div>
                <div style={{ fontSize: 13, color: totalSpent > totalBudget ? "#f43f5e" : "#10b981", fontWeight: 600 }}>
                  {formatILS(totalSpent)} / {formatILS(totalBudget)}
                </div>
              </div>
              <div style={{ height: 8, background: "#0f172a", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min((totalSpent / totalBudget) * 100, 100)}%`, background: totalSpent > totalBudget ? "#f43f5e" : "#6366f1", borderRadius: 4, transition: "width 0.4s" }} />
              </div>
            </div>
          </div>
        )}

        {/* PORTFOLIO TAB */}
        {tab === "portfolio" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {[
              {
                title: "🏦 Bank Account",
                rows: [
                  ["ILS Balance", formatILS(data.accounts.bank.balance_ils)],
                  ["USD Balance", formatUSD(data.accounts.bank.balance_usd)],
                  ["Total (USD equiv)", formatUSD(bankUSD)],
                ]
              },
              {
                title: "📈 Interactive Brokers IL",
                rows: [
                  ["Portfolio Value", formatUSD(brokerUSD)],
                  ["Total P&L", `${data.accounts.broker.pnl_usd >= 0 ? "+" : ""}${formatUSD(data.accounts.broker.pnl_usd)}`],
                ]
              },
              {
                title: "₿ Bybit — BTC Earn Wallet",
                rows: [
                  ["BTC Amount", `${data.accounts.bybit.btc_amount} BTC`],
                  ["USD Value", formatUSD(bybitUSD)],
                  ["ILS Value", formatILS(bybitUSD * USD_ILS)],
                ]
              },
            ].map(section => (
              <div key={section.title} style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#fff", marginBottom: 14 }}>{section.title}</div>
                {section.rows.map(([label, val]) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #0f172a" }}>
                    <span style={{ color: "#64748b", fontSize: 13 }}>{label}</span>
                    <span style={{ color: "#e2e8f0", fontWeight: 600, fontSize: 13 }}>{val}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* EXPENSES TAB */}
        {tab === "expenses" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 600 }}>Expenses</div>
              <button onClick={() => setShowAddExpense(true)}
                style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 13 }}>
                + Add Expense
              </button>
            </div>
            {data.expenses.length === 0 && (
              <div style={{ textAlign: "center", color: "#475569", padding: 40 }}>No expenses yet. Add your first one!</div>
            )}
            {data.expenses.map(e => (
              <div key={e.id} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 16px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: CATEGORY_COLORS[e.category] }} />
                  <div>
                    <div style={{ fontSize: 14, color: "#e2e8f0" }}>{e.desc}</div>
                    <div style={{ fontSize: 11, color: "#475569" }}>{e.date} · {e.category}</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{formatILS(e.amount_ils)}</div>
                    <div style={{ fontSize: 11, color: "#475569" }}>{formatUSD(e.amount_ils / USD_ILS)}</div>
                  </div>
                  <button onClick={() => deleteExpense(e.id)} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 16 }}>×</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* BUDGET TAB */}
        {tab === "budget" && (
          <div>
            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>Monthly budgets in ILS. Edit any amount.</div>
            {CATEGORIES.map(cat => {
              const spent = spentByCategory[cat] || 0;
              const budget = Number(data.budgets[cat]);
              const pct = Math.min((spent / budget) * 100, 100);
              return (
                <div key={cat} style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ textTransform: "capitalize", fontSize: 14, color: "#e2e8f0" }}>{cat}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 12, color: "#94a3b8" }}>{formatILS(spent)} /</span>
                      <input
                        value={data.budgets[cat]}
                        onChange={e => updateBudget(cat, e.target.value)}
                        style={{ width: 70, background: "#0f172a", border: "1px solid #334155", borderRadius: 6, color: "#fff", padding: "2px 6px", fontSize: 12, textAlign: "right" }}
                      />
                    </div>
                  </div>
                  <div style={{ height: 6, background: "#0f172a", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: pct > 90 ? "#f43f5e" : CATEGORY_COLORS[cat], borderRadius: 3, transition: "width 0.4s" }} />
                  </div>
                  <div style={{ fontSize: 11, color: pct > 90 ? "#f43f5e" : "#475569", marginTop: 4, textAlign: "right" }}>
                    {formatILS(Math.max(budget - spent, 0))} remaining
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ADD EXPENSE MODAL */}
      {showAddExpense && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#1e293b", borderRadius: 16, padding: 24, width: 320 }}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Add Expense</div>
            <input placeholder="Description" value={newExpense.desc}
              onChange={e => setNewExpense(x => ({ ...x, desc: e.target.value }))}
              style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#fff", padding: "10px 12px", fontSize: 14, marginBottom: 10, boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <input placeholder="Amount" value={newExpense.amount} type="number"
                onChange={e => setNewExpense(x => ({ ...x, amount: e.target.value }))}
                style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#fff", padding: "10px 12px", fontSize: 14 }} />
              <select value={newExpense.currency} onChange={e => setNewExpense(x => ({ ...x, currency: e.target.value }))}
                style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#fff", padding: "10px 8px", fontSize: 14 }}>
                <option>ILS</option>
                <option>USD</option>
              </select>
            </div>
            <select value={newExpense.category} onChange={e => setNewExpense(x => ({ ...x, category: e.target.value }))}
              style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#fff", padding: "10px 12px", fontSize: 14, marginBottom: 16, boxSizing: "border-box" }}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setShowAddExpense(false)}
                style={{ flex: 1, background: "#0f172a", color: "#94a3b8", border: "1px solid #334155", borderRadius: 8, padding: "10px", cursor: "pointer" }}>Cancel</button>
              <button onClick={addExpense}
                style={{ flex: 1, background: "#6366f1", color: "#fff", border: "none", borderRadius: 8, padding: "10px", cursor: "pointer", fontWeight: 600 }}>Add</button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ACCOUNTS MODAL */}
      {showEditAccounts && editAccounts && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#1e293b", borderRadius: 16, padding: 24, width: 340 }}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Update Account Balances</div>

            <div style={{ fontSize: 12, color: "#6366f1", marginBottom: 8, fontWeight: 600 }}>🏦 Bank</div>
            {[["balance_ils", "ILS Balance (₪)"], ["balance_usd", "USD Balance ($)"]].map(([key, label]) => (
              <div key={key} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, color: "#64748b", marginBottom: 3 }}>{label}</div>
                <input type="number" value={editAccounts.bank[key]}
                  onChange={e => setEditAccounts(a => ({ ...a, bank: { ...a.bank, [key]: e.target.value } }))}
                  style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#fff", padding: "8px 12px", fontSize: 14, boxSizing: "border-box" }} />
              </div>
            ))}

            <div style={{ fontSize: 12, color: "#10b981", marginBottom: 8, fontWeight: 600, marginTop: 12 }}>📈 Interactive Brokers</div>
            {[["balance_usd", "Portfolio Value ($)"], ["pnl_usd", "Total P&L ($)"]].map(([key, label]) => (
              <div key={key} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, color: "#64748b", marginBottom: 3 }}>{label}</div>
                <input type="number" value={editAccounts.broker[key]}
                  onChange={e => setEditAccounts(a => ({ ...a, broker: { ...a.broker, [key]: e.target.value } }))}
                  style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#fff", padding: "8px 12px", fontSize: 14, boxSizing: "border-box" }} />
              </div>
            ))}

            <div style={{ fontSize: 12, color: "#f59e0b", marginBottom: 8, fontWeight: 600, marginTop: 12 }}>₿ Bybit</div>
            {[["btc_amount", "BTC Amount"], ["balance_usd", "USD Value ($)"]].map(([key, label]) => (
              <div key={key} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, color: "#64748b", marginBottom: 3 }}>{label}</div>
                <input type="number" value={editAccounts.bybit[key]}
                  onChange={e => setEditAccounts(a => ({ ...a, bybit: { ...a.bybit, [key]: e.target.value } }))}
                  style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, color: "#fff", padding: "8px 12px", fontSize: 14, boxSizing: "border-box" }} />
              </div>
            ))}

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button onClick={() => setShowEditAccounts(false)}
                style={{ flex: 1, background: "#0f172a", color: "#94a3b8", border: "1px solid #334155", borderRadius: 8, padding: "10px", cursor: "pointer" }}>Cancel</button>
              <button onClick={saveAccounts}
                style={{ flex: 1, background: "#6366f1", color: "#fff", border: "none", borderRadius: 8, padding: "10px", cursor: "pointer", fontWeight: 600 }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
