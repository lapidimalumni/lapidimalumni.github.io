import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { getServiceClient } from '../_shared/supabase.ts'
import { TAGS, JOB_TOPICS, LIMITS, getProfession, getTag } from '../_shared/tags.ts'
import { cleanLink, cleanText, textLength } from '../_shared/text.ts'

const LOOKUPS_PER_DAY = 20
const MAX_RESULTS = 24
const DAY_MS = 24 * 60 * 60 * 1000
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

interface MemberRow {
  id: string
  full_name_en: string
  full_name_he: string
  cohort_start: number
  headline: string
  tags: string[]
}

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

// Expected refusals. Sent as 200 because supabase-js hides the body of a non-2xx.
const refuse = (error: 'invalid' | 'limit' | 'too_many_posts') => json({ error })

const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString()

/** Search words, each with the headline pattern and the tags it stands for. */
function searchTerms(text: string) {
  // Same separators as search_members() in schema.sql
  const split = (s: string) => s.toLowerCase().replace(/[-/|,.()@&:;"'·•]/g, ' ').split(/\s+/).filter(Boolean)
  return split(text).slice(0, 6).map(word => {
    // Match from the start of a word ("ai" is not in "chair"), except in
    // Hebrew, where prefixes attach to the word.
    const start = /[\u05D0-\u05EA]/.test(word) ? '' : ' '
    return {
      like: `%${start}${word.replace(/[\\%_]/g, '\\$&')}%`,
      tags: TAGS
        .filter(tag => ` ${split(`${tag.en} ${tag.he} ${tag.aka ?? ''}`).join(' ')}`.includes(start + word))
        .map(tag => tag.id),
    }
  })
}

serve(async (req) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const body = await req.json()
    const { session_token, action } = body
    if (typeof session_token !== 'string' || !UUID.test(session_token)) return json({ error: 'Unauthorized' }, 401)

    const supabase = getServiceClient()

    /** Unwrap a query result; a database error becomes a 500 rather than an empty answer. */
    // deno-lint-ignore no-explicit-any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const run = async (query: PromiseLike<{ data: any; error: unknown; count?: number | null }>) => {
      const result = await query
      if (result.error) throw result.error
      return result
    }

    const { data: session } = await run(
      supabase.from('sessions').select('alumni_id').eq('token', session_token).maybeSingle()
    )
    if (!session) return json({ error: 'Unauthorized' }, 401)
    const me: string = session.alumni_id

    /** Count one contact lookup. False, and not counted, once the daily limit is reached. */
    const countLookup = async () => {
      // Record first, count second: parallel requests can't slip past the limit.
      const { data: entry } = await run(
        supabase.from('contact_lookups').insert({ alumni_id: me }).select('id').single()
      )
      const { count } = await run(
        supabase.from('contact_lookups').select('id', { count: 'exact', head: true })
          .eq('alumni_id', me).gt('created_at', daysAgo(1))
      )
      if ((count ?? 0) <= LOOKUPS_PER_DAY) return true
      await run(supabase.from('contact_lookups').delete().eq('id', entry.id))
      return false
    }

    if (action === 'get-profile') {
      const { data } = await run(
        supabase.from('alumni').select('email, headline, tags, contact, searchable').eq('id', me).single()
      )
      return json({
        data: {
          headline: data.headline,
          tags: data.tags.filter(getTag),
          contact: data.contact ?? data.email,
          searchable: data.searchable,
        },
      })
    }

    if (action === 'save-profile') {
      const headline = cleanText(body.headline)
      const contact = cleanText(body.contact)
      const tags = Array.isArray(body.tags) ? [...new Set(body.tags)] : []
      if (
        textLength(headline) > LIMITS.headline ||
        textLength(contact) > LIMITS.contact ||
        tags.length > LIMITS.tags ||
        !tags.every(id => typeof id === 'string' && getTag(id))
      ) return refuse('invalid')

      const { data: account } = await run(supabase.from('alumni').select('email').eq('id', me).single())
      const isLoginEmail = contact.toLowerCase() === account.email.toLowerCase()
      await run(
        supabase.from('alumni').update({
          headline,
          tags,
          contact: contact && !isLoginEmail ? contact : null,
          profile_edited_at: new Date().toISOString(),
        }).eq('id', me)
      )
      return json({ data: { headline, tags, contact: contact || account.email } })
    }

    // On its own, so that hiding doesn't count as editing the profile (which
    // would stop the LinkedIn import from filling it in).
    if (action === 'set-searchable') {
      if (typeof body.searchable !== 'boolean') return refuse('invalid')
      await run(supabase.from('alumni').update({ searchable: body.searchable }).eq('id', me))
      return json({ data: { searchable: body.searchable } })
    }

    if (action === 'search') {
      const text = cleanText(body.text).slice(0, 100)
      const profession = typeof body.profession === 'string' ? getProfession(body.profession) : undefined
      const areas = Array.isArray(body.areas) ? body.areas : []
      if (
        (body.profession && !profession) ||
        !areas.every((id: unknown) => typeof id === 'string' && getTag(id)?.group === 'field')
      ) return refuse('invalid')

      // A full name gets that person's record, whatever else is selected. It
      // includes the contact, so it counts as a lookup; past the daily limit
      // the record comes without it.
      if (text.includes(' ')) {
        const { data: matches } = await run(supabase.rpc('find_members_by_name', { p_name: text }))
        if (matches.length) {
          const { data: profiles } = await run(
            supabase.from('alumni').select('id, headline, tags').in('id', matches.map((m: { id: string }) => m.id))
          )
          const showContact = await countLookup()
          return json({
            data: {
              members: matches.map(({ contact, ...m }: MemberRow & { contact: string }) => {
                const { headline, tags } = profiles.find((p: MemberRow) => p.id === m.id)
                return { ...m, headline, tags: tags.filter(getTag), ...(showContact && { contact }) }
              }),
              total: matches.length,
            },
          })
        }
      }

      // Any of the profession's tags, and any of the chosen areas. An empty
      // pattern never matches a headline, so only the tags count.
      const anyOf = (tags: string[]) => ({ like: '', tags })
      const terms = [
        ...searchTerms(text),
        ...(profession ? [anyOf(profession.tags)] : []),
        ...(areas.length ? [anyOf(areas)] : []),
      ]
      // No "list everyone": something has to be asked for.
      if (!terms.length) return json({ data: { members: [], total: 0 } })

      const { data: rows } = await run(
        supabase.rpc('search_members', { p_tags: [], p_terms: terms, p_limit: MAX_RESULTS })
      )
      return json({
        data: {
          members: rows.map((m: MemberRow) => ({
            id: m.id,
            full_name_en: m.full_name_en,
            full_name_he: m.full_name_he,
            cohort_start: m.cohort_start,
            headline: m.headline,
            tags: m.tags.filter(getTag),
          })),
          total: rows[0]?.total ?? 0,
        },
      })
    }

    // By id, from a search result or a post.
    if (action === 'lookup-contact') {
      const memberId = body.member_id
      if (typeof memberId !== 'string' || !UUID.test(memberId)) return refuse('invalid')
      if (!(await countLookup())) return refuse('limit')

      const { data: member } = await run(
        supabase.from('alumni').select('email, contact, searchable').eq('id', memberId).maybeSingle()
      )
      // Someone hidden from search is still reachable through a post they published.
      let visible = member?.searchable
      if (member && !visible) {
        const { count: posts } = await run(
          supabase.from('member_posts').select('id', { count: 'exact', head: true })
            .eq('alumni_id', memberId).gt('created_at', daysAgo(LIMITS.postDays))
        )
        visible = (posts ?? 0) > 0
      }
      return json({ data: { contact: visible ? member.contact ?? member.email : null } })
    }

    if (action === 'list-posts') {
      const { data: posts } = await run(
        supabase.from('member_posts')
          .select('id, alumni_id, topic, body, contact, link, created_at, alumni(full_name_en, full_name_he, cohort_start)')
          .in('topic', JOB_TOPICS)
          .gt('created_at', daysAgo(LIMITS.postDays))
          .order('created_at', { ascending: false })
          .limit(100)
      )
      return json({ data: { posts } })
    }

    if (action === 'add-post') {
      const text = cleanText(body.body, { multiline: true })
      const contact = cleanText(body.contact)
      const link = cleanLink(body.link)
      const length = textLength(text)
      if (
        length < 1 || length > LIMITS.post ||
        !contact || textLength(contact) > LIMITS.contact ||
        link === null || link.length > LIMITS.link ||
        !JOB_TOPICS.includes(body.topic)
      ) return refuse('invalid')

      const { data: post } = await run(
        supabase.from('member_posts').insert({ alumni_id: me, topic: body.topic, body: text, contact, link: link || null }).select('id').single()
      )
      const { count } = await run(
        supabase.from('member_posts').select('id', { count: 'exact', head: true })
          .eq('alumni_id', me).in('topic', JOB_TOPICS).gt('created_at', daysAgo(LIMITS.postDays))
      )
      if ((count ?? 0) > LIMITS.activePosts) {
        await run(supabase.from('member_posts').delete().eq('id', post.id))
        return refuse('too_many_posts')
      }
      return json({ data: { id: post.id } })
    }

    if (action === 'delete-post') {
      if (typeof body.id !== 'string' || !UUID.test(body.id)) return refuse('invalid')
      const { data: account } = await run(supabase.from('alumni').select('role').eq('id', me).single())
      let query = supabase.from('member_posts').delete().eq('id', body.id)
      if (account.role !== 'admin') query = query.eq('alumni_id', me) // admins moderate
      await run(query)
      return json({ data: {} })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (error) {
    console.error(error)
    return json({ error: 'An error occurred' }, 500)
  }
})
