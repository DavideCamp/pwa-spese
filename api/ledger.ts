import type { IncomingMessage, ServerResponse } from 'node:http'
import { GoogleAuth } from 'google-auth-library'
import type { SheetLedger, Transaction } from '../src/finance.ts'

const archives = [
  'AUG - 2023', 'SEPT- 2023', 'OCT - 2023', 'NOV - 2023', 'DEC - 2023',
  'GEN-2024', 'FEB-2024', 'MAR-2024', 'APR-2024', 'MAY-2024', 'JUN-2024',
  'JUL-2024', 'AUG-2024', 'SEPT-2024', 'OCT-2024', 'NOV-2024', 'DEC-2024',
]
const ranges = [
  "'2025 Transaction'!A:F", "'2026 Module'!A:G",
  ...archives.map(name => "'" + name + "'!B54:J"),
  "'2023-2024 Summary'!A3:M11", "'2025 - Summary'!A25:M25", "'Summary 2026'!A32:M32",
]
type Cell = string | number | boolean | null | undefined
type Grid = Cell[][]
type Values = { values?: Grid }

function parseDate(value: Cell) {
  // UNFORMATTED_VALUE returns dates as days from 1899-12-30 in the sheet's timezone.
  if (typeof value !== 'number' || value < 1 || value >= 2958466) throw new Error('Invalid transaction date')
  return new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000).toISOString().slice(0, 10)
}

function checkHeader(row: Cell[], labels: string[]) {
  if (labels.some((label, index) => label && String(row[index] ?? '').trim() !== label))
    throw new Error('Unrecognised sheet layout')
}

function optionalText(value: Cell) { return String(value ?? '').trim() || null }

export function parseLedger(values: Values[]): SheetLedger {
  if (values.length !== ranges.length) throw new Error('Incomplete sheet response')
  const rows: Transaction[] = []
  function add(date: Cell, amount: Cell, description: Cell, category: Cell, account: Cell, sign = 1, excluded = false) {
    if (typeof amount !== 'number' || !Number.isFinite(amount)) throw new Error('Invalid transaction amount')
    const signed = sign * amount
    const name = optionalText(category)
    rows.push({
      id: rows.length + 1, transaction_date: parseDate(date), amount: signed, merchant: null,
      description: optionalText(description), account: optionalText(account), category: name ? { name } : null,
      currency: 'EUR', status: 'posted', transaction_type: signed < 0 ? 'expense' : 'income',
      ...(excluded && { excludedFromTotals: true }),
    })
  }
  for (const [index, response] of values.slice(0, 2).entries()) {
    const [header = [], ...body] = response.values ?? []
    const dateColumn = index === 0 ? 0 : 1
    checkHeader(header, index === 0 ? ['Date', 'Month', 'Account', 'Value', 'Category', 'Description']
      : ['Informazioni cronologiche', 'Date', 'Account', 'Value (€)', 'Category', 'Description'])
    const hasExclusions = index === 1 && optionalText(header[6]) === 'Escludi dai calcoli'
    for (const row of body) {
      // The 2025 Month formula also fills hundreds of otherwise empty rows.
      if (![row[dateColumn], ...row.slice(2, 6)].some(value => optionalText(value))) continue
      add(row[dateColumn], row[3], row[5], row[4], row[2], 1, hasExclusions && row[6] === true)
    }
  }
  for (const response of values.slice(2, 2 + archives.length)) {
    const [header = [], ...body] = response.values ?? []
    const labels = ['Data', 'Importo', 'Descrizione', 'Categoria']
    checkHeader(header, [...labels, '', ...labels])
    for (const row of body) {
      for (const offset of [0, 5]) {
        const [date, amount, description, category] = row.slice(offset, offset + 4)
        if ([date, amount, description, category].some(value => optionalText(value)))
          add(date, amount, description, category, null, offset === 0 ? -1 : 1)
      }
    }
  }
  rows.sort((a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id)
  const [history, year2025, year2026] = values.slice(-3)
  const balances: SheetLedger['balances'] = []
  function addBalances(row: Cell[] = [], year: number, label: string, startMonth = 1) {
    checkHeader(row, [label])
    for (let month = startMonth; month <= 12; month++) {
      const amount = row[month]
      if (typeof amount === 'number' && Number.isFinite(amount))
        balances.push({ captured_on: year + '-' + String(month).padStart(2, '0') + '-01', total_net_worth: amount })
    }
  }
  addBalances(history.values?.[0], 2023, 'Saldo iniziale', 8)
  addBalances(history.values?.[8], 2024, 'Saldo iniziale')
  addBalances(year2025.values?.[0], 2025, 'Totale al primo del mese')
  addBalances(year2026.values?.[0], 2026, 'Totale')
  return { rows, balances }
}

export async function readGoogleLedger(sheetId: string, credentialsJson: string) {
  const auth = new GoogleAuth({
    credentials: JSON.parse(credentialsJson),
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  })
  const url = new URL('https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(sheetId) + '/values:batchGet')
  for (const range of ranges) url.searchParams.append('ranges', range)
  url.searchParams.set('valueRenderOption', 'UNFORMATTED_VALUE')
  url.searchParams.set('dateTimeRenderOption', 'SERIAL_NUMBER')
  const result = await auth.request<{ valueRanges: Values[] }>({ url: url.href, timeout: 15000 })
  return parseLedger(result.data.valueRanges)
}

export default async function ledger(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Vary', 'Authorization')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  function send(status: number, payload: unknown) {
    res.statusCode = status
    res.end(JSON.stringify(payload))
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return send(405, { error: 'method_not_allowed' })
  }
  const authorization = req.headers.authorization
  if (!authorization || !/^Bearer [^\s]+$/i.test(authorization)) return send(401, { error: 'sign_in_required' })
  const { VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, FINANCE_OWNER_ID, FINANCE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_JSON } = process.env
  if (!VITE_SUPABASE_URL || !VITE_SUPABASE_PUBLISHABLE_KEY || !FINANCE_OWNER_ID || !FINANCE_SHEET_ID || !GOOGLE_SERVICE_ACCOUNT_JSON)
    return send(503, { error: 'configuration_unavailable' })
  try {
    const session = await fetch(new URL('/auth/v1/user', VITE_SUPABASE_URL), {
      headers: { authorization, apikey: VITE_SUPABASE_PUBLISHABLE_KEY },
      signal: AbortSignal.timeout(8000), redirect: 'error',
    })
    if ([401, 403].includes(session.status)) return send(401, { error: 'sign_in_required' })
    if (!session.ok) return send(503, { error: 'auth_unavailable' })
    const user = await session.json()
    if (!user || typeof user !== 'object' || !('id' in user) || user.id !== FINANCE_OWNER_ID) return send(403, { error: 'owner_only' })
    return send(200, await readGoogleLedger(FINANCE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_JSON))
  } catch {
    // Upstream errors may include credentials, request headers and private spreadsheet cells.
    return send(502, { error: 'ledger_unavailable' })
  }
}
