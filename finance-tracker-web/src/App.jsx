import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'

const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
const currentMonth = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}` }
const today = () => new Date().toISOString().slice(0, 10)

//main screen
export default function App() {
  const [month, setMonth] = useState(currentMonth)
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ description: '', amount: '', type: 'expense', date: today(), categoryId: '' })
  const monthDate = new Date(`${month}-01T12:00:00`)
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(monthDate)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [txResponse, categoryResponse] = await Promise.all([fetch(`/api/transactions?month=${month}`), fetch('/api/categories')])
      if (!txResponse.ok || !categoryResponse.ok) throw new Error()
      setTransactions(await txResponse.json())
      const nextCategories = await categoryResponse.json()
      setCategories(nextCategories)
      setForm((old) => ({ ...old, categoryId: old.categoryId || String(nextCategories[0]?.id ?? '') }))
      setError('')
    } catch { setError('Could not connect to the API. Start the .NET server and try again.') }
    finally { setLoading(false) }
  }, [month])

  useEffect(() => { load() }, [load])
  const totals = useMemo(() => transactions.reduce((sum, tx) => { sum[tx.type] += tx.amount; return sum }, { income: 0, expense: 0 }), [transactions])
  const expenses = totals.expense
  const categoryTotals = useMemo(() => Object.values(transactions.filter((tx) => tx.type === 'expense').reduce((all, tx) => {
    all[tx.categoryId] ??= { category: tx.category, amount: 0 }; all[tx.categoryId].amount += tx.amount; return all
  }, {})).sort((a, b) => b.amount - a.amount), [transactions])

  function moveMonth(direction) { const next = new Date(monthDate); next.setMonth(next.getMonth() + direction); setMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`) }
  async function addTransaction(event) {
    event.preventDefault(); setError('')
    const response = await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, amount: Number(form.amount), categoryId: Number(form.categoryId) }) })
    if (!response.ok) { const result = await response.json().catch(() => ({})); setError(result.message || 'Could not save this transaction.'); return }
    setShowForm(false); setForm((old) => ({ ...old, description: '', amount: '', date: today() }))
    if (form.date.slice(0, 7) !== month) setMonth(form.date.slice(0, 7)); else await load()
  }
  async function removeTransaction(id) { const response = await fetch(`/api/transactions/${id}`, { method: 'DELETE' }); if (response.ok) await load(); else setError('Could not delete that transaction.') }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#overview"><span className="brand-mark">p</span><span>pennywise<span className="brand-dot">.</span></span></a>
      <div className="nav-label">WORKSPACE</div><nav className="main-nav" aria-label="Main navigation">
        <a className="nav-item active" href="#overview"><span>◫</span> Overview</a><a className="nav-item" href="#transactions"><span>↕</span> Transactions</a><a className="nav-item" href="#budgets"><span>◎</span> Budgets <small>soon</small></a><a className="nav-item" href="#accounts"><span>▤</span> Accounts <small>soon</small></a>
      </nav>
      <div className="sidebar-bottom"><div className="help-card"><span>✳</span><strong>Small steps add up.</strong><p>Every dollar has a story. Keep yours moving forward.</p></div><div className="profile"><i>Y</i><div><strong>Your workspace</strong><span>Personal account</span></div><b>···</b></div></div>
    </aside>
    <main className="main-content" id="overview">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div><div className="top-actions"><button aria-label="Notifications">♧</button><i>Y</i></div></header>
      <section className="page-heading"><div><div className="eyebrow">YOUR MONEY, IN FOCUS</div><h1>Good things are <em>growing.</em></h1><p>A little clarity goes a long way. Here’s your financial snapshot.</p></div><button className="primary-button" onClick={() => setShowForm(true)}>＋ &nbsp;Add transaction</button></section>
      {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
      <div className="month-control"><button onClick={() => moveMonth(-1)} aria-label="Previous month">‹</button><strong>{monthLabel}</strong><button onClick={() => moveMonth(1)} aria-label="Next month">›</button><button className="today-button" onClick={() => setMonth(currentMonth())}>Today</button></div>
      <section className="stats-grid" aria-label="Monthly summary">
        <Stat title="Available this month" value={money(totals.income - expenses)} note="Income minus spending" icon="◒" tone="lavender" />
        <Stat title="Money in" value={money(totals.income)} note={`Across ${transactions.filter((tx) => tx.type === 'income').length} income entries`} icon="↙" tone="mint" />
        <Stat title="Money out" value={money(expenses)} note={`Across ${transactions.filter((tx) => tx.type === 'expense').length} purchases`} icon="↗" tone="peach" />
        <Stat title="Savings rate" value={totals.income ? `${Math.max(0, Math.round(((totals.income - expenses) / totals.income) * 100))}%` : '—'} note="Of income kept this month" icon="✳" tone="lemon" />
      </section>
      <section className="content-grid">
        <article className="panel spending-panel"><PanelTitle title="Spending overview" subtitle="Your outflow at a glance" right={<span className="period-pill">Monthly⌄</span>} />
          <div className="chart-area">{transactions.length ? <div className="chart-bars">{Array.from({ length: 6 }, (_, i) => { const week = i + 1; const amount = transactions.filter((tx) => tx.type === 'expense' && Math.min(6, Math.ceil(Number(tx.date.slice(8, 10)) / 5)) === week).reduce((sum, tx) => sum + tx.amount, 0); const max = Math.max(...transactions.filter((tx) => tx.type === 'expense').map((tx) => tx.amount), 1); return <div className="bar-column" key={week}><div className="bar-track"><div className="bar" style={{ height: `${amount ? Math.max(10, amount / max * 100) : 3}%` }} title={money(amount)} /></div><span>{['1–5', '6–10', '11–15', '16–20', '21–25', '26–31'][i]}</span></div> })}</div> : <div className="chart-empty"><div className="empty-illustration">↗</div><strong>Your spending story starts here</strong><p>Add a transaction to see your month take shape.</p><button onClick={() => setShowForm(true)}>Add your first transaction →</button></div>}</div>
        </article>
        <article className="panel categories-panel"><PanelTitle title="Where it goes" subtitle="Spending by category" right={<button className="dots-button">···</button>} />
          {categoryTotals.length ? <div className="category-list">{categoryTotals.slice(0, 5).map(({ category, amount }) => <div className="category-row" key={category.id}><span className="category-symbol" style={{ color: category.color, background: `${category.color}18` }}>{category.icon}</span><div className="category-info"><div><strong>{category.name}</strong><span>{money(amount)}</span></div><div className="progress-track"><i style={{ width: `${Math.max(5, amount / expenses * 100)}%`, background: category.color }} /></div></div></div>)}</div> : <div className="category-empty"><div>◎</div><strong>No spending yet</strong><p>Categories show up as you add expenses.</p></div>}
        </article>
      </section>
      <section className="panel transactions-panel" id="transactions"><PanelTitle title="Recent transactions" subtitle={`Your latest activity for ${monthLabel}`} right={<span className="transaction-count">{transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}</span>} />
        {loading ? <div className="list-empty">Loading your transactions…</div> : transactions.length ? <div className="transaction-list">{transactions.slice(0, 8).map((tx) => <div className="transaction-row" key={tx.id}><span className="transaction-symbol" style={{ color: tx.category.color, background: `${tx.category.color}18` }}>{tx.category.icon}</span><div className="transaction-name"><strong>{tx.description}</strong><span>{tx.category.name} <b>·</b> {new Date(`${tx.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span></div><strong className={`transaction-amount ${tx.type}`}>{tx.type === 'income' ? '+' : '−'}{money(tx.amount)}</strong><button className="delete-button" onClick={() => removeTransaction(tx.id)} aria-label={`Delete ${tx.description}`}>×</button></div>)}</div> : <div className="list-empty"><span>✳</span><strong>A fresh start</strong><p>No transactions recorded for this month yet.</p><button className="text-button" onClick={() => setShowForm(true)}>Add a transaction →</button></div>}
      </section>
      <footer className="footer-note"><span>Made for your next good money decision.</span><span>All your numbers, one calm place <i>✳</i></span></footer>
    </main>
    {showForm && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false) }}><form className="transaction-modal" onSubmit={addTransaction}><div className="modal-heading"><div><div className="eyebrow">KEEP YOUR PICTURE CLEAR</div><h2>New transaction</h2></div><button type="button" className="modal-close" onClick={() => setShowForm(false)} aria-label="Close">×</button></div>
      <label>What was it for?<input autoFocus required maxLength="120" placeholder="e.g. Weekly groceries" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label><div className="form-row"><label>Amount<input required min="0.01" step="0.01" type="number" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label><label>Type<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select></label></div><div className="form-row"><label>Category<select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label><label>Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label></div>{error && <div className="form-error">{error}</div>}<button className="primary-button modal-submit" type="submit">Save transaction →</button>
    </form></div>}
  </div>
}

function Stat({ title, value, note, icon, tone }) { return <article className={`stat-card ${tone === 'lavender' ? 'balance-card' : ''}`}><div className="stat-top"><span>{title}</span><span className={`stat-icon ${tone}`}>{icon}</span></div><div className="stat-value">{value}</div><div className="stat-foot">{note}</div>{tone === 'lavender' && <div className="balance-decoration" />}</article> }
function PanelTitle({ title, subtitle, right }) { return <div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{right}</div> }
