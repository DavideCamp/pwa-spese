import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, CreditCard, LayoutDashboard, LogOut, RefreshCw, Smartphone, X } from 'lucide-react'
import { Button, Card } from './ui'
import { PeriodPicker } from './PeriodPicker'
import { FinanceOverview } from './FinanceOverview'
import { TransactionList } from './TransactionList'
import { ExpenseDialog } from './ExpenseDialog'
import { fetchOverview, fetchTransactions, monthLabel, monthStart, monthStarts, pageSize, shiftMonth } from '../finance'
import { previewOverview, previewTransactions } from '../preview'
import { supabase } from '../lib'
import { sheetOverview } from '../sheetOverview'
import type { SheetLedger } from '../finance'
import { useFinanceRead, type Result } from '../useFinanceRead'

type DashboardProps = { userId?: string; email?: string; onSignOut?: () => void; preview: boolean }

export function Dashboard({ userId, email, onSignOut, preview }: DashboardProps) {
  const [activeNav, setNav] = useState('Overview')
  const [page, setPage] = useState(0)
  const [expenseOpen, setExpenseOpen] = useState(false)
  const [expenseSaved, setExpenseSaved] = useState(false)
  const sheetsMode = !preview && import.meta.env.VITE_FINANCE_SOURCE === 'sheets'
  const readSheet = useCallback(async (signal: AbortSignal): Promise<SheetLedger> => {
    const session = await supabase?.auth.getSession()
    const token = session?.data.session?.access_token
    if (!token) throw new Error('Sign-in required')
    const response = await fetch('/api/ledger', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', signal })
    if (!response.ok) throw new Error('Foglio non disponibile')
    return response.json()
  }, [])
  const sheet = useFinanceRead(readSheet, sheetsMode)
  const [chosenMonth, setMonth] = useState<string | null>(null)
  const latest = sheet.result.status === 'ready' ? sheet.result.data.rows[0]?.transaction_date : undefined
  const month = chosenMonth ?? (latest ? latest.slice(0, 7) + '-01' : monthStart(new Date()))
  const [comparison, setComparison] = useState<string | null>(null)
  const [allDates, setAllDates] = useState(false)
  const comparing = comparison ?? shiftMonth(month, -1)
  const unfiltered = activeNav === 'Transactions' && allDates
  const activityMonth = unfiltered ? undefined : month
  function selectMonth(value: string) {
    setMonth(value)
    setAllDates(false)
    setPage(0)
    setExpenseSaved(false)
  }
  const readOverview = useCallback(async (signal: AbortSignal) => {
    const months = monthStarts(new Date(month + 'T12:00:00'))
    if (preview) return previewOverview(months, comparing)
    if (!supabase || !userId) throw new Error('Sign-in required')
    return fetchOverview(supabase, userId, months, comparing, signal)
  }, [month, comparing, preview, userId])
  const readRows = useCallback(async (signal: AbortSignal) => {
    if (preview) {
      const rows = previewTransactions(activityMonth)
      return { rows: rows.slice(page * pageSize, (page + 1) * pageSize), count: rows.length }
    }
    if (!supabase || !userId) throw new Error('Sign-in required')
    return fetchTransactions(supabase, userId, page, signal, activityMonth)
  }, [page, activityMonth, preview, userId])
  const databaseOverview = useFinanceRead(readOverview, !sheetsMode)
  const databaseActivity = useFinanceRead(readRows, !sheetsMode)
  const overview = sheetsMode ? {
    result: mapResult(sheet.result, data => sheetOverview(data, monthStarts(new Date(month + 'T12:00:00')), comparing)),
    retry: sheet.retry,
  } : databaseOverview
  const activity = sheetsMode ? {
    result: mapResult(sheet.result, data => {
      const rows = activityMonth ? data.rows.filter(row => row.transaction_date.startsWith(activityMonth.slice(0, 7))) : data.rows
      return { rows: rows.slice(page * pageSize, (page + 1) * pageSize), count: rows.length }
    }),
    retry: sheet.retry,
  } : databaseActivity
  function refresh() {
    if (sheetsMode) sheet.retry()
    else { databaseActivity.retry(); databaseOverview.retry() }
  }
  function setActiveNav(nav: string) {
    setPage(0)
    setAllDates(false)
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
        <div className="workspace-switch"><span className="workspace-avatar">{email?.[0]?.toUpperCase() ?? 'F'}</span><span className="workspace-copy"><b>Il mio spazio</b><small>Conto personale</small></span></div>
        <span className="nav-label">NAVIGAZIONE</span>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={activeNav === 'Overview' ? 'selected' : ''} onClick={() => setActiveNav('Overview')}><LayoutDashboard size={18} /> Riepilogo</button>
          <button className={activeNav === 'Transactions' ? 'selected' : ''} onClick={() => setActiveNav('Transactions')}><CreditCard size={18} /> Movimenti <span className="nav-count">{activity.result.status === 'ready' ? activity.result.data.count : ''}</span></button>
        </nav>
        <div className="sidebar-bottom">
          {installVisible && <div className="install-card"><button className="install-dismiss" aria-label="Dismiss install prompt" onClick={() => setInstallVisible(false)}><X size={14} /></button><span className="install-icon"><Smartphone size={17} /></span><b>Take it with you</b><p>Install Finance on your phone for a full-screen experience.</p><Button variant="secondary" className="install-button" onClick={installApp}>{installPrompt ? 'Install app' : 'How to install'}</Button>{installNotice && <p className="install-notice">{installNotice}</p>}</div>}
          {userId && <button className="sidebar-link sign-out" onClick={logout}><LogOut size={17} /> Esci</button>}
          <div className="user-row"><span className="user-avatar">{email?.slice(0, 1).toUpperCase() ?? 'F'}</span><span><b>{email ?? (preview ? 'Preview account' : 'Conto personale')}</b></span></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar"><div className="breadcrumb"><span>Finance</span><span className="crumb-slash">/</span><b>{activeNav === 'Transactions' ? 'Movimenti' : 'Riepilogo'}</b></div><div className="topbar-actions"><span className="top-date"><CalendarDays size={16} /> {unfiltered ? 'Tutto lo storico' : monthLabel(month)}</span><span className="user-avatar top-user">{email?.slice(0, 1).toUpperCase() ?? 'F'}</span></div></header>
        <div className="dashboard-content">
          {preview && <div className="preview-banner"><span><i /> Anteprima · Dati di esempio</span></div>}
          <div className="page-heading"><div><h1>{activeNav === 'Transactions' ? 'Movimenti' : 'Riepilogo mensile'}</h1><p>{unfiltered ? 'Tutto lo storico' : monthLabel(month)}{!unfiltered && month === monthStart(new Date()) && ' · mese in corso'}</p></div>
            {!preview && <div className="finance-actions">
              <Button variant="secondary" className="view-all" onClick={refresh}><RefreshCw size={14} /> Aggiorna</Button>
              {!sheetsMode && <Button onClick={() => { setExpenseSaved(false); setExpenseOpen(true) }}>Aggiungi spesa</Button>}
            </div>}
          </div>
          {activeNav === 'Transactions' && <label className="all-dates"><input type="checkbox" checked={allDates}
            onChange={event => { setAllDates(event.target.checked); setPage(0) }} /> Tutto lo storico</label>}
          {!unfiltered && <PeriodPicker month={month} comparison={comparison} onMonth={selectMonth} onComparison={setComparison}
            showComparison={activeNav !== 'Transactions'} />}
          {expenseSaved && <p className="expense-success" role="status">Spesa salvata.</p>}
          {!sheetsMode && expenseOpen && userId && supabase && <ExpenseDialog client={supabase} userId={userId} onClose={() => setExpenseOpen(false)}
            onSaved={date => {
              selectMonth(date.slice(0, 7) + '-01')
              setExpenseOpen(false)
              setExpenseSaved(true)
              activity.retry()
              overview.retry()
            }} />}
          {activeNav !== 'Transactions' && (overview.result.status === 'ready'
            ? <FinanceOverview source={sheetsMode ? 'sheets' : 'database'} data={overview.result.data} onMonth={selectMonth} />
            : <ReadStatus label="riepilogo" failed={overview.result.status === 'error'} retry={overview.retry} />)}
          {activity.result.status === 'ready'
            ? <TransactionList period={activityMonth} {...activity.result.data} full={activeNav === 'Transactions'} page={page} onPage={setPage} onViewAll={() => setActiveNav('Transactions')} />
            : <ReadStatus label="movimenti" failed={activity.result.status === 'error'} retry={activity.retry} />}
          <footer className="dashboard-footer"><span>Finance / Personal overview</span><span>{preview ? 'Sample data' : sheetsMode ? 'Google Sheets · Sola lettura' : 'Supabase'}</span></footer>
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Main navigation"><button className={activeNav === 'Overview' ? 'active' : ''} onClick={() => setActiveNav('Overview')}><LayoutDashboard size={19} /><span>Riepilogo</span></button><button className={activeNav === 'Transactions' ? 'active' : ''} onClick={() => setActiveNav('Transactions')}><CreditCard size={19} /><span>Movimenti</span></button>{userId && <button onClick={logout}><LogOut size={19} /><span>Esci</span></button>}</nav>
    </div>
  )
}

function mapResult<T, U>(result: Result<T>, map: (data: T) => U): Result<U> {
  return result.status === 'ready' ? { status: 'ready', data: map(result.data) } : result
}

function ReadStatus({ label, failed, retry }: { label: string; failed: boolean; retry: () => void }) {
  return <Card className="read-status">{failed
    ? <><span role="alert">Caricamento non riuscito ({label}).</span> <Button variant="secondary" className="view-all" onClick={retry}>Riprova</Button></>
    : <span role="status">Caricamento {label}…</span>}</Card>
}
