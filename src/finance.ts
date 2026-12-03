import type { SupabaseClient } from '@supabase/supabase-js'

export type CashFlow = {
  month: string
  external_income: number
  expenses: number
  net_cashflow: number
  saving_rate_percent: number | null
}

type CategorySpending = { category_id: number; category_name: string; gross_spending: number }
export type Transaction = {
  id: number
  transaction_date: string
  description: string | null
  merchant: string | null
  amount: number
  currency: string
  transaction_type: string
  status: string
  category: { name: string } | null
}

export type Overview = {
  months: CashFlow[]
  categories: CategorySpending[]
  balance: { captured_on: string; total_net_worth: number } | null
  euroCashFlow: boolean
  euroBalance: boolean
}

export function monthStart(date: Date, offset = 0) {
  const first = new Date(date.getFullYear(), date.getMonth() + offset, 1)
  return `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-01`
}

export function monthStarts(today: Date) {
  return Array.from({ length: 6 }, (_, index) => monthStart(today, index - 5))
}

export function emptyMonth(month: string): CashFlow {
  return { month, external_income: 0, expenses: 0, net_cashflow: 0, saving_rate_percent: null }
}

export async function fetchOverview(client: SupabaseClient, userId: string, months: string[], signal: AbortSignal): Promise<Overview> {
  const current = months[months.length - 1]
  const nextMonth = monthStart(new Date(current + 'T12:00:00'), 1)
  const [flows, categories, snapshots, foreignTransactions, foreignAccounts] = await Promise.all([
    client.from('monthly_saving_rate')
      .select('month,external_income,expenses,net_cashflow,saving_rate_percent')
      .eq('user_id', userId).gte('month', months[0]).lte('month', current)
      .abortSignal(signal).returns<CashFlow[]>().throwOnError(),
    client.from('monthly_category_spending')
      .select('category_id,category_name,gross_spending').eq('user_id', userId).eq('month', current)
      .gt('gross_spending', 0).order('gross_spending', { ascending: false }).order('category_id').limit(4)
      .abortSignal(signal).returns<CategorySpending[]>().throwOnError(),
    client.from('net_worth_history').select('captured_on,total_net_worth').eq('user_id', userId)
      .order('captured_on', { ascending: false }).limit(1).abortSignal(signal).maybeSingle().throwOnError(),
    // The existing summary views sum amounts without currency conversion.
    client.from('transactions').select('currency').eq('user_id', userId).eq('status', 'posted')
      .neq('currency', 'EUR').gte('transaction_date', months[0]).lt('transaction_date', nextMonth)
      .limit(1).abortSignal(signal).throwOnError(),
    client.from('accounts').select('currency').eq('user_id', userId).neq('currency', 'EUR')
      .limit(1).abortSignal(signal).throwOnError(),
  ])
  return {
    months: months.map(month => flows.data.find(row => row.month === month) ?? emptyMonth(month)),
    categories: categories.data,
    balance: snapshots.data,
    euroCashFlow: foreignTransactions.data.length === 0,
    euroBalance: foreignAccounts.data.length === 0,
  }
}

export const pageSize = 20

export async function fetchTransactions(client: SupabaseClient, userId: string, page: number, signal: AbortSignal) {
  const start = page * pageSize
  const { data, count } = await client.from('transactions')
    .select('id,transaction_date,merchant,description,amount,currency,transaction_type,status,category:categories!transactions_category_owner_fkey(name)', { count: 'exact' })
    .eq('user_id', userId).order('transaction_date', { ascending: false }).order('id', { ascending: false })
    .range(start, start + pageSize - 1).abortSignal(signal).returns<Transaction[]>().throwOnError()
  return { rows: data, count: count ?? data.length }
}
