/**
 * Get a session for the test account from the live backend, for "npm run dev:live".
 *
 *   node scripts/test-session.mjs         new session (ends the previous one)
 *   node scripts/test-session.mjs end     end it
 *
 * Needs .env.test-session.local with TEST_SESSION_KEY, the same as in the
 * Supabase secrets. The session goes to .env.live.local and is never printed.
 * Both files are git-ignored.
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

process.chdir(path.resolve(import.meta.dirname, '..'))
const SESSION_FILE = '.env.live.local'
process.loadEnvFile('.env')
if (fs.existsSync('.env.test-session.local')) process.loadEnvFile('.env.test-session.local')
if (fs.existsSync(SESSION_FILE)) process.loadEnvFile(SESSION_FILE)
const env = process.env

async function call(name, body, headers = {}) {
  const response = await fetch(`${env.VITE_SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY, ...headers },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || result.error) throw new Error(`${name}: ${result.error || result.message || `HTTP ${response.status}`}`)
  return result.data
}

try {
  if (env.VITE_TEST_SESSION) {
    await call('logout', { session_token: env.VITE_TEST_SESSION })
    fs.rmSync(SESSION_FILE)
    console.log('Previous session ended')
  }
  if (process.argv[2] !== 'end') {
    if (!env.TEST_SESSION_KEY) throw new Error('TEST_SESSION_KEY is missing from .env.test-session.local')
    const { session_token, name } = await call('test-session', {}, { 'x-test-key': env.TEST_SESSION_KEY })
    fs.writeFileSync(SESSION_FILE, `VITE_DEV_FAKE_AUTH=false\nVITE_TEST_SESSION=${session_token}\n`)
    console.log(`Signed in as ${name}`)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
