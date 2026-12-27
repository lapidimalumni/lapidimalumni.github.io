import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { JOB_TOPICS, JobTopic, LIMITS } from '../../data/tags'
import { addPost, deletePost, linkHost, listPosts, MemberPost } from '../../lib/members'
import { ContactButton, ContactValue } from './MemberContact'

const DAY_MS = 24 * 60 * 60 * 1000

/** Open positions and members looking for work. myContact prefills a new post. */
export function JobBoard({ myContact }: { myContact: string }) {
  const { user, isAdmin } = useAuth()
  const { language, t } = useLanguage()
  const [posts, setPosts] = useState<MemberPost[] | null>(null)
  const [open, setOpen] = useState<JobTopic | null>(null)
  const [draft, setDraft] = useState<{ topic: JobTopic | null; body: string; contact: string; link: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data } = await listPosts()
    if (data) setPosts(data.posts)
    else setError(t('common.error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft?.topic) return
    setBusy(true)
    setError('')
    const result = await addPost({ ...draft, topic: draft.topic })
    setBusy(false)
    if (result.error) {
      setError(t(result.error === 'too_many_posts' ? 'members.jobs.tooMany' : 'common.error'))
      return
    }
    setOpen(draft.topic)
    setDraft(null)
    load()
  }

  const handleDelete = async (id: string) => {
    if (confirming !== id) {
      setConfirming(id)
      return
    }
    setConfirming(null)
    const result = await deletePost(id)
    if (result.error) setError(t('common.error'))
    load()
  }

  const formatDate = (time: number) =>
    new Date(time).toLocaleDateString(language === 'he' ? 'he-IL' : 'en-US', { month: 'short', day: 'numeric' })

  const field = 'w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-amber-500 outline-none'
  const shown = posts?.filter(post => post.topic === open) ?? []

  return (
    <section>
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-2xl font-serif text-slate-900">{t('members.jobs.title')}</h2>
        <button
          type="button"
          onClick={() => { setDraft(draft ? null : { topic: null, body: '', contact: myContact, link: '' }); setError('') }}
          aria-expanded={!!draft}
          className={`shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            draft ? 'bg-stone-200 text-slate-700 hover:bg-stone-300' : 'bg-amber-500 text-fixed-dark hover:bg-amber-400'
          }`}
        >
          {t(draft ? 'common.cancel' : 'members.jobs.new')}
        </button>
      </div>

      {draft && !draft.topic && (
        <div className="bg-white rounded-xl p-5 shadow-sm mb-4 grid grid-cols-2 gap-2">
          {JOB_TOPICS.map(topic => (
            <button
              key={topic}
              type="button"
              onClick={() => setDraft({ ...draft, topic })}
              className="px-4 py-4 rounded-lg bg-amber-500 text-sm font-semibold text-fixed-dark hover:bg-amber-400 transition-colors"
            >
              {t(`members.jobs.${topic}.new`)}
            </button>
          ))}
        </div>
      )}

      {draft?.topic && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl p-5 shadow-sm mb-4 space-y-3">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {JOB_TOPICS.map(topic => (
              <label key={topic} className="flex items-center gap-2 text-sm font-medium text-slate-900">
                <input
                  type="radio"
                  name="job-topic"
                  checked={draft.topic === topic}
                  onChange={() => setDraft({ ...draft, topic })}
                  className="w-4 h-4 accent-action"
                />
                {t(`members.jobs.${topic}.new`)}
              </label>
            ))}
          </div>
          <textarea
            autoFocus // the button that opened this is gone
            required
            dir={draft.body ? 'auto' : undefined} // empty: the hint follows the page
            rows={3}
            maxLength={LIMITS.post}
            value={draft.body}
            onChange={e => setDraft({ ...draft, body: e.target.value })}
            placeholder={t(`members.jobs.${draft.topic}.placeholder`)}
            aria-label={t('members.jobs.details')}
            className={field}
          />
          <label className="block">
            <span className="block text-sm font-medium text-slate-900 mb-1">{t('members.jobs.contact')}</span>
            <input
              required
              dir={draft.contact ? 'auto' : undefined}
              maxLength={LIMITS.contact}
              value={draft.contact}
              onChange={e => setDraft({ ...draft, contact: e.target.value })}
              className={field}
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-900 mb-1">{t(`members.jobs.${draft.topic}.link.label`)}</span>
            <input
              type="url"
              pattern="https?://.+"
              dir={draft.link ? 'ltr' : undefined}
              maxLength={LIMITS.link}
              value={draft.link}
              onChange={e => setDraft({ ...draft, link: e.target.value })}
              onBlur={() => {
                const link = draft.link.trim()
                setDraft({ ...draft, link: link && !link.includes('://') ? `https://${link}` : link })
              }}
              className={field}
            />
          </label>
          <div className="flex items-center justify-between">
            <bdi className="text-xs text-slate-500">{draft.body.length} / {LIMITS.post}</bdi>
            <button
              type="submit"
              disabled={busy || !draft.body.trim() || !draft.contact.trim()}
              className="bg-action text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-action-hover transition-colors disabled:opacity-50"
            >
              {t('members.jobs.submit')}
            </button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="text-sm text-red-700 mb-4">{error}</p>}

      <div className="bg-white rounded-xl p-5 shadow-sm">
        <div className="grid grid-cols-2 gap-2">
          {JOB_TOPICS.map(topic => (
            <button
              key={topic}
              type="button"
              aria-expanded={open === topic}
              disabled={!posts}
              onClick={() => setOpen(open === topic ? null : topic)}
              className={`flex items-center justify-between gap-2 px-4 py-3 rounded-lg border text-sm font-semibold text-start transition-colors ${
                open === topic
                  ? 'bg-action border-action text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:border-slate-500'
              }`}
            >
              {t(`members.jobs.${topic}`)}
              <span className="flex items-center gap-2">
                {posts?.filter(post => post.topic === topic).length}
                <svg
                  aria-hidden="true"
                  className={`w-4 h-4 transition-transform ${open === topic ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </span>
            </button>
          ))}
        </div>

        {posts && open && !shown.length && (
          <p className="mt-4 text-center text-sm text-slate-500">{t('members.jobs.none')}</p>
        )}
        {shown.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 max-h-[32rem] overflow-y-auto">
            {shown.map(post => {
              const mine = post.alumni_id === user?.id
              const created = Date.parse(post.created_at)
              const host = post.link && linkHost(post.link)
              return (
                <li key={post.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-slate-900">
                      {language === 'he' ? post.alumni.full_name_he : post.alumni.full_name_en}
                    </span>
                    <span className="text-xs text-slate-500">{post.alumni.cohort_start}</span>
                    <span className="ms-auto text-xs text-slate-500">
                      {mine
                        ? `${t('members.jobs.until')} ${formatDate(created + LIMITS.postDays * DAY_MS)}`
                        : formatDate(created)}
                    </span>
                  </div>
                  {/* Plain text on purpose: no HTML and no auto-linking of what members write. */}
                  <p dir="auto" className="text-sm text-slate-800 whitespace-pre-line break-words my-2">{post.body}</p>
                  <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                    {post.contact
                      ? <ContactValue contact={post.contact} />
                      : !mine && <ContactButton memberId={post.alumni_id} />}
                    {/* The site is named, so nobody opens it blind. */}
                    {post.link && host && (
                      <a
                        href={post.link}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="text-sm font-medium text-blue-700 hover:underline break-all"
                      >
                        {t(`members.jobs.${post.topic}.link`)} <bdi>({host})</bdi>
                      </a>
                    )}
                    {(mine || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        onBlur={() => setConfirming(null)}
                        className="ms-auto text-sm font-medium text-red-700 hover:underline"
                      >
                        {t(confirming === post.id ? 'members.jobs.deleteConfirm' : 'members.jobs.delete')}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
