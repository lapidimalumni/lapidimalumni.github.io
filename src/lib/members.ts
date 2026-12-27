import { supabase } from './supabase'
import { devAuthEnabled } from './devAuth'
import type { JobTopic } from '../data/tags'

export interface MemberName {
  full_name_en: string
  full_name_he: string
  cohort_start: number
}

export interface MemberResult extends MemberName {
  id: string
  headline: string
  tags: string[]
  /** Only when found by full name, within the daily limit. */
  contact?: string
}

export interface MemberProfile {
  headline: string
  tags: string[]
  contact: string
  searchable: boolean
}

export interface MemberPost {
  id: string
  alumni_id: string
  topic: JobTopic
  body: string
  /** Missing on posts from before it was required. */
  contact: string | null
  link: string | null
  created_at: string
  alumni: MemberName
}

export type MembersError = 'invalid' | 'limit' | 'too_many_posts' | 'failed'

type Result<T> = { data: T; error?: undefined } | { data?: undefined; error: MembersError }

async function call<T>(action: string, payload: Record<string, unknown> = {}): Promise<Result<T>> {
  if (devAuthEnabled) {
    const { devMembers } = await import('./devMembers')
    return devMembers(action, payload) as Result<T>
  }
  const { data, error } = await supabase.functions.invoke('members', {
    body: { ...payload, session_token: localStorage.getItem('session_token') || '', action },
  })
  if (error) return { error: 'failed' }
  return data as Result<T>
}

export const getProfile = () => call<MemberProfile>('get-profile')
export const saveProfile = ({ headline, tags, contact }: MemberProfile) =>
  call<Omit<MemberProfile, 'searchable'>>('save-profile', { headline, tags, contact })
export const setSearchable = (searchable: boolean) =>
  call<{ searchable: boolean }>('set-searchable', { searchable })
export const searchMembers = (text: string, profession: string, areas: string[]) =>
  call<{ members: MemberResult[]; total: number }>('search', { text, profession, areas })
export const lookupContact = (memberId: string) =>
  call<{ contact: string | null }>('lookup-contact', { member_id: memberId })
export const listPosts = () => call<{ posts: MemberPost[] }>('list-posts')
export const addPost = (post: { topic: JobTopic; body: string; contact: string; link: string }) =>
  call<{ id: string }>('add-post', post)
export const deletePost = (id: string) => call<object>('delete-post', { id })

/** Site name of a post's link, or null if it isn't a web address (then it isn't shown). */
export function linkHost(link: string): string | null {
  if (!/^https?:\/\//i.test(link)) return null
  try {
    return new URL(link).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

/**
 * Link for a member-written contact, or null to show it as plain text. Only
 * these three schemes are ever produced, so "javascript:" can't get through.
 */
export function contactHref(contact: string): string | null {
  if (/^[^\s@<>"?&]+@[^\s@<>"?&]+\.[^\s@<>"?&]+$/.test(contact)) return `mailto:${contact}`
  if (/^\+?[\d\s().-]{7,20}$/.test(contact)) return `tel:${contact.replace(/[^\d+]/g, '')}`
  if (/^https?:\/\/\S+$/i.test(contact)) return contact
  return null
}
