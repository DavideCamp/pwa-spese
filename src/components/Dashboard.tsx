import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { ArrowDownLeft, ArrowDownRight, ArrowUpRight, Bell, CalendarDays, ChevronDown, CircleHelp, CreditCard, Ellipsis, LayoutDashboard, LogOut, Plus, Search, Settings2, Smartphone, Wallet, X } from 'lucide-react'
import { Button, Card } from './ui'

const CashFlowChart = lazy(() => import('./CashFlowChart'))

const transactions = [
  { name: 'Whole Foods Market', category: 'Groceries', date: 'Today, 10:42 AM', amount: '−€ 68.40', mark: 'W', className: 'mark-grocery' },
  { name: 'Spotify Premium', category: 'Subscriptions', date: 'Today, 8:16 AM', amount: '−€ 10.99', mark: 'S', className: 'mark-subscription' },
  { name: 'Monthly salary', category: 'Income', date: 'Yesterday', amount: '+€ 3,850.00', mark: '↗', className: 'mark-income' },
  { name: 'Metro Milano', category: 'Transport', date: 'Yesterday', amount: '−€ 2.20', mark: 'M', className: 'mark-transport' },
]
const categories = [
  { name: 'Home & bills', amount: '€ 890', percent: 64 }, { name: 'Food & dining', amount: '€ 546', percent: 42 },
  { name: 'Transport', amount: '€ 212', percent: 18 }, { name: 'Other', amount: '€ 168', percent: 12 },
]

type DashboardProps = { email?: string; onSignOut?: () => void; preview?: boolean }

export function Dashboard({ email, onSignOut, preview = false }: DashboardProps) {
  const [activeNav, setActiveNav] = useState('Overview')
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null)
  const [installVisible, setInstallVisible] = useState(true)
  const [installNotice, setInstallNotice] = useState('')

  useEffect(() => {
    function handleInstallPrompt(event: Event) {
      event.preventDefault()
      setInstallPrompt(event)
    }
    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
  }, [])

  async function installApp() {
    if (!installPrompt) {
      setInstallNotice('On iPhone, tap Share → Add to Home Screen. On Android, open the browser menu → Install app.')
      return
    }
    const prompt = installPrompt as Event & { prompt: () => Promise<void> }
    await prompt.prompt()
    setInstallPrompt(null)
    setInstallVisible(false)
  }

  async function logout() { await onSignOut?.() }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Finance home"><span className="brand-mark">F</span><span>finance</span></a>
        <div className="workspace-switch"><span className="workspace-avatar">D</span><span className="workspace-copy"><b>Davide's space</b><small>Personal account</small></span><ChevronDown size={15} /></div>
        <span className="nav-label">WORKSPACE</span>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={activeNav === 'Overview' ? 'selected' : ''} onClick={() => setActiveNav('Overview')}><LayoutDashboard size={18} /> Overview</button>
          <button className={activeNav === 'Transactions' ? 'selected' : ''} onClick={() => setActiveNav('Transactions')}><CreditCard size={18} /> Transactions <span className="nav-count">24</span></button>
          <button className={activeNav === 'Accounts' ? 'selected' : ''} onClick={() => setActiveNav('Accounts')}><Wallet size={18} /> Accounts</button>
          <button className={activeNav === 'Insights' ? 'selected' : ''} onClick={() => setActiveNav('Insights')}><ArrowUpRight size={18} /> Insights</button>
        </nav>
        <div className="sidebar-bottom">
          {installVisible && <div className="install-card"><button className="install-dismiss" aria-label="Dismiss install prompt" onClick={() => setInstallVisible(false)}><X size={14} /></button><span className="install-icon"><Smartphone size={17} /></span><b>Take it with you</b><p>Install Finance on your phone for a full-screen experience.</p><Button variant="secondary" className="install-button" onClick={installApp}>{installPrompt ? 'Install app' : 'How to install'}</Button>{installNotice && <p className="install-notice">{installNotice}</p>}</div>}
          <button className="sidebar-link" onClick={() => setActiveNav('Help')}><CircleHelp size={17} /> Help & support</button>
          <button className="sidebar-link" onClick={() => setActiveNav('Settings')}><Settings2 size={17} /> Settings</button>
          {email && <button className="sidebar-link sign-out" onClick={logout}><LogOut size={17} /> Sign out</button>}
          <div className="user-row"><span className="user-avatar">{email?.slice(0, 1).toUpperCase() ?? 'D'}</span><span><b>{email ?? 'Davide Campana'}</b><small>Free plan</small></span><Ellipsis size={18} /></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar"><div className="breadcrumb"><span>Finance</span><span className="crumb-slash">/</span><b>{activeNav}</b></div><div className="topbar-actions"><button className="icon-button" aria-label="Search"><Search size={18} /></button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><span className="topbar-divider" /><span className="top-date"><CalendarDays size={16} /> December 2026</span><span className="user-avatar top-user">{email?.slice(0, 1).toUpperCase() ?? 'D'}</span></div></header>
        <div className="dashboard-content">
          {preview && <div className="preview-banner"><span><i /> Preview mode · Sample figures shown</span><a href="#connect">Connect your account <ArrowUpRight size={14} /></a></div>}
          <div className="page-heading"><div><span className="eyebrow">{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase()}</span><h1>Good morning, Davide<span className="wave">✳</span></h1><p>Here’s what’s happening with your money.</p></div><Button className="add-transaction"><Plus size={17} /> Add transaction</Button></div>
          <div className="summary-grid">
            <MetricCard title="Total balance" amount="€ 12,840.50" delta="4.8%" icon={<Wallet size={17} />} trend="up" hint="vs. last month" />
            <MetricCard title="Income this month" amount="€ 5,230.00" delta="2.4%" icon={<ArrowDownLeft size={17} />} trend="up" hint="vs. last month" />
            <MetricCard title="Spent this month" amount="€ 2,486.30" delta="8.2%" icon={<ArrowDownRight size={17} />} trend="down" hint="vs. last month" />
            <MetricCard title="Savings rate" amount="52.5%" delta="6.1%" icon={<ArrowUpRight size={17} />} trend="up" hint="vs. last month" />
          </div>
          <div className="overview-grid">
            <Card className="chart-card"><div className="card-heading"><div><h2>Cash flow</h2><p>Income and spending over time</p></div><button className="select-button">Last 6 months <ChevronDown size={15} /></button></div><div className="chart-legend"><span><i className="legend-income" /> Income</span><span><i className="legend-spent" /> Spending</span></div><div className="chart-area"><Suspense fallback={<div className="chart-loading" /> }><CashFlowChart /></Suspense></div><div className="chart-foot"><span>Net cash flow</span><strong>+ € 2,760.00</strong><span className="chart-foot-note">This month</span></div></Card>
            <Card className="category-card"><div className="card-heading"><div><h2>Spending by category</h2><p>Monthly breakdown</p></div><button className="more-button" aria-label="More category options"><Ellipsis size={18} /></button></div><div className="category-total"><strong>€ 1,816</strong><span>of € 2,486 spent</span></div><div className="category-list">{categories.map((category, index) => <div className="category-item" key={category.name}><div className="category-row"><span><i className={`category-dot dot-${index}`} />{category.name}</span><b>{category.amount}</b></div><div className="progress-track"><i className={`progress-fill fill-${index}`} style={{ width: `${category.percent}%` }} /></div></div>)}</div><button className="text-link" onClick={() => setActiveNav('Insights')}>View all categories <ArrowUpRight size={14} /></button></Card>
          </div>
          <Card className="transactions-card"><div className="card-heading transactions-heading"><div><h2>Recent transactions</h2><p>Your latest account activity</p></div><Button variant="secondary" className="view-all" onClick={() => setActiveNav('Transactions')}>View all <ArrowUpRight size={15} /></Button></div><div className="transaction-table-wrap"><table><thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th className="amount-cell">AMOUNT</th><th /></tr></thead><tbody>{transactions.map((transaction) => <tr key={transaction.name}><td><div className="transaction-name"><span className={`transaction-mark ${transaction.className}`}>{transaction.mark}</span><b>{transaction.name}</b></div></td><td><span className="category-pill">{transaction.category}</span></td><td className="transaction-date">{transaction.date}</td><td className={`amount-cell transaction-amount ${transaction.amount.startsWith('+') ? 'positive' : ''}`}>{transaction.amount}</td><td><button className="more-button row-more" aria-label={`More options for ${transaction.name}`}><Ellipsis size={17} /></button></td></tr>)}</tbody></table></div></Card>
          <footer className="dashboard-footer"><span>Finance / Personal overview</span><span>All figures in EUR · Last synced just now</span></footer>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Main navigation"><button className="active"><LayoutDashboard size={19} /><span>Overview</span></button><button onClick={() => setActiveNav('Transactions')}><CreditCard size={19} /><span>Activity</span></button><button onClick={() => setActiveNav('Accounts')}><Wallet size={19} /><span>Accounts</span></button><button onClick={() => setActiveNav('Settings')}><Settings2 size={19} /><span>Settings</span></button></nav>
    </div>
  )
}

function MetricCard({ title, amount, delta, icon, trend, hint }: { title: string; amount: string; delta: string; icon: ReactNode; trend: 'up' | 'down'; hint: string }) {
  return <Card className="metric-card"><div className="metric-top"><span>{title}</span><i>{icon}</i></div><strong className="metric-value">{amount}</strong><div className="metric-foot"><span className={`metric-delta ${trend === 'down' ? 'delta-down' : ''}`}>{trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{delta}</span><span>{hint}</span></div></Card>
}
