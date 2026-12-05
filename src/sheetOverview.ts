import type { CashFlow, CategorySpending, Overview, SheetLedger } from './finance'

export function sheetOverview(ledger: SheetLedger, months: string[], comparison: string): Overview {
  const selected = months[months.length - 1]
  const periods = new Set([...months, comparison])
  const totals = new Map<string, { income: number; spent: number }>()
  const categoryIds = new Map<string, number>()
  const spending = new Map<string, CategorySpending>()
  const catalog = new Map<string, Overview['configuredCategories'][number]>()
  for (const row of ledger.rows) {
    if (row.excludedFromTotals) continue
    const month = row.transaction_date.slice(0, 7) + '-01'
    const name = row.category?.name ?? 'Senza categoria'
    const id = categoryIds.get(name) ?? categoryIds.size + 1
    categoryIds.set(name, id)
    const type = row.amount < 0 ? 'expense' : 'income'
    catalog.set(type + id, { id, name, category_type: type })
    if (!periods.has(month)) continue
    const total = totals.get(month) ?? { income: 0, spent: 0 }
    const cents = Math.round(Math.abs(row.amount) * 100)
    if (row.amount < 0) {
      total.spent += cents
      if (month === selected || month === comparison) {
        const key = month + '/' + id
        const category = spending.get(key) ?? { month, category_id: id, category_name: name, gross_spending: 0 }
        category.gross_spending += cents
        spending.set(key, category)
      }
    } else total.income += cents
    totals.set(month, total)
  }
  const flows: CashFlow[] = [...totals].map(([month, { income, spent }]) => ({
    month, external_income: income / 100, expenses: spent / 100, net_cashflow: (income - spent) / 100,
    saving_rate_percent: income ? (income - spent) * 100 / income : null,
  }))
  const balanceAt = (month: string) => ledger.balances.filter(b => b.captured_on.slice(0, 7) <= month.slice(0, 7)).at(-1) ?? null
  return {
    months, comparison, flows, categories: [...spending.values()].map(row => ({ ...row, gross_spending: row.gross_spending / 100 })),
    configuredCategories: [...catalog.values()].sort((a, b) => a.name.localeCompare(b.name)),
    latestTransactionMonth: ledger.rows.length ? ledger.rows[0].transaction_date.slice(0, 7) + '-01' : null,
    balance: balanceAt(selected), comparisonBalance: balanceAt(comparison), nonEuroMonths: [], euroBalance: true,
  }
}
