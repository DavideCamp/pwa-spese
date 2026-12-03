import type { SupabaseClient } from '@supabase/supabase-js'

export type ExpenseAccount = { id: number; name: string; currency: string }
type Category = { id: number; name: string }

export async function expenseOptions(client: SupabaseClient, userId: string, signal: AbortSignal) {
  const [accounts, categories] = await Promise.all([
    client.from('accounts').select('id,name,currency').eq('user_id', userId)
      .eq('is_active', true).order('name').order('id').abortSignal(signal).returns<ExpenseAccount[]>().throwOnError(),
    client.from('categories').select('id,name').eq('user_id', userId).eq('category_type', 'expense')
      .eq('is_active', true).order('name').order('id').abortSignal(signal).returns<Category[]>().throwOnError(),
  ])
  return { accounts: accounts.data, categories: categories.data }
}

export function expenseAmount(input: string) {
  const value = input.trim().replace(',', '.')
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(value) || Number(value) <= 0) return null
  return '-' + value
}

type Expense = { amount: string; date: string; description: string; account: ExpenseAccount; categoryId: number }

export async function saveExpense(client: SupabaseClient, userId: string, requestId: string, expense: Expense) {
  const amount = expenseAmount(expense.amount)
  if (amount === null) throw new Error('Importo non valido.')
  const { error } = await client.from('transactions').insert({
    user_id: userId, account_id: expense.account.id, category_id: expense.categoryId,
    transaction_type: 'expense', status: 'posted', source: 'manual', source_hash: requestId,
    amount, currency: expense.account.currency, transaction_date: expense.date,
    description: expense.description.trim() || null,
  })
  if (!error) return
  // The unique (user_id, source_hash) index lets a retry recognise an acknowledged-late insert.
  if (error.code === '23505') {
    const { data } = await client.from('transactions').select('id').eq('user_id', userId)
      .eq('source_hash', requestId).maybeSingle().throwOnError()
    if (data) return
  }
  throw error
}
