import { lazy, Suspense, type ReactNode } from 'react'
import { ArrowDownLeft, ArrowDownRight, ArrowUpRight, Wallet } from 'lucide-react'
import type { Overview } from '../finance'
import { Card } from './ui'

const CashFlowChart = lazy(() => import('./CashFlowChart'))
const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const date = new Intl.DateTimeFormat('en-IE', { dateStyle: 'medium' })

function Metric({ title, value, note, icon }: { title: string; value: string; note: string; icon: ReactNode }) {
  return <Card className="metric-card">
    <div className="metric-top"><span>{title}</span><i>{icon}</i></div>
    <strong className="metric-value">{value}</strong><div className="metric-foot">{note}</div>
  </Card>
}

export function FinanceOverview({ data }: { data: Overview }) {
  const { months, categories, balance, euroBalance, euroCashFlow } = data
  const current = months[months.length - 1]
  const cash = (value: number) => euroCashFlow ? euros.format(value) : '—'
  const note = euroCashFlow ? 'Posted transactions' : 'Totals require EUR transactions'
  const balanceNote = !euroBalance ? 'Totals require EUR accounts'
    : balance ? date.format(new Date(balance.captured_on + 'T12:00:00')) : 'No monthly snapshot yet'

  return <>
    <div className="summary-grid">
      <Metric title="Latest recorded balance" value={balance && euroBalance ? euros.format(balance.total_net_worth) : '—'} note={balanceNote} icon={<Wallet size={17} />} />
      <Metric title="Income this month" value={cash(current.external_income)} note={note} icon={<ArrowDownLeft size={17} />} />
      <Metric title="Spent this month" value={cash(current.expenses)} note={note} icon={<ArrowDownRight size={17} />} />
      <Metric title="Savings rate" value={euroCashFlow && current.saving_rate_percent !== null ? current.saving_rate_percent.toFixed(1) + '%' : '—'}
        note={euroCashFlow ? 'Net cash flow / income' : note} icon={<ArrowUpRight size={17} />} />
    </div>
    {euroCashFlow && <div className="overview-grid">
      <Card className="chart-card">
        <div className="card-heading"><div><h2>Cash flow</h2><p>Income and spending over the last six months</p></div></div>
        <div className="chart-legend"><span><i className="legend-income" /> Income</span><span><i className="legend-spent" /> Spending</span></div>
        <div className="chart-area"><Suspense fallback={<div className="chart-loading" />}><CashFlowChart months={months} /></Suspense></div>
        <div className="chart-foot"><span>Net cash flow</span><strong>{cash(current.net_cashflow)}</strong><span className="chart-foot-note">This month</span></div>
      </Card>
      <Card className="category-card">
        <div className="card-heading"><div><h2>Spending by category</h2><p>Top categories this month</p></div></div>
        <div className="category-total"><strong>{cash(current.expenses)}</strong><span>spent this month</span></div>
        {categories.length === 0 && <p className="data-notice">No posted expenses this month.</p>}
        <div className="category-list">{categories.map((category, i) =>
          <div className="category-item" key={category.category_id}>
            <div className="category-row"><span><i className={`category-dot dot-${i}`} />{category.category_name}</span><b>{cash(category.gross_spending)}</b></div>
            <div className="progress-track"><i className={`progress-fill fill-${i}`} style={{ width: `${current.expenses > 0 ? Math.min(100, 100 * category.gross_spending / current.expenses) : 0}%` }} /></div>
          </div>)}</div>
      </Card>
    </div>}
  </>
}
