import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createClient } from '@supabase/supabase-js'
import { createServer } from 'vite'

test('the overview shows configured income and expense categories before the first transaction', async () => {
  const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, watch: null }, esbuild: { jsx: 'automatic' } })
  try {
    const { fetchOverview, monthStarts } = await vite.ssrLoadModule('/src/finance.ts')
    const { FinanceOverview } = await vite.ssrLoadModule('/src/components/FinanceOverview.tsx')
    const userId = 'test-owner'
    const client = createClient('https://finance.invalid', 'test-key', {
      global: { fetch: async input => {
        const url = new URL(input)
        assert.equal(url.searchParams.get('user_id'), 'eq.' + userId)
        if (url.pathname.endsWith('/categories')) {
          assert.equal(url.searchParams.get('is_active'), 'eq.true')
          return Response.json([
            { id: 1, name: 'Trasporto locale', category_type: 'expense' },
            { id: 2, name: 'Reddito mensile', category_type: 'income' },
          ])
        }
        return Response.json([])
      } },
    })
    const data = await fetchOverview(client, userId, monthStarts(new Date(2026, 11, 1)), '2026-11-01', new AbortController().signal)
    const html = renderToStaticMarkup(createElement(FinanceOverview, { data, onMonth() {} }))
    assert.ok(html.includes('Trasporto locale'), 'expense category missing from dashboard')
    assert.ok(html.includes('Reddito mensile'), 'income category missing from dashboard')
    assert.ok(html.includes('Nessun movimento registrato nel tuo account.'))
    assert.equal(data.flows.length, 0)
  } finally {
    await vite.close()
  }
})
