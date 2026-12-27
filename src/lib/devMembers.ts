import { getProfession, LIMITS } from '../data/tags'
import { devUser } from './devAuth'
import type { MemberPost, MemberProfile, MemberResult } from './members'

// In-memory stand-in for the members edge function, used only by the local
// dev-auth bypass (no backend to ask). Everyone here is made up.

let profile: MemberProfile = {
  headline: 'Software Engineer at Example Labs',
  tags: ['software', 'cloud'],
  contact: devUser.email,
  searchable: true,
}

const people: MemberResult[] = [
  { id: 'dev-1', full_name_en: 'Dana Example', full_name_he: 'דנה לדוגמה', cohort_start: 2014, headline: 'Co-Founder & CTO at Example Health', tags: ['founder', 'executive', 'health', 'ai', 'hiring'] },
  { id: 'dev-2', full_name_en: 'Omer Sample', full_name_he: 'עומר דוגמן', cohort_start: 2018, headline: 'PhD candidate | Machine learning for chip design', tags: ['student', 'research', 'ai', 'chips', 'collaborate'] },
  { id: 'dev-3', full_name_en: 'Noa Placeholder', full_name_he: 'נועה פלוני', cohort_start: 2011, headline: 'VP R&D, security', tags: ['executive', 'eng-management', 'security', 'mentor'] },
]

let posts: MemberPost[] = [
  { id: 'post-1', alumni_id: 'dev-1', topic: 'hiring', body: 'Backend lead for a digital health startup in Haifa. Small team, hybrid.', contact: 'dana@example.com', link: 'https://www.example.com/jobs/1', created_at: '2026-12-18T09:00:00Z', alumni: people[0] },
  { id: 'post-2', alumni_id: 'dev-3', topic: 'job', body: 'ניהול פיתוח בתחום הסייבר, מרכז או היברידי.', contact: '050-000-0000', link: null, created_at: '2026-12-10T09:00:00Z', alumni: people[2] },
]

const contactOf = (p: MemberResult) => `${p.id}@example.com`

export function devMembers(action: string, payload: Record<string, unknown>): { data?: unknown; error?: string } {
  switch (action) {
    case 'get-profile':
      return { data: profile }
    case 'save-profile':
      profile = { ...profile, ...payload }
      return { data: profile }
    case 'set-searchable':
      profile = { ...profile, searchable: payload.searchable === true }
      return { data: profile }
    case 'search': {
      const text = String(payload.text).toLowerCase()
      const areas = payload.areas as string[]
      const profession = getProfession(String(payload.profession))
      const named = people.filter(p => [p.full_name_en.toLowerCase(), p.full_name_he].includes(text))
      if (named.length) return { data: { members: named.map(p => ({ ...p, contact: contactOf(p) })), total: named.length } }
      const members = text || profession || areas.length
        ? people.filter(p =>
            p.headline.toLowerCase().includes(text) &&
            (!profession || profession.tags.some(tag => p.tags.includes(tag))) &&
            (!areas.length || areas.some(tag => p.tags.includes(tag))))
        : []
      return { data: { members, total: members.length } }
    }
    case 'lookup-contact': {
      const member = people.find(p => p.id === payload.member_id)
      return { data: { contact: member ? contactOf(member) : null } }
    }
    case 'list-posts':
      return { data: { posts } }
    case 'add-post': {
      if (posts.filter(p => p.alumni_id === devUser.id).length >= LIMITS.activePosts) return { error: 'too_many_posts' }
      const post: MemberPost = {
        id: crypto.randomUUID(),
        alumni_id: devUser.id,
        topic: payload.topic as MemberPost['topic'],
        body: String(payload.body),
        contact: String(payload.contact),
        link: String(payload.link) || null,
        created_at: new Date().toISOString(),
        alumni: devUser,
      }
      posts = [post, ...posts]
      return { data: { id: post.id } }
    }
    case 'delete-post':
      posts = posts.filter(p => p.id !== payload.id)
      return { data: {} }
  }
  return { error: 'failed' }
}
