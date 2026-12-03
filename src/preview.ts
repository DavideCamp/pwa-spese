import { emptyMonth, type Overview, type Transaction } from './finance'

export function previewOverview(months: string[]): Overview {
  const income = [4450, 4720, 4590, 5120, 4890, 5230]
  const spent = [2390, 2810, 2550, 2960, 2680, 2486.3]
  return {
    months: months.map((month, i) => ({
      ...emptyMonth(month), external_income: income[i], expenses: spent[i],
      net_cashflow: income[i] - spent[i], saving_rate_percent: 100 * (1 - spent[i] / income[i]),
    })),
    categories: [
      { category_id: 1, category_name: 'Home & bills', gross_spending: 890 },
      { category_id: 2, category_name: 'Food & dining', gross_spending: 546 },
      { category_id: 3, category_name: 'Transport', gross_spending: 212 },
      { category_id: 4, category_name: 'Other', gross_spending: 168 },
    ],
    balance: { captured_on: months[5], total_net_worth: 12840.50 },
    euroCashFlow: true, euroBalance: true,
  }
}

export function previewTransactions(date: string): Transaction[] {
  return [
    { merchant: 'Whole Foods Market', name: 'Groceries', amount: -68.40 },
    { merchant: 'Spotify Premium', name: 'Subscriptions', amount: -10.99 },
    { merchant: 'Monthly salary', name: 'Income', amount: 3850 },
    { merchant: 'Metro Milano', name: 'Transport', amount: -2.20 },
  ].map((row, id) => ({
    id, merchant: row.merchant, description: null, category: { name: row.name }, amount: row.amount,
    transaction_date: date, currency: 'EUR', status: 'posted', transaction_type: row.amount > 0 ? 'income' : 'expense',
  }))
}
