import type { IncomingMessage, ServerResponse } from 'node:http'
import { readGoogleLedger } from '../server/sheet-ledger.ts'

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
