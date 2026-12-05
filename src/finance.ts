import type { SupabaseClient } from '@supabase/supabase-js'

export type CashFlow = {
  month: string
  external_income: number
  expenses: number
  net_cashflow: number
  saving_rate_percent: number | null
}

export type CategorySpending = { month: string; category_id: number; category_name: string; gross_spending: number }
export type Transaction = {
  excludedFromTotals?: boolean
  id: number
  transaction_date: string
  description: string | null
  account?: string | null
  merchant: string | null
  amount: number
  currency: string
  transaction_type: string
  status: string
  category: { name: string } | null
}

type ConfiguredCategory = { id: number; name: string; category_type: 'expense' | 'income' }

export type Overview = {
  configuredCategories: ConfiguredCategory[]
  months: string[]
  flows: CashFlow[]
  comparison: string
  categories: CategorySpending[]
  balance: Snapshot | null
  comparisonBalance: Snapshot | null
  nonEuroMonths: string[]
  euroBalance: boolean
  latestTransactionMonth: string | null
}

export function monthStart(date: Date, offset = 0) {
  const first = new Date(date.getFullYear(), date.getMonth() + offset, 1)
  return `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-01`
}

export function monthStarts(today: Date) {
  return Array.from({ length: 6 }, (_, index) => monthStart(today, index - 5))
}

export type SheetLedger = { rows: Transaction[]; balances: Snapshot[] }

type Snapshot = { captured_on: string; total_net_worth: number }

export function shiftMonth(month: string, offset: number) {
  return monthStart(new Date(month + 'T12:00:00'), offset)
}

export function monthLabel(month: string, short = false) {
  return new Date(month + 'T12:00:00').toLocaleDateString('it-IT', { month: short ? 'short' : 'long', year: 'numeric' })
}

export async function fetchOverview(client: SupabaseClient, userId: string, months: string[], comparison: string, signal: AbortSignal): Promise<Overview> {
  const selected = months[months.length - 1]
  const periods = [...new Set([...months, comparison])]
  const snapshot = (month: string) => client.from('net_worth_history').select('captured_on,total_net_worth')
    .eq('user_id', userId).lt('captured_on', shiftMonth(month, 1)).order('captured_on', { ascending: false })
    .limit(1).abortSignal(signal).maybeSingle<Snapshot>().throwOnError()

  async function categoryTotals() {
    const rows: CategorySpending[] = []
    const size = 200
    while (true) {
      const { data } = await client.from('monthly_category_spending').select('month,category_id,category_name,gross_spending')
        .eq('user_id', userId).in('month', [selected, comparison]).gt('gross_spending', 0)
        .order('month').order('category_id').range(rows.length, rows.length + size - 1)
        .abortSignal(signal).returns<CategorySpending[]>().throwOnError()
      rows.push(...data)
      if (data.length < size) return rows
    }
  }

  async function flowHistory() {
    const { data } = await client.from('monthly_saving_rate')
      .select('month,external_income,expenses,net_cashflow,saving_rate_percent')
      .eq('user_id', userId).in('month', periods).abortSignal(signal).returns<CashFlow[]>().throwOnError()
    // These views add nominal amounts. Check only months that have posted rows.
    const currencyChecks = await Promise.all(data.map(async row => {
      const result = await client.from('transactions').select('currency').eq('user_id', userId).eq('status', 'posted')
        .neq('currency', 'EUR').gte('transaction_date', row.month).lt('transaction_date', shiftMonth(row.month, 1))
        .limit(1).abortSignal(signal).throwOnError()
      return result.data.length ? [row.month] : []
    }))
    return { flows: data, nonEuroMonths: currencyChecks.flat() }
  }

  const [history, categories, balance, comparisonBalance, foreignAccounts, latest, catalog] = await Promise.all([
    flowHistory(), categoryTotals(), snapshot(selected), snapshot(comparison),
    client.from('accounts').select('currency').eq('user_id', userId).neq('currency', 'EUR')
      .limit(1).abortSignal(signal).throwOnError(),
    client.from('transactions').select('transaction_date').eq('user_id', userId)
      .order('transaction_date', { ascending: false }).limit(1).abortSignal(signal).maybeSingle().throwOnError(),
    client.from('categories').select('id,name,category_type').eq('user_id', userId).eq('is_active', true)
      .order('name').order('id').abortSignal(signal).returns<ConfiguredCategory[]>().throwOnError(),
  ])
  return {
    configuredCategories: catalog.data,
    ...history, months, comparison, categories, balance: balance.data, comparisonBalance: comparisonBalance.data,
    euroBalance: foreignAccounts.data.length === 0,
    latestTransactionMonth: latest.data ? latest.data.transaction_date.slice(0, 7) + '-01' : null,
  }
}

export const pageSize = 20

export async function fetchTransactions(client: SupabaseClient, userId: string, page: number, signal: AbortSignal, month?: string) {
  const start = page * pageSize
  const query = client.from('transactions')
    .select('id,transaction_date,merchant,description,amount,currency,transaction_type,status,category:categories!transactions_category_owner_fkey(name)', { count: 'exact' })
    .eq('user_id', userId).order('transaction_date', { ascending: false }).order('id', { ascending: false })
  if (month) query.gte('transaction_date', month).lt('transaction_date', shiftMonth(month, 1))
  const { data, count } = await query.range(start, start + pageSize - 1).abortSignal(signal).returns<Transaction[]>().throwOnError()
  return { rows: data, count: count ?? data.length }
}
