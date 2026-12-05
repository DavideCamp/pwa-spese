import { monthLabel, pageSize, type Transaction } from '../finance'
import { Button, Card } from './ui'

type Props = {
  period?: string
  rows: Transaction[]
  count: number
  full: boolean
  page: number
  onPage: (page: number) => void
  onViewAll: () => void
}

export function TransactionList({ period, rows, count, full, page, onPage, onViewAll }: Props) {
  return <Card className="transactions-card">
    <div className="card-heading transactions-heading"><div>
      <h2>{full ? 'Elenco movimenti' : 'Ultimi movimenti'}</h2><p>{period ? monthLabel(period) : 'Tutti i periodi'} · {count} movimenti</p>
    </div>{!full && count > 4 && <Button variant="secondary" className="view-all" onClick={onViewAll}>Vedi tutti</Button>}</div>
    {rows.length === 0 ? <p className="data-notice">{period ? 'Nessun movimento nel mese selezionato.' : 'Nessun movimento registrato.'}</p> :
      <div className="transaction-table-wrap"><table>
        <thead><tr><th>MOVIMENTO</th><th>CATEGORIA</th><th>DATA</th><th className="amount-cell">IMPORTO</th></tr></thead>
        <tbody>{(full ? rows : rows.slice(0, 4)).map(row => {
          const name = row.merchant || row.description || row.transaction_type
          return <tr key={row.id}>
            <td><div className="transaction-name"><span className="transaction-mark">{name[0].toUpperCase()}</span><b>{name}</b>
              {row.account && <small>{row.account}</small>}
              {row.excludedFromTotals && <small>Escluso dai calcoli</small>}
              {row.status !== 'posted' && <small>{row.status.replaceAll('_', ' ')}</small>}</div></td>
            <td><span className="category-pill">{row.category?.name ?? 'Senza categoria'}</span></td>
            <td className="transaction-date">{new Date(row.transaction_date + 'T12:00:00').toLocaleDateString('it-IT', { dateStyle: 'medium' })}</td>
            <td className={`amount-cell transaction-amount ${row.amount > 0 ? 'positive' : ''}`}>{row.amount.toLocaleString('it-IT', { style: 'currency', currency: row.currency, signDisplay: 'exceptZero' })}</td>
          </tr>
        })}</tbody>
      </table></div>}
    {full && (count > pageSize || page > 0) && <div className="transaction-pages">
      <Button variant="secondary" className="view-all" disabled={page === 0} onClick={() => onPage(page - 1)}>Indietro</Button>
      <span>Pagina {page + 1}</span>
      <Button variant="secondary" className="view-all" disabled={(page + 1) * pageSize >= count} onClick={() => onPage(page + 1)}>Avanti</Button>
    </div>}
  </Card>
}
