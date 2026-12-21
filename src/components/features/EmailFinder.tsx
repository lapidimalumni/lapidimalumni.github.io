import { FormEvent, useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import { lookupContact, MemberContact } from '../../lib/members'
import { ContactValue } from './MemberContact'

export function EmailFinder() {
  const { language, t } = useLanguage()
  const [name, setName] = useState('')
  const [matches, setMatches] = useState<MemberContact[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    const { data, error } = await lookupContact({ name })
    setBusy(false)
    setMatches(data?.matches ?? [])
    if (error === 'limit') setMessage(t('members.contact.limit'))
    else if (error === 'failed') setMessage(t('common.error'))
    else if (!data?.matches.length) setMessage(t('members.email.none'))
  }

  return (
    <section>
      <h2 className="text-2xl font-serif text-slate-900 mb-4">{t('members.email.title')}</h2>
      <div className="bg-white rounded-xl p-5 shadow-sm">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            required
            dir="auto"
            maxLength={100}
            autoComplete="off"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder={t('members.email.placeholder')}
            aria-label={t('members.email.placeholder')}
            className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            {t('members.email.submit')}
          </button>
        </form>
        <div role="status">
          {message && <p className="mt-3 text-sm text-slate-600">{message}</p>}
          {matches.map(m => (
            <div key={m.id} className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-semibold text-slate-900">{language === 'he' ? m.full_name_he : m.full_name_en}</span>
              <span className="text-xs text-slate-500">{m.cohort_start}</span>
              <ContactValue contact={m.contact} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
