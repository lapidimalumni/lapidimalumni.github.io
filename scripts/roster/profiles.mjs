/**
 * Fill in members' taglines and tags from their LinkedIn profiles.
 *
 *   node scripts/roster/profiles.mjs export     members without a profile -> profiles.json
 *   (fill in "headline" and "tags" for each entry)
 *   node scripts/roster/profiles.mjs check      validate the file, send nothing
 *   node scripts/roster/profiles.mjs import     send it
 *
 * File:   members_do_not_commit/profiles.json
 * Tags:   ids from supabase/functions/_shared/tags.ts, "role" and "field" only.
 *         The "open" group (looking for a job, hiring...) is for members to set.
 * Needs:  Node 22.18+, and LAPIDIM_ADMIN_TOKEN for export and import (see
 *         import_alumni.mjs for how to get it).
 *
 * Members who edited their own profile are skipped, so re-running is safe.
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { getTag, LIMITS } from '../../supabase/functions/_shared/tags.ts'

// Works from any folder
process.chdir(path.resolve(import.meta.dirname, '../..'))

const FILE = path.join('members_do_not_commit', 'profiles.json')
const DELAY_MS = 150
const mode = process.argv[2]

// Not process.exit(): on Windows, Node can crash if it is called right after a fetch.
function fail(message) {
  throw Object.assign(new Error(message), { fatal: true })
}

function readEnvFile(file) {
  if (!fs.existsSync(file)) return {}
  const out = {}
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/)
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
  }
  return out
}

const env = { ...readEnvFile('.env'), ...readEnvFile('.env.local'), ...process.env }

async function admin(action, payload = {}) {
  const response = await fetch(`${env.VITE_SUPABASE_URL}/functions/v1/admin`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ session_token: process.env.LAPIDIM_ADMIN_TOKEN, action, ...payload }),
  })
  const body = await response.json().catch(() => ({}))
  if (response.status === 401 || response.status === 403) fail('Not an admin session. Get a fresh LAPIDIM_ADMIN_TOKEN.')
  if (!response.ok || body.error) throw new Error(body.error || `HTTP ${response.status}`)
  return body.data
}

async function main() {
  if (!['export', 'check', 'import'].includes(mode)) fail('Usage: node scripts/roster/profiles.mjs export|check|import')
  if (mode !== 'check') {
    if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY) fail('VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY missing from .env')
    if (!process.env.LAPIDIM_ADMIN_TOKEN) fail('LAPIDIM_ADMIN_TOKEN is not set.')
  }

  if (mode === 'export') {
    if (fs.existsSync(FILE)) fail(`${FILE} already exists. Import it, or move it away first.`)
    const { alumni } = await admin('list-alumni')
    const todo = alumni.filter(a => a.linkedin_url && !a.headline && !a.profile_edited_at)
    const entries = todo.map(a => ({ id: a.id, name: a.full_name_en, linkedin_url: a.linkedin_url, headline: '', tags: [] }))
    fs.writeFileSync(FILE, JSON.stringify(entries, null, 2) + '\n')
    console.log(`${entries.length} of ${alumni.length} members written to ${FILE}`)
    console.log(`${alumni.filter(a => !a.linkedin_url).length} members have no LinkedIn URL`)
    return
  }

  if (!fs.existsSync(FILE)) fail(`${FILE} not found. Run export first.`)
  const entries = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  const problems = entries.flatMap(e => {
    const bad = e.tags.filter(id => !getTag(id) || getTag(id).group === 'open')
    return [
      ...(bad.length ? [`${e.name}: tags not allowed here: ${bad.join(', ')}`] : []),
      ...(e.tags.length > LIMITS.tags ? [`${e.name}: more than ${LIMITS.tags} tags`] : []),
      ...([...e.headline].length > LIMITS.headline ? [`${e.name}: headline over ${LIMITS.headline} characters`] : []),
    ]
  })
  if (problems.length) fail(problems.join('\n'))

  const ready = entries.filter(e => e.headline || e.tags.length)
  console.log(`${ready.length} ready, ${entries.length - ready.length} still empty`)
  if (mode === 'check') return

  let updated = 0, skipped = 0, failed = 0
  for (const { id, name, headline, tags } of ready) {
    try {
      const result = await admin('import-profile', { profile: { id, headline, tags } })
      if (result.updated) updated++
      else skipped++
    } catch (error) {
      if (error.fatal) throw error // a bad token fails for everyone
      failed++
      console.error(`${name}: ${error.message}`)
    }
    await new Promise(resolve => setTimeout(resolve, DELAY_MS))
  }
  console.log(`updated ${updated}, skipped ${skipped} (edited by the member, or removed), failed ${failed}`)
  if (failed) process.exitCode = 1
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
