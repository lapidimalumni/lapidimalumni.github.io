/**
 * Sign in as the test account once, so the members area can be checked against
 * the real backend from a local copy of the site.
 *
 *   node scripts/test-login.mjs     asks for the email, then for the login link
 *   npm run dev:live                the local site, signed in as that account
 *
 * The session is saved in .env.live.local (git-ignored) and is never printed.
 * It works until "Logout" is pressed in dev:live, which also ends it on the
 * server. Admin accounts are refused.
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createInterface } from 'node:readline/promises'

process.chdir(path.resolve(import.meta.dirname, '..'))
process.loadEnvFile('.env')
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = process.env

async function call(name, body) {
  const response = await fetch(`${url}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || result.error) throw new Error(result.error || `HTTP ${response.status}`)
  return result.data
}

const prompt = createInterface({ input: process.stdin, output: process.stdout })
try {
  const email = (await prompt.question('Email of the test account: ')).trim()
  await call('send-magic-link', { email })
  const link = await prompt.question('Copy the login link from the email (without opening it) and paste it here: ')
  const token = link.match(/token=([0-9a-f-]{36})/i)?.[1]
  if (!token) throw new Error('That is not a login link.')

  const { session_token, user } = await call('verify-magic-link', { token })
  if (user.role === 'admin') {
    await call('logout', { session_token })
    throw new Error('This is an admin account. Use a regular member.')
  }
  fs.writeFileSync('.env.live.local', `VITE_DEV_FAKE_AUTH=false\nVITE_TEST_SESSION=${session_token}\n`)
  console.log(`Signed in as ${user.full_name_en}. Saved to .env.live.local`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  prompt.close()
}
