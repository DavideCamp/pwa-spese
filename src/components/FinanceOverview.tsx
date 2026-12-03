import { lazy, Suspense, useState, type ReactNode } from 'react'
import { ArrowDownLeft, ArrowDownRight, Percent, Wallet } from 'lucide-react'
import { monthLabel, type Overview } from '../finance'
import { Card } from './ui'

const CashFlowChart = lazy(() => import('./CashFlowChart'))
const euros = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })
const signed = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', signDisplay: 'exceptZero' })
const points = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })
const money = (value: number | null | undefined) => value == null ? '—' : euros.format(value)

function Metric({ title, value, note, icon }: { title: string; value: string; note: string; icon: ReactNode }) {
  return <Card className="metric-card">
    <div className="metric-top"><span>{title}</span><i>{icon}</i></div>
    <strong className="metric-value">{value}</strong><div className="metric-foot">{note}</div>
  </Card>
}

export function FinanceOverview({ data, onMonth, source }: { source?: 'sheets' | 'database'; data: Overview; onMonth: (month: string) => void }) {
  const [allCategories, setAllCategories] = useState(false)
  const { months, comparison, balance, comparisonBalance, latestTransactionMonth } = data
  const month = months[months.length - 1]
  const lookup = (period: string) => data.nonEuroMonths.includes(period) ? undefined : data.flows.find(row => row.month === period)
  const current = lookup(month)
  const other = lookup(comparison)
  const baseline = monthLabel(comparison, true)
  const delta = (a?: number | null, b?: number | null, rate = false) => {
    if (b == null) return baseline + ' · dato non disponibile'
    if (a == null) return baseline + ' · ' + (rate ? b.toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%' : euros.format(b))
    return (rate ? points.format(a - b) + ' punti' : signed.format(a - b)) + ' vs ' + baseline
  }
  const trend = months.map(period => {
    const row = lookup(period)
    return { month: monthLabel(period, true), income: row?.external_income ?? null, spent: row?.expenses ?? null }
  })
  const groups = new Map<number, { id: number; name: string; selected: number; previous: number }>()
  for (const row of data.categories) {
    const group = groups.get(row.category_id) ?? { id: row.category_id, name: row.category_name, selected: 0, previous: 0 }
    if (row.month === month) group.selected = row.gross_spending
    if (row.month === comparison) group.previous = row.gross_spending
    groups.set(row.category_id, group)
  }
  const categories = [...groups.values()].sort((a, b) => b.selected - a.selected || b.previous - a.previous || a.name.localeCompare(b.name))
  const selectedBalance = data.euroBalance ? balance : null
  const balanceDate = selectedBalance && new Date(selectedBalance.captured_on + 'T12:00:00').toLocaleDateString('it-IT')
  const hasPosted = data.flows.some(row => row.month === month)

  return <>
    {!hasPosted && <div className="period-notice"><span>{latestTransactionMonth ? 'Nessun movimento contabilizzato a ' + monthLabel(month) + '.' : 'Nessun movimento registrato nel tuo account.'}</span>
      {latestTransactionMonth && latestTransactionMonth !== month &&
        <button onClick={() => onMonth(latestTransactionMonth)}>Vai a {monthLabel(latestTransactionMonth)}</button>}
    </div>}
    {(data.nonEuroMonths.includes(month) || data.nonEuroMonths.includes(comparison)) &&
      <p className="data-notice">I mesi con movimenti in altre valute sono esclusi dai totali in euro.</p>}
    <div className="summary-grid">
      <Metric title="Saldo rilevato" value={money(selectedBalance?.total_net_worth)}
        note={balanceDate ? 'Al ' + balanceDate : data.euroBalance ? 'Nessun saldo rilevato entro il periodo' : 'Sono presenti conti in altre valute'} icon={<Wallet size={17} />} />
      <Metric title="Entrate" value={money(current?.external_income)} note={delta(current?.external_income, other?.external_income)} icon={<ArrowDownLeft size={17} />} />
      <Metric title="Spese" value={money(current?.expenses)} note={delta(current?.expenses, other?.expenses)} icon={<ArrowDownRight size={17} />} />
      <Metric title="Tasso di risparmio" value={current?.saving_rate_percent == null ? '—' : current.saving_rate_percent.toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%'}
        note={delta(current?.saving_rate_percent, other?.saving_rate_percent, true)} icon={<Percent size={17} />} />
    </div>
    <div className="overview-grid">
      <Card className="chart-card">
        <div className="card-heading"><div><h2>Flusso di cassa</h2><p>{monthLabel(months[0])} – {monthLabel(month)}</p></div></div>
        {trend.some(row => row.income !== null) ? <>
          <div className="chart-legend"><span><i className="legend-income" /> Entrate</span><span><i className="legend-spent" /> Spese</span></div>
          <div className="chart-area"><Suspense fallback={<div className="chart-loading" />}><CashFlowChart trend={trend} /></Suspense></div>
        </> : <p className="data-notice">Nessun dato in euro nei sei mesi selezionati.</p>}
        <div className="chart-foot"><span>Flusso netto del mese</span><strong>{money(current?.net_cashflow)}</strong><span>{delta(current?.net_cashflow, other?.net_cashflow)}</span></div>
        <details className="history-table"><summary>Dettaglio dei sei mesi</summary><div className="transaction-table-wrap"><table>
          <thead><tr><th>Mese</th><th>Entrate</th><th>Spese</th><th>Netto</th></tr></thead>
          <tbody>{months.slice().reverse().map(period => { const row = lookup(period); return <tr key={period}>
            <td><button onClick={() => onMonth(period)}>{monthLabel(period, true)}</button></td>
            <td>{money(row?.external_income)}</td><td>{money(row?.expenses)}</td><td>{money(row?.net_cashflow)}</td>
          </tr> })}</tbody></table></div></details>
      </Card>
      <Card className="category-card">
        <div className="card-heading"><div><h2>Spese per categoria</h2><p>Spese contabilizzate, prima dei rimborsi</p></div></div>
        {categories.length ? <><div className="transaction-table-wrap compare-table"><table>
          <thead><tr><th>Categoria</th><th>{monthLabel(month, true)}</th><th>{baseline}</th><th>Differenza</th></tr></thead>
          <tbody>{(allCategories ? categories : categories.slice(0, 5)).map((group) => <tr key={group.id}>
            <td>{group.name}</td><td>{money(current && group.selected)}</td><td>{money(other && group.previous)}</td>
            <td>{current && other ? signed.format(group.selected - group.previous) : '—'}</td>
          </tr>)}</tbody></table></div>
          {categories.length > 5 && <button className="text-link" onClick={() => setAllCategories(!allCategories)}>{allCategories ? 'Mostra meno' : 'Mostra tutte (' + categories.length + ')'}</button>}
        </> : <p className="data-notice">Nessuna spesa contabilizzata nei due mesi.</p>}
        {data.configuredCategories.length > 0 && <details className="category-catalog" open={!latestTransactionMonth}>
          <summary>{source === 'sheets' ? 'Categorie nello storico' : 'Categorie attive'} ({data.configuredCategories.length})</summary>
          {(['expense', 'income'] as const).map(type => {
            const items = data.configuredCategories.filter(category => category.category_type === type)
            return items.length > 0 && <section key={type}>
              <h3>{type === 'expense' ? 'Spese' : 'Entrate'} ({items.length})</h3>
              <ul>{items.map(category => <li key={category.id}>{category.name}</li>)}</ul>
            </section>
          })}
        </details>}
      </Card>
    </div>
    {selectedBalance && comparisonBalance && selectedBalance.captured_on !== comparisonBalance.captured_on &&
      <p className="data-notice">Variazione del saldo rilevato: {delta(selectedBalance.total_net_worth, comparisonBalance.total_net_worth)} (saldo di confronto al {new Date(comparisonBalance.captured_on + 'T12:00:00').toLocaleDateString('it-IT')}).</p>}
  </>
}
