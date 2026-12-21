import { FormEvent, useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import { LIMITS, TAGS, TagGroup } from '../../data/tags'
import { getProfile, MemberProfile, saveProfile } from '../../lib/members'
import { TagChip } from './TagChip'

const GROUPS: TagGroup[] = ['role', 'field', 'open']

export function ProfileCard() {
  const { language, t } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [draft, setDraft] = useState<MemberProfile | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getProfile().then(({ data }) => (data ? setProfile(data) : setFailed(true)))
  }, [])

  const open = () => {
    setDraft(profile)
    setFailed(false)
    dialog.current?.showModal()
  }

  const toggleTag = (id: string) => {
    if (!draft) return
    const tags = draft.tags.includes(id) ? draft.tags.filter(x => x !== id) : [...draft.tags, id]
    if (tags.length <= LIMITS.tags) setDraft({ ...draft, tags })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft) return
    setBusy(true)
    const { data } = await saveProfile(draft)
    setBusy(false)
    setFailed(!data)
    if (data) {
      setProfile(data)
      dialog.current?.close()
    }
  }

  const isEmpty = profile && !profile.headline && !profile.tags.length

  const label = 'block text-sm font-medium text-slate-900 mb-1'
  const input = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none'

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-slate-900">{t('members.profile.title')}</h3>
        {profile && !isEmpty && (
          <button type="button" onClick={open} className="text-sm font-medium text-blue-700 hover:underline">
            {t('members.profile.edit')}
          </button>
        )}
      </div>
      {profile?.headline && <p dir="auto" className="text-sm text-slate-600 mt-3 break-words">{profile.headline}</p>}
      {profile && profile.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {profile.tags.map(id => <TagChip key={id} id={id} />)}
        </div>
      )}
      {isEmpty && (
        <button
          type="button"
          onClick={open}
          className="mt-4 w-full bg-amber-500 text-slate-900 py-2 rounded-lg text-sm font-semibold hover:bg-amber-400 transition-colors"
        >
          {t('members.profile.start')}
        </button>
      )}
      {failed && !profile && <p role="alert" className="mt-3 text-sm text-red-700">{t('common.error')}</p>}

      <dialog
        ref={dialog}
        aria-label={t('members.profile.title')}
        className="w-full max-w-2xl rounded-xl p-0 shadow-xl backdrop:bg-slate-900/60"
      >
        {draft && (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <h3 className="text-xl font-serif text-slate-900">{t('members.profile.title')}</h3>
            <label className="block">
              <span className={label}>{t('members.profile.headline')}</span>
              <input
                dir="auto"
                maxLength={LIMITS.headline}
                value={draft.headline}
                onChange={e => setDraft({ ...draft, headline: e.target.value })}
                className={input}
              />
            </label>
            {GROUPS.map(group => (
              <fieldset key={group}>
                <legend className={label}>{t(`members.tags.${group}`)}</legend>
                <div className="flex flex-wrap gap-2">
                  {TAGS.filter(tag => tag.group === group).map(tag => {
                    const selected = draft.tags.includes(tag.id)
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        aria-pressed={selected}
                        disabled={!selected && draft.tags.length >= LIMITS.tags}
                        onClick={() => toggleTag(tag.id)}
                        className={`px-3 py-1 rounded-full border text-sm transition-colors disabled:opacity-40 ${
                          selected
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-slate-500'
                        }`}
                      >
                        {tag[language]}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ))}
            <label className="block">
              <span className={label}>{t('members.profile.contact')}</span>
              <input
                dir="auto"
                maxLength={LIMITS.contact}
                value={draft.contact}
                onChange={e => setDraft({ ...draft, contact: e.target.value })}
                className={input}
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <input
                type="checkbox"
                checked={draft.searchable}
                onChange={e => setDraft({ ...draft, searchable: e.target.checked })}
                className="w-4 h-4 accent-slate-900"
              />
              {t('members.profile.searchable')}
            </label>
            {failed && <p role="alert" className="text-sm text-red-700">{t('common.error')}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                className="px-5 py-2 rounded-lg text-sm font-medium bg-stone-100 text-slate-700 hover:bg-stone-200 transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-lg text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                {t('members.profile.save')}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  )
}
