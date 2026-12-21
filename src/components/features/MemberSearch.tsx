import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { TAGS, TagGroup } from '../../data/tags'
import { MemberResult, searchMembers } from '../../lib/members'
import { ContactButton } from './MemberContact'
import { TagChip } from './TagChip'

const GROUPS: TagGroup[] = ['role', 'field', 'open']

export function MemberSearch() {
  const { user } = useAuth()
  const { language, t } = useLanguage()
  const [text, setText] = useState('')
  const [filters, setFilters] = useState<Record<TagGroup, string>>({ role: '', field: '', open: '' })
  const [results, setResults] = useState<{ members: MemberResult[]; total: number } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const tags = Object.values(filters).filter(Boolean)
    const query = text.trim()
    if (query.length < 2 && !tags.length) {
      setResults(null)
      setFailed(false)
      return
    }
    // Wait for a pause in typing, and ignore answers to an older query.
    let stale = false
    const timer = setTimeout(async () => {
      const { data } = await searchMembers(query, tags)
      if (stale) return
      setResults(data ?? null)
      setFailed(!data)
    }, 300)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [text, filters])

  return (
    <section>
      <h2 className="text-2xl font-serif text-slate-900 mb-4">{t('members.search.title')}</h2>
      <div className="bg-white rounded-xl p-5 shadow-sm">
        <div className="grid sm:grid-cols-3 gap-2">
          <input
            type="search"
            dir="auto"
            maxLength={100}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={t('members.search.placeholder')}
            aria-label={t('members.search.placeholder')}
            className="sm:col-span-3 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
          {GROUPS.map(group => (
            <select
              key={group}
              value={filters[group]}
              onChange={e => setFilters({ ...filters, [group]: e.target.value })}
              aria-label={t(`members.tags.${group}`)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-amber-500 outline-none"
            >
              <option value="">{t(`members.tags.${group}`)}</option>
              {TAGS.filter(tag => tag.group === group).map(tag => (
                <option key={tag.id} value={tag.id}>{tag[language]}</option>
              ))}
            </select>
          ))}
        </div>

        <div role="status">
          {failed && <p className="mt-4 text-sm text-red-700">{t('common.error')}</p>}
          {results?.members.length === 0 && <p className="mt-4 text-sm text-slate-600">{t('members.search.none')}</p>}
          {results && results.total > results.members.length && (
            <p className="mt-4 text-xs text-slate-500"><bdi>{results.members.length} / {results.total}</bdi></p>
          )}
        </div>
        {results && results.members.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 max-h-[32rem] overflow-y-auto">
            {results.members.map(m => (
              <li key={m.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-semibold text-slate-900">{language === 'he' ? m.full_name_he : m.full_name_en}</span>
                  <span className="text-xs text-slate-500">{m.cohort_start}</span>
                  {m.id !== user?.id && <span className="ms-auto"><ContactButton memberId={m.id} /></span>}
                </div>
                {m.headline && <p dir="auto" className="text-sm text-slate-600 mt-1 break-words">{m.headline}</p>}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {m.tags.map(id => <TagChip key={id} id={id} />)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
