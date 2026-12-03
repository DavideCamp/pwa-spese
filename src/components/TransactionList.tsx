import { pageSize, type Transaction } from '../finance'
import { Button, Card } from './ui'

type Props = {
  rows: Transaction[]
  count: number
  full: boolean
  page: number
  onPage: (page: number) => void
  onViewAll: () => void
}

export function TransactionList({ rows, count, full, page, onPage, onViewAll }: Props) {
  return <Card className="transactions-card">
    <div className="card-heading transactions-heading"><div>
      <h2>{full ? 'Transactions' : 'Recent transactions'}</h2><p>Your latest account activity</p>
    </div>{!full && count > 4 && <Button variant="secondary" className="view-all" onClick={onViewAll}>View all</Button>}</div>
    {rows.length === 0 ? <p className="data-notice">No transactions here yet.</p> :
      <div className="transaction-table-wrap"><table>
        <thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th className="amount-cell">AMOUNT</th></tr></thead>
        <tbody>{(full ? rows : rows.slice(0, 4)).map(row => {
          const name = row.merchant || row.description || row.transaction_type
          return <tr key={row.id}>
            <td><div className="transaction-name"><span className="transaction-mark">{name[0].toUpperCase()}</span><b>{name}</b>
              {row.status !== 'posted' && <small>{row.status.replaceAll('_', ' ')}</small>}</div></td>
            <td><span className="category-pill">{row.category?.name ?? 'Uncategorised'}</span></td>
            <td className="transaction-date">{new Date(row.transaction_date + 'T12:00:00').toLocaleDateString('en-IE', { dateStyle: 'medium' })}</td>
            <td className={`amount-cell transaction-amount ${row.amount > 0 ? 'positive' : ''}`}>{row.amount.toLocaleString('en-IE', { style: 'currency', currency: row.currency, signDisplay: 'exceptZero' })}</td>
          </tr>
        })}</tbody>
      </table></div>}
    {full && (count > pageSize || page > 0) && <div className="transaction-pages">
      <Button variant="secondary" className="view-all" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</Button>
      <span>Page {page + 1}</span>
      <Button variant="secondary" className="view-all" disabled={(page + 1) * pageSize >= count} onClick={() => onPage(page + 1)}>Next</Button>
    </div>}
  </Card>
}
