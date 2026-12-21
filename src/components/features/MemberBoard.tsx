import { FormEvent, useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLanguage } from '../../hooks/useLanguage'
import { LIMITS, TAGS } from '../../data/tags'
import { addPost, deletePost, listPosts, MemberPost } from '../../lib/members'
import { ContactButton } from './MemberContact'
import { TagChip } from './TagChip'

const COLLAPSED = 4
const DAY_MS = 24 * 60 * 60 * 1000

export function MemberBoard() {
  const { user, isAdmin } = useAuth()
  const { language, t } = useLanguage()
  const [posts, setPosts] = useState<MemberPost[] | null>(null)
  const [writing, setWriting] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [topic, setTopic] = useState('')
  const [body, setBody] = useState('')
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
    setBusy(true)
    setError('')
    const result = await addPost(topic, body)
    setBusy(false)
    if (result.error) {
      setError(t(result.error === 'too_many_posts' ? 'members.board.tooMany' : 'common.error'))
      return
    }
    setTopic('')
    setBody('')
    setWriting(false)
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

  return (
    <section>
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-2xl font-serif text-slate-900">{t('members.board.title')}</h2>
        <button
          type="button"
          onClick={() => { setWriting(!writing); setError('') }}
          aria-expanded={writing}
          className={`shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
            writing ? 'bg-stone-200 text-slate-700 hover:bg-stone-300' : 'bg-amber-500 text-slate-900 hover:bg-amber-400'
          }`}
        >
          {t(writing ? 'common.cancel' : 'members.board.new')}
        </button>
      </div>

      {writing && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl p-5 shadow-sm mb-4 space-y-3">
          <select
            required
            value={topic}
            onChange={e => setTopic(e.target.value)}
            aria-label={t('members.board.subject')}
            className={field}
          >
            <option value="" disabled>{t('members.board.subject')}</option>
            {TAGS.filter(tag => tag.group === 'open').map(tag => (
              <option key={tag.id} value={tag.id}>{tag[language]}</option>
            ))}
          </select>
          <textarea
            required
            dir="auto"
            rows={3}
            maxLength={LIMITS.post}
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder={t('members.board.placeholder')}
            aria-label={t('members.board.placeholder')}
            className={field}
          />
          <div className="flex items-center justify-between">
            <bdi className="text-xs text-slate-500">{body.length} / {LIMITS.post}</bdi>
            <button
              type="submit"
              disabled={busy || !body.trim()}
              className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              {t('members.board.submit')}
            </button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="text-sm text-red-700 mb-4">{error}</p>}

      {posts?.length === 0 && (
        <div className="bg-white rounded-xl p-6 text-center text-slate-500 shadow-sm">{t('members.board.none')}</div>
      )}

      {posts && posts.length > 0 && (
        <ul className="grid md:grid-cols-2 gap-4">
          {(showAll ? posts : posts.slice(0, COLLAPSED)).map(post => {
            const mine = post.alumni_id === user?.id
            const created = Date.parse(post.created_at)
            return (
              <li key={post.id} className="bg-white rounded-xl p-5 shadow-sm flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <TagChip id={post.topic} />
                  <span className="text-xs text-slate-500">
                    {mine
                      ? `${t('members.board.until')} ${formatDate(created + LIMITS.postDays * DAY_MS)}`
                      : formatDate(created)}
                  </span>
                </div>
                {/* Plain text on purpose: no HTML and no auto-linking of what members write. */}
                <p dir="auto" className="text-sm text-slate-800 whitespace-pre-line break-words mb-4">{post.body}</p>
                <div className="mt-auto flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-sm font-semibold text-slate-900">
                    {language === 'he' ? post.alumni.full_name_he : post.alumni.full_name_en}
                  </span>
                  <span className="text-xs text-slate-500">{post.alumni.cohort_start}</span>
                  <span className="ms-auto flex items-baseline gap-3">
                    {!mine && <ContactButton memberId={post.alumni_id} />}
                    {(mine || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        onBlur={() => setConfirming(null)}
                        className="text-sm font-medium text-red-700 hover:underline"
                      >
                        {t(confirming === post.id ? 'members.board.deleteConfirm' : 'members.board.delete')}
                      </button>
                    )}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {posts && posts.length > COLLAPSED && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-4 w-full bg-stone-100 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-stone-200 transition-colors"
        >
          {t('members.board.all')} ({posts.length})
        </button>
      )}
    </section>
  )
}
