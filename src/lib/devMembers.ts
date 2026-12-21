import { LIMITS } from '../data/tags'
import { devUser } from './devAuth'
import type { MemberContact, MemberPost, MemberProfile, MemberResult } from './members'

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
  { id: 'post-1', alumni_id: 'dev-1', topic: 'hiring', body: 'Backend lead for a digital health startup in Haifa. Small team, hybrid.', created_at: '2026-12-18T09:00:00Z', alumni: people[0] },
  { id: 'post-2', alumni_id: 'dev-3', topic: 'mentor', body: 'אשמח לדבר עם מי שעובר לתפקיד ניהולי ראשון.', created_at: '2026-12-10T09:00:00Z', alumni: people[2] },
]

const contactOf = (p: MemberResult): MemberContact => ({ ...p, contact: `${p.id}@example.com` })

export function devMembers(action: string, payload: Record<string, unknown>): { data?: unknown; error?: string } {
  switch (action) {
    case 'get-profile':
      return { data: profile }
    case 'save-profile':
      profile = payload as unknown as MemberProfile
      return { data: profile }
    case 'search': {
      const text = String(payload.text).toLowerCase()
      const tags = payload.tags as string[]
      const members = text || tags.length
        ? people.filter(p => tags.every(tag => p.tags.includes(tag)) && p.headline.toLowerCase().includes(text))
        : []
      return { data: { members, total: members.length } }
    }
    case 'lookup-contact':
      return {
        data: {
          matches: people
            .filter(p => p.id === payload.member_id || [p.full_name_en, p.full_name_he].includes(String(payload.name)))
            .map(contactOf),
        },
      }
    case 'list-posts':
      return { data: { posts } }
    case 'add-post': {
      if (posts.filter(p => p.alumni_id === devUser.id).length >= LIMITS.activePosts) return { error: 'too_many_posts' }
      const post: MemberPost = {
        id: crypto.randomUUID(),
        alumni_id: devUser.id,
        topic: String(payload.topic),
        body: String(payload.body),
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
