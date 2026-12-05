import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { createServer } from 'node:http'
import ledger, { parseLedger } from '../api/ledger.ts'
import { sheetOverview } from '../src/sheetOverview.ts'

const days = iso => (Date.parse(iso + 'T00:00:00Z') - Date.UTC(1899, 11, 30)) / 86400000
function fixture() {
  const historical = ['Data', 'Importo', 'Descrizione', 'Categoria', '', 'Data', 'Importo', 'Descrizione', 'Categoria']
  const historyBalances = [['Saldo iniziale'], ...Array(7).fill([]), ['Saldo iniziale']]
  const values = [
    { values: [['Date', 'Month', 'Account', 'Value', 'Category', 'Description'], [days('2025-01-01'), 1, 'A', -1.11, 'Casa', 'A'], ['', 1]] },
    { values: [['Informazioni cronologiche', 'Date', 'Account', 'Value (€)', 'Category', 'Description'],
      ['', days('2025-01-02'), 'A', 100, 'Pay', 'B'], ['', days('2026-03-08'), 'A', -4.01, 'Casa', 'C']] },
    ...Array.from({ length: 17 }, () => ({ values: [historical] })),
    { values: historyBalances }, { values: [['Totale al primo del mese', 1000]] }, { values: [['Totale', 1100, '', 0]] },
  ]
  values[2].values.push([days('2023-08-01'), 4, 'D', 'Spesa', '', days('2023-08-03'), 9, 'E', 'Entrata'])
  return values
}

test('reads paired legacy entries, ignores filler, keeps real dates, signs and recorded balances', () => {
  const data = parseLedger(fixture())
  assert.equal(data.rows.length, 5)
  assert.deepEqual(data.rows.map(row => row.amount), [-4.01, 100, -1.11, 9, -4])
  const view = sheetOverview(data, ['2025-01-01'], '2023-08-01')
  assert.equal(view.flows.find(f => f.month === '2025-01-01').net_cashflow, 98.89)
  assert.equal(view.flows.find(f => f.month === '2023-08-01').expenses, 4)
  assert.equal(view.categories.find(c => c.category_name === 'Casa').gross_spending, 1.11)
  assert.equal(view.balance.total_net_worth, 1000)
  assert.equal(view.comparisonBalance, null)
  assert.equal(view.latestTransactionMonth, '2026-03-01')
  assert.equal(sheetOverview(data, ['2026-03-01'], '2026-02-01').balance.total_net_worth, 0)
})

test('checked sheet entries stay visible and are excluded from totals and comparisons', () => {
  const values = fixture()
  const records = values[1].values
  records[0].push('Escludi dai calcoli')
  records[1].push(true)
  records[2].push(false)
  records.push(['', '', '', '', '', '', false])
  const ledger = parseLedger(values)
  assert.equal(ledger.rows.length, 5)
  assert.equal(ledger.rows.find(row => row.amount === 100).excludedFromTotals, true)
  const overview = sheetOverview(ledger, ['2026-03-01'], '2025-01-01')
  assert.equal(overview.flows.find(flow => flow.month === '2025-01-01').external_income, 0)
  assert.equal(overview.flows.find(flow => flow.month === '2026-03-01').expenses, 4.01)
  records[2][6] = true
  const excluded = sheetOverview(parseLedger(values), ['2026-03-01'], '2025-01-01')
  assert.ok(!excluded.categories.some(category => category.month === '2026-03-01'))
})

test('incomplete ranges, changed headers and invalid amounts fail visibly', () => {
  assert.throws(() => parseLedger([]), /Incomplete/)
  const data = fixture()
  data[0].values[1][3] = 'invalid'
  assert.throws(() => parseLedger(data), /amount/)
  data[0].values[0][3] = 'Budget'
  assert.throws(() => parseLedger(data), /layout/)
})

test('writes, missing or invalid sessions and authenticated nonowners cannot read the sheet', async t => {
  const server = createServer(ledger).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  const send = globalThis.fetch
  t.after(() => new Promise(resolve => server.close(resolve)))
  const env = { VITE_SUPABASE_URL: 'https://auth.invalid', VITE_SUPABASE_PUBLISHABLE_KEY: 'test-key', FINANCE_OWNER_ID: 'owner', FINANCE_SHEET_ID: 'test', GOOGLE_SERVICE_ACCOUNT_JSON: '{}' }
  for (const [k,v] of Object.entries(env)) {
    const original = process.env[k]
    process.env[k] = v
    t.after(() => { if (original === undefined) delete process.env[k]; else process.env[k] = original })
  }
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(String(input), 'https://auth.invalid/auth/v1/user')
    return options.headers.authorization === 'Bearer other'
      ? Response.json({ id: 'other' }) : Response.json({}, { status: 401 })
  })
  for (const [options, expected] of [[{method:'POST'},405], [{},401], [{headers:{Authorization:'Bearer invalid'}},401], [{headers:{Authorization:'Bearer other'}},403]]) {
    const response = await send(url, options)
    assert.equal(response.status, expected)
    assert.ok(response.headers.get('cache-control').includes('no-store'))
  }
})
