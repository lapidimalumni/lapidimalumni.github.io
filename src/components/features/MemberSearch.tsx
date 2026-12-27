import { ReactNode, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { getProfession, PROFESSIONS, TAGS } from '../../data/tags'
import { MemberResult, searchMembers } from '../../lib/members'
import { ContactButton } from './MemberContact'
import { TagChip } from './TagChip'

const AREAS = TAGS.filter(tag => tag.group === 'field')

/** action: shown next to the title. */
export function MemberSearch({ action }: { action?: ReactNode }) {
  const { user } = useAuth()
  const { language, t } = useLanguage()
  const [text, setText] = useState('')
  const [professionId, setProfessionId] = useState('')
  const [areas, setAreas] = useState<string[]>([])
  const [allAreas, setAllAreas] = useState(false)
  const [results, setResults] = useState<MemberResult[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const query = text.trim()
    if (query.length < 2 && !professionId) {
      setResults(null)
      setFailed(false)
      return
    }
    // Wait for a pause in typing, and ignore answers to an older query.
    let stale = false
    const timer = setTimeout(async () => {
      const { data } = await searchMembers(query, professionId, areas)
      if (stale) return
      setResults(data?.members ?? null)
      setFailed(!data)
    }, 300)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [text, professionId, areas])

  const profession = getProfession(professionId)
  // The usual areas for the profession first, plus any already chosen.
  const usual = profession
    ? [...profession.areas, ...areas.filter(id => !profession.areas.includes(id))]
    : []
  const shownAreas = [
    ...usual.flatMap(id => AREAS.filter(tag => tag.id === id)),
    ...(allAreas ? AREAS.filter(tag => !usual.includes(tag.id)) : []),
  ]

  const nameOf = (m: MemberResult) => (language === 'he' ? m.full_name_he : m.full_name_en)
  const sorted = [...(results ?? [])].sort((a, b) => nameOf(a).localeCompare(nameOf(b), language))

  const pickProfession = (id: string) => {
    setProfessionId(id)
    setAllAreas(false)
    if (!id) setAreas([]) // the areas are hidden, so they shouldn't keep filtering
  }

  const toggleArea = (id: string) =>
    setAreas(areas.includes(id) ? areas.filter(x => x !== id) : [...areas, id])

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-2xl font-serif text-slate-900">{t('members.search.title')}</h2>
        {action}
      </div>
      <div className="bg-white rounded-xl p-5 shadow-sm">
        <div className="grid sm:grid-cols-3 gap-2">
          <input
            type="search"
            dir={text ? 'auto' : undefined} // empty: the hint follows the page
            maxLength={100}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={t('members.search.placeholder')}
            aria-label={t('members.search.placeholder')}
            className="sm:col-span-2 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
          <select
            value={professionId}
            onChange={e => pickProfession(e.target.value)}
            aria-label={t('members.search.profession')}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          >
            <option value="">{t('members.search.profession')}</option>
            {PROFESSIONS.map(p => (
              <option key={p.id} value={p.id}>{p[language]}</option>
            ))}
          </select>
        </div>
        {profession && (
          <div role="group" aria-label={t('members.search.areas')} className="flex flex-wrap items-center gap-2 mt-3">
            {shownAreas.map(tag => {
              const selected = areas.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleArea(tag.id)}
                  className={`px-3 py-1 rounded-full border text-sm transition-colors ${
                    selected
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:border-slate-500'
                  }`}
                >
                  {tag[language]}
                </button>
              )
            })}
            {!allAreas && (
              <button
                type="button"
                onClick={() => setAllAreas(true)}
                className="px-1 text-sm font-medium text-blue-700 hover:underline"
              >
                {t('members.search.allAreas')}
              </button>
            )}
          </div>
        )}

        <div role="status">
          {failed && <p className="mt-4 text-sm text-red-700">{t('common.error')}</p>}
          {results?.length === 0 && <p className="mt-4 text-sm text-slate-600">{t('members.search.none')}</p>}
        </div>
        {sorted.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 max-h-[32rem] overflow-y-auto">
            {sorted.map(m => (
              <li key={m.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-semibold text-slate-900">{nameOf(m)}</span>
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
