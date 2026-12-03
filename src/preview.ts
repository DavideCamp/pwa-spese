import { monthStart, monthStarts, type Overview, type Transaction } from './finance'

const sampleMonths = monthStarts(new Date())
const income = [4450, 4720, 4590, 5120, 4890, 5230]
const spent = [2390, 2810, 2550, 2960, 2680, 2486.3]
const sampleFlows = sampleMonths.map((month, i) => ({
  month, external_income: income[i], expenses: spent[i], net_cashflow: income[i] - spent[i],
  saving_rate_percent: 100 * (1 - spent[i] / income[i]),
}))

export function previewOverview(months: string[], comparison: string): Overview {
  const selected = months[months.length - 1]
  function balanceAt(period: string) {
    const i = sampleMonths.filter(month => month <= period).length - 1
    return i < 0 ? null : { captured_on: sampleMonths[i], total_net_worth: 6000 + i * 1300 }
  }
  return {
    configuredCategories: [
      { id: 1, name: 'Casa', category_type: 'expense' },
      { id: 2, name: 'Altre spese', category_type: 'expense' },
      { id: 3, name: 'Stipendio', category_type: 'income' },
    ],
    months, comparison, flows: sampleFlows.filter(row => months.includes(row.month) || row.month === comparison),
    categories: sampleFlows.filter(row => row.month === selected || row.month === comparison).flatMap(row => [
      { month: row.month, category_id: 1, category_name: 'Casa', gross_spending: 890 },
      { month: row.month, category_id: 2, category_name: 'Altre spese', gross_spending: row.expenses - 890 },
    ]),
    balance: balanceAt(selected), comparisonBalance: balanceAt(comparison),
    euroBalance: true, nonEuroMonths: [], latestTransactionMonth: monthStart(new Date()),
  }
}

export function previewTransactions(period?: string): Transaction[] {
  return sampleFlows.filter(row => !period || row.month === period).reverse().flatMap(row =>
    [{ name: 'Stipendio', amount: row.external_income }, { name: 'Casa', amount: -890 }, { name: 'Altre spese', amount: 890 - row.expenses }].map((item, index) => ({
      id: Number(row.month.slice(0, 7).replace('-', '')) * 10 + index, merchant: item.name, description: null, category: { name: item.name },
      amount: item.amount, transaction_date: row.month, currency: 'EUR', status: 'posted', transaction_type: item.amount > 0 ? 'income' : 'expense',
    })))
}
