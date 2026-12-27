import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { getServiceClient } from '../_shared/supabase.ts'

/**
 * Signs in as the test account without the email, for debugging the live
 * members area (scripts/test-session.mjs). No CORS headers: not for browsers.
 *
 * Off unless both secrets are set. Only ever for TEST_ACCOUNT_EMAIL, and never
 * for an admin.
 */
const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } })

// Comparing hashes: the time it takes says nothing about the key.
const sha256 = async (text: string) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).join()

serve(async (req) => {
  try {
    const key = Deno.env.get('TEST_SESSION_KEY') ?? ''
    const email = (Deno.env.get('TEST_ACCOUNT_EMAIL') ?? '').trim().toLowerCase()
    const given = req.headers.get('x-test-key') ?? ''
    if (key.length < 32 || !email || (await sha256(given)) !== (await sha256(key))) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const supabase = getServiceClient()
    const { data: account, error } = await supabase
      .from('alumni').select('id, role, full_name_en').eq('email', email).maybeSingle()
    if (error) throw error
    if (!account) return json({ error: 'No member has the TEST_ACCOUNT_EMAIL address' }, 404)
    if (account.role !== 'alumni') return json({ error: 'The test account must not be an admin' }, 403)

    const token = crypto.randomUUID()
    const { error: insertError } = await supabase.from('sessions').insert({ alumni_id: account.id, token })
    if (insertError) throw insertError
    return json({ data: { session_token: token, name: account.full_name_en } })
  } catch (error) {
    console.error(error)
    return json({ error: 'An error occurred' }, 500)
  }
})
