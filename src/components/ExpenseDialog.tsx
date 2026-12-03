import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { expenseAmount, expenseOptions, saveExpense } from '../expenses'
import { useFinanceRead } from '../useFinanceRead'
import { Button } from './ui'

type Props = { client: SupabaseClient; userId: string; onClose: () => void; onSaved: (date: string) => void }

function localToday() {
  const today = new Date()
  return [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-')
}

export function ExpenseDialog({ client, userId, onSaved, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const inFlight = useRef(false)
  const [requestId] = useState(() => crypto.randomUUID())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(localToday)
  const [description, setDescription] = useState('')
  const [accountId, setAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [setupName, setSetupName] = useState('')
  const [accountType, setAccountType] = useState('checking')
  const [uncertain, setUncertain] = useState(false)
  const read = useCallback((signal: AbortSignal) => expenseOptions(client, userId, signal), [client, userId])
  const options = useFinanceRead(read)
  const choices = options.result.status === 'ready' ? options.result.data : undefined
  const needsAccount = choices?.accounts.length === 0
  const setup = needsAccount || choices?.categories.length === 0
  const account = choices?.accounts.find(row => String(row.id) === accountId)
    ?? (choices?.accounts.length === 1 ? choices.accounts[0] : undefined)
  const category = choices?.categories.find(row => String(row.id) === categoryId)
    ?? (choices?.categories.length === 1 ? choices.categories[0] : undefined)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (inFlight.current || !choices) return
    setMessage('')
    inFlight.current = true
    setBusy(true)
    try {
      if (setup) {
        const name = setupName.trim()
        if (!name) { setMessage('Inserisci un nome.'); return }
        const write = needsAccount
          ? client.from('accounts').insert({ user_id: userId, name, account_type: accountType, currency: 'EUR' })
          : client.from('categories').insert({ user_id: userId, name, category_type: 'expense' })
        await write.throwOnError()
        setSetupName('')
        options.retry()
        return
      }
      if (!account || !category) { setMessage('Seleziona un conto e una categoria.'); return }
      if (expenseAmount(amount) === null) {
        setMessage('Inserisci un importo positivo con al massimo due decimali.')
        return
      }
      await saveExpense(client, userId, requestId, { account, categoryId: category.id, amount, date, description })
      onSaved(date)
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined
      if (setup) {
        setMessage('Controlla se il nome è già in uso o riprova con la connessione attiva.')
        options.retry()
      } else if (typeof code !== 'string' || !code || code === '23505') {
        setUncertain(true)
        setMessage('Salvataggio da verificare. Riprova per confermare la stessa spesa.')
      } else {
        setMessage('Salvataggio non riuscito. Controlla i dati e riprova.')
      }
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return <dialog className="expense-dialog" ref={dialog} aria-labelledby="expense-title"
    onCancel={event => { event.preventDefault(); if (!inFlight.current) onClose() }}>
    <h2 id="expense-title">Aggiungi spesa</h2>
    <form onSubmit={submit}>
      {options.result.status === 'loading' && <p role="status">Caricamento conti e categorie…</p>}
      {options.result.status === 'error' && <p role="alert">Caricamento non riuscito. <Button type="button" variant="secondary" onClick={options.retry}>Riprova</Button></p>}
      {choices && <fieldset disabled={busy || uncertain} className="expense-fields">
        {setup ? <>
          <p>{needsAccount ? 'Crea il tuo primo conto in euro per registrare la spesa.' : 'Crea una categoria per questa spesa.'}</p>
          <label>{needsAccount ? 'Nome del conto' : 'Nome della categoria'}
            <input required value={setupName} onChange={event => setSetupName(event.target.value)} />
          </label>
          {needsAccount && <label>Tipo di conto<select value={accountType} onChange={event => setAccountType(event.target.value)}>
            <option value="checking">Conto corrente</option><option value="cash">Contanti</option><option value="card">Carta</option>
          </select></label>}
        </> : <>
          <label>Conto<select required value={account?.id ?? ''} onChange={event => setAccountId(event.target.value)}>
            <option value="" disabled>Seleziona conto</option>
            {choices.accounts.map(row => <option key={row.id} value={row.id}>{row.name} ({row.currency})</option>)}
          </select></label>
          <div className="expense-pair">
            <label>Importo{account && ' (' + account.currency + ')'}<input required type="text" inputMode="decimal" placeholder="0,00"
              value={amount} onChange={event => setAmount(event.target.value)} /></label>
            <label>Data<input required type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
          </div>
          <label>Categoria<select required value={category?.id ?? ''} onChange={event => setCategoryId(event.target.value)}>
            <option value="" disabled>Seleziona categoria</option>
            {choices.categories.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select></label>
          <label>Descrizione (facoltativa)<input value={description} onChange={event => setDescription(event.target.value)} /></label>
        </>}
      </fieldset>}
      {message && <p role="alert" className="expense-error">{message}</p>}
      <div className="expense-actions">
        <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>Chiudi</Button>
        {choices && <Button type="submit" disabled={busy}>
          {busy ? 'Salvataggio…' : setup ? (needsAccount ? 'Crea conto' : 'Crea categoria') : uncertain ? 'Riprova' : 'Salva spesa'}
        </Button>}
      </div>
    </form>
  </dialog>
}
