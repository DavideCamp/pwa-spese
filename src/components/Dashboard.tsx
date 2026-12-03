import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Bell, CalendarDays, ChevronDown, CircleHelp, CreditCard, Ellipsis, LayoutDashboard, LogOut, RefreshCw, Search, Settings2, Smartphone, Wallet, X } from 'lucide-react'
import { Button, Card } from './ui'
import { FinanceOverview } from './FinanceOverview'
import { TransactionList } from './TransactionList'
import { ExpenseDialog } from './ExpenseDialog'
import { fetchOverview, fetchTransactions, monthStart, monthStarts } from '../finance'
import { previewOverview, previewTransactions } from '../preview'
import { supabase } from '../lib'
import { useFinanceRead } from '../useFinanceRead'

type DashboardProps = { userId?: string; email?: string; onSignOut?: () => void; preview: boolean }

export function Dashboard({ userId, email, onSignOut, preview }: DashboardProps) {
  const [activeNav, setNav] = useState('Overview')
  const [page, setPage] = useState(0)
  const [expenseOpen, setExpenseOpen] = useState(false)
  const [expenseSaved, setExpenseSaved] = useState(false)
  const month = monthStart(new Date())
  const readOverview = useCallback(async (signal: AbortSignal) => {
    const months = monthStarts(new Date(month + 'T12:00:00'))
    if (preview) return previewOverview(months)
    if (!supabase || !userId) throw new Error('Sign-in required')
    return fetchOverview(supabase, userId, months, signal)
  }, [month, preview, userId])
  const readRows = useCallback(async (signal: AbortSignal) => {
    if (preview) {
      const rows = previewTransactions(month)
      return { rows, count: rows.length }
    }
    if (!supabase || !userId) throw new Error('Sign-in required')
    return fetchTransactions(supabase, userId, page, signal)
  }, [page, month, preview, userId])
  const overview = useFinanceRead(readOverview)
  const activity = useFinanceRead(readRows)
  function setActiveNav(nav: string) {
    setPage(0)
    setNav(nav)
  }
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
        <div className="workspace-switch"><span className="workspace-avatar">{email?.[0]?.toUpperCase() ?? 'F'}</span><span className="workspace-copy"><b>Personal workspace</b><small>Personal account</small></span><ChevronDown size={15} /></div>
        <span className="nav-label">WORKSPACE</span>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={activeNav === 'Overview' ? 'selected' : ''} onClick={() => setActiveNav('Overview')}><LayoutDashboard size={18} /> Overview</button>
          <button className={activeNav === 'Transactions' ? 'selected' : ''} onClick={() => setActiveNav('Transactions')}><CreditCard size={18} /> Transactions <span className="nav-count">{activity.result.status === 'ready' ? activity.result.data.count : ''}</span></button>
          <button className={activeNav === 'Accounts' ? 'selected' : ''} onClick={() => setActiveNav('Accounts')}><Wallet size={18} /> Accounts</button>
          <button className={activeNav === 'Insights' ? 'selected' : ''} onClick={() => setActiveNav('Insights')}><ArrowUpRight size={18} /> Insights</button>
        </nav>
        <div className="sidebar-bottom">
          {installVisible && <div className="install-card"><button className="install-dismiss" aria-label="Dismiss install prompt" onClick={() => setInstallVisible(false)}><X size={14} /></button><span className="install-icon"><Smartphone size={17} /></span><b>Take it with you</b><p>Install Finance on your phone for a full-screen experience.</p><Button variant="secondary" className="install-button" onClick={installApp}>{installPrompt ? 'Install app' : 'How to install'}</Button>{installNotice && <p className="install-notice">{installNotice}</p>}</div>}
          <button className="sidebar-link" onClick={() => setActiveNav('Help')}><CircleHelp size={17} /> Help & support</button>
          <button className="sidebar-link" onClick={() => setActiveNav('Settings')}><Settings2 size={17} /> Settings</button>
          {userId && <button className="sidebar-link sign-out" onClick={logout}><LogOut size={17} /> Sign out</button>}
          <div className="user-row"><span className="user-avatar">{email?.slice(0, 1).toUpperCase() ?? 'F'}</span><span><b>{email ?? (preview ? 'Preview account' : 'Personal account')}</b><small>Free plan</small></span><Ellipsis size={18} /></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar"><div className="breadcrumb"><span>Finance</span><span className="crumb-slash">/</span><b>{activeNav}</b></div><div className="topbar-actions"><button className="icon-button" aria-label="Search"><Search size={18} /></button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><span className="topbar-divider" /><span className="top-date"><CalendarDays size={16} /> {new Date().toLocaleDateString('en-IE', { month: 'long', year: 'numeric' })}</span><span className="user-avatar top-user">{email?.slice(0, 1).toUpperCase() ?? 'F'}</span></div></header>
        <div className="dashboard-content">
          {preview && <div className="preview-banner"><span><i /> Preview mode · Sample figures shown</span><a href="#connect">Connect your account <ArrowUpRight size={14} /></a></div>}
          <div className="page-heading"><div><span className="eyebrow">{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase()}</span><h1>{activeNav === 'Transactions' ? 'Account activity' : 'Personal overview'}</h1><p>{activeNav === 'Transactions' ? 'Transactions across your accounts.' : 'Here’s what’s happening with your money.'}</p></div>
            {!preview && <div className="finance-actions">
              <Button variant="secondary" className="view-all" onClick={() => { overview.retry(); activity.retry() }}><RefreshCw size={14} /> Refresh</Button>
              <Button onClick={() => { setExpenseSaved(false); setExpenseOpen(true) }}>Aggiungi spesa</Button>
            </div>}
          </div>
          {expenseSaved && <p className="expense-success" role="status">Spesa salvata.</p>}
          {expenseOpen && userId && supabase && <ExpenseDialog client={supabase} userId={userId} onClose={() => setExpenseOpen(false)}
            onSaved={() => {
              setExpenseOpen(false)
              setExpenseSaved(true)
              setPage(0)
              activity.retry()
              overview.retry()
            }} />}
          {activeNav !== 'Transactions' && (overview.result.status === 'ready'
            ? <FinanceOverview data={overview.result.data} />
            : <ReadStatus label="overview" failed={overview.result.status === 'error'} retry={overview.retry} />)}
          {activity.result.status === 'ready'
            ? <TransactionList {...activity.result.data} full={activeNav === 'Transactions'} page={page} onPage={setPage} onViewAll={() => setActiveNav('Transactions')} />
            : <ReadStatus label="transactions" failed={activity.result.status === 'error'} retry={activity.retry} />}
          <footer className="dashboard-footer"><span>Finance / Personal overview</span><span>{preview ? 'Sample data' : 'Supabase'}</span></footer>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Main navigation"><button className={activeNav === 'Overview' ? 'active' : ''} onClick={() => setActiveNav('Overview')}><LayoutDashboard size={19} /><span>Overview</span></button><button className={activeNav === 'Transactions' ? 'active' : ''} onClick={() => setActiveNav('Transactions')}><CreditCard size={19} /><span>Activity</span></button><button onClick={() => setActiveNav('Accounts')}><Wallet size={19} /><span>Accounts</span></button><button onClick={() => setActiveNav('Settings')}><Settings2 size={19} /><span>Settings</span></button></nav>
    </div>
  )
}

function ReadStatus({ label, failed, retry }: { label: string; failed: boolean; retry: () => void }) {
  return <Card className="read-status">{failed
    ? <><span role="alert">Couldn’t load your {label}.</span> <Button variant="secondary" className="view-all" onClick={retry}>Try again</Button></>
    : <span role="status">Loading your {label}…</span>}</Card>
}
