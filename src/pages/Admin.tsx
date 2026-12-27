import { useState, useEffect, FormEvent } from 'react'
import { useLanguage } from '../hooks/useLanguage'
import { useAuth } from '../hooks/useAuth'
import { adminAction } from '../lib/api'
import { User } from '../types/user'
import { EventRow, isPastEvent } from '../data/events'
import { EventImageField } from '../components/features/EventImageField'
import { blobToBase64 } from '../lib/image'

const SESSION_KEY = 'session_token'

type EventForm = Omit<EventRow, 'id' | 'registration_link' | 'recap_link' | 'feedback_link'> & {
  id?: string
  registration_link: string
  recap_link: string
  feedback_link: string
  /** Picked but not yet uploaded; replaces `image` on save */
  image_file?: Blob
}

const emptyEvent: EventForm = {
  title: '',
  title_he: '',
  description: '',
  description_he: '',
  event_date: '',
  time_text: '',
  location: '',
  location_he: '',
  image: '',
  registration_link: '',
  recap_link: '',
  feedback_link: '',
  published: true,
}

interface AlumniWithMeta extends User {
  last_login_at: string | null
  email_updates: boolean
}

export function Admin() {
  const { language, t } = useLanguage()
  const { user } = useAuth()
  const [alumni, setAlumni] = useState<AlumniWithMeta[]>([])
  const [stats, setStats] = useState<{ total: number; admins: number; ever_logged_in: number } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'list' | 'add' | 'events' | 'stats'>('list')
  const [removeStatus, setRemoveStatus] = useState<string | null>(null)

  // Add alumni form state
  const [addForm, setAddForm] = useState({
    email: '',
    full_name_en: '',
    full_name_he: '',
    cohort_start: new Date().getFullYear(),
    role: 'alumni' as 'admin' | 'alumni',
    linkedin_url: '',
  })
  const [addStatus, setAddStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const [addError, setAddError] = useState('')

  // Events state
  const [events, setEvents] = useState<EventRow[]>([])
  const [eventForm, setEventForm] = useState<EventForm | null>(null)
  const [eventStatus, setEventStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [eventSaving, setEventSaving] = useState(false)

  const sessionToken = localStorage.getItem(SESSION_KEY) || ''

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    const [alumniResult, statsResult, eventsResult] = await Promise.all([
      adminAction(sessionToken, 'list-alumni'),
      adminAction(sessionToken, 'stats'),
      adminAction(sessionToken, 'list-events'),
    ])
    if (eventsResult.data) {
      setEvents((eventsResult.data as { events: EventRow[] }).events || [])
    }
    if (alumniResult.data) {
      setAlumni((alumniResult.data as { alumni: AlumniWithMeta[] }).alumni || [])
    }
    if (statsResult.data) {
      setStats(statsResult.data as { total: number; admins: number; ever_logged_in: number })
    }
    setIsLoading(false)
  }

  const handleAddAlumni = async (e: FormEvent) => {
    e.preventDefault()
    setAddStatus('saving')
    setAddError('')

    const result = await adminAction(sessionToken, 'add-alumni', {
      alumni: {
        ...addForm,
        linkedin_url: addForm.linkedin_url || null,
      },
    })

    if (result.error) {
      setAddStatus('error')
      setAddError(result.error)
      return
    }

    setAddStatus('success')
    setAddForm({
      email: '',
      full_name_en: '',
      full_name_he: '',
      cohort_start: new Date().getFullYear(),
      role: 'alumni',
      linkedin_url: '',
    })
    loadData()
  }

  const handleRemoveAlumni = async (email: string) => {
    if (!confirm(t('admin.removeConfirm'))) return

    setRemoveStatus(null)
    const result = await adminAction(sessionToken, 'remove-alumni', { email })
    if (result.error) {
      setRemoveStatus(result.error)
      return
    }
    setRemoveStatus(t('admin.removeSuccess'))
    loadData()
  }

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault()
    if (!eventForm) return
    setEventSaving(true)
    setEventStatus(null)
    const { image_file, ...event } = eventForm
    if (image_file) {
      const upload = await adminAction(sessionToken, 'upload-event-image', { image_base64: await blobToBase64(image_file) })
      if (upload.error || !upload.data) {
        setEventSaving(false)
        setEventStatus({ kind: 'error', text: `${t('admin.events.imageUploadFailed')} ${upload.error || ''}` })
        return
      }
      event.image = (upload.data as { url: string }).url
      // If saving fails below, a retry must not upload the image again.
      setEventForm(event)
    }
    const result = await adminAction(sessionToken, 'save-event', { event })
    setEventSaving(false)
    if (result.error) {
      setEventStatus({ kind: 'error', text: result.error })
      return
    }
    setEventForm(null)
    setEventStatus({ kind: 'ok', text: t('admin.events.saved') })
    loadData()
  }

  const handleDeleteEvent = async (id: string) => {
    if (!confirm(t('admin.events.deleteConfirm'))) return
    setEventStatus(null)
    const result = await adminAction(sessionToken, 'delete-event', { id })
    if (result.error) {
      setEventStatus({ kind: 'error', text: result.error })
      return
    }
    setEventStatus({ kind: 'ok', text: t('admin.events.deleted') })
    loadData()
  }

  const startEditEvent = (ev: EventRow) => {
    setEventStatus(null)
    setEventForm({ ...ev, registration_link: ev.registration_link || '', recap_link: ev.recap_link || '', feedback_link: ev.feedback_link || '' })
  }

  const eventInput = 'w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-amber-500 outline-none text-sm'
  const eventLabel = 'block text-sm font-medium text-slate-900 mb-1'

  const formatLastLogin = (dateString: string | null) => {
    if (!dateString) return t('admin.table.never')
    const date = new Date(dateString)
    return date.toLocaleDateString(language === 'he' ? 'he-IL' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-slate-900 pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 bg-amber-500 text-slate-900 px-4 py-2 rounded-full text-sm font-semibold mb-8">
            {t('admin.badge')}
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-white mb-6 max-w-3xl">
            {t('admin.title')}
          </h1>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl leading-relaxed">
            {t('admin.subtitle')}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 bg-stone-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Tabs */}
          <div className="flex gap-2 mb-8">
            {(['list', 'add', 'events', 'stats'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t(`admin.tab.${tab}`)}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="bg-white rounded-xl p-12 text-center">
              <p className="text-slate-500">{t('common.loading')}</p>
            </div>
          ) : (
            <>
              {/* Alumni List */}
              {activeTab === 'list' && (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  {removeStatus && (
                    <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-200">
                      <p className="text-sm text-emerald-700">{removeStatus}</p>
                    </div>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b">
                        <tr>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.name')}</th>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.email')}</th>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.cohort')}</th>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.certId')}</th>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.role')}</th>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.lastLogin')}</th>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.emailUpdates')}</th>
                          <th className="text-start px-4 py-3 font-medium text-slate-600">{t('admin.table.actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {alumni.map(a => (
                          <tr key={a.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium text-slate-900">{a.full_name_en}</td>
                            <td className="px-4 py-3 text-slate-500">{a.email}</td>
                            <td className="px-4 py-3 text-slate-500">{a.cohort_start}</td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-500">{a.certificate_id}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                                a.role === 'admin' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {a.role}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-500 text-xs">{formatLastLogin(a.last_login_at)}</td>
                            <td className="px-4 py-3 text-center">
                              {a.email_updates ? (
                                <span className="inline-flex w-5 h-5 bg-emerald-100 text-emerald-600 rounded-full items-center justify-center">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                </span>
                              ) : (
                                <span className="inline-flex w-5 h-5 bg-slate-100 text-slate-400 rounded-full items-center justify-center">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => handleRemoveAlumni(a.email)}
                                className="text-xs text-red-500 hover:text-red-700 font-medium"
                              >
                                {t('admin.removeAlumni')}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {alumni.length === 0 && (
                    <div className="p-8 text-center text-slate-500">{t('admin.noAlumni')}</div>
                  )}
                </div>
              )}

              {/* Add Alumni */}
              {activeTab === 'add' && (
                <div className="bg-white rounded-xl p-8 shadow-sm max-w-2xl">
                  <h2 className="text-xl font-serif text-slate-900 mb-6">{t('admin.addAlumni')}</h2>

                  {addStatus === 'success' && (
                    <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                      <p className="text-sm text-emerald-700 font-medium">{t('admin.addSuccess')}</p>
                    </div>
                  )}

                  {addStatus === 'error' && addError && (
                    <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-sm text-red-600">{addError}</p>
                    </div>
                  )}

                  <form onSubmit={handleAddAlumni} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-900 mb-1">{t('admin.form.nameEn')}</label>
                        <input
                          type="text"
                          value={addForm.full_name_en}
                          onChange={e => setAddForm({ ...addForm, full_name_en: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-900 mb-1">{t('admin.form.nameHe')}</label>
                        <input
                          type="text"
                          value={addForm.full_name_he}
                          onChange={e => setAddForm({ ...addForm, full_name_he: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                          dir="rtl"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-900 mb-1">{t('login.email')}</label>
                      <input
                        type="email"
                        value={addForm.email}
                        onChange={e => setAddForm({ ...addForm, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-900 mb-1">{t('admin.form.cohortYear')}</label>
                      <input
                        type="number"
                        value={addForm.cohort_start}
                        onChange={e => setAddForm({ ...addForm, cohort_start: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                        min={2000}
                        max={2099}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-900 mb-1">{t('admin.form.linkedin')}</label>
                      <input
                        type="url"
                        value={addForm.linkedin_url}
                        onChange={e => setAddForm({ ...addForm, linkedin_url: e.target.value })}
                        placeholder="https://linkedin.com/in/..."
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-900 mb-1">{t('admin.form.role')}</label>
                      <select
                        value={addForm.role}
                        onChange={e => setAddForm({ ...addForm, role: e.target.value as 'admin' | 'alumni' })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-amber-500 outline-none text-sm"
                      >
                        <option value="alumni">Alumni</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={addStatus === 'saving'}
                      className="bg-slate-900 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-slate-800 transition-colors text-sm disabled:opacity-60"
                    >
                      {addStatus === 'saving' ? t('common.loading') : t('admin.form.submit')}
                    </button>
                  </form>
                </div>
              )}

              {/* Events */}
              {activeTab === 'events' && (
                <div className="space-y-6">
                  {eventStatus && (
                    <div className={`rounded-lg p-4 text-sm border ${
                      eventStatus.kind === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-red-50 border-red-200 text-red-600'
                    }`}>
                      {eventStatus.text}
                    </div>
                  )}

                  {eventForm ? (
                    <form onSubmit={handleSaveEvent} className="bg-white rounded-xl p-8 shadow-sm max-w-3xl space-y-5">
                      <h2 className="text-xl font-serif text-slate-900">
                        {eventForm.id ? t('admin.events.edit') : t('admin.events.add')}
                      </h2>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <label className={eventLabel}>{t('admin.events.titleEn')}</label>
                          <input className={eventInput} required value={eventForm.title}
                            onChange={e => setEventForm({ ...eventForm, title: e.target.value })} />
                        </div>
                        <div>
                          <label className={eventLabel}>{t('admin.events.titleHe')}</label>
                          <input className={eventInput} dir="rtl" required value={eventForm.title_he}
                            onChange={e => setEventForm({ ...eventForm, title_he: e.target.value })} />
                        </div>
                        <div>
                          <label className={eventLabel}>{t('admin.events.descEn')}</label>
                          <textarea className={eventInput} rows={3} value={eventForm.description}
                            onChange={e => setEventForm({ ...eventForm, description: e.target.value })} />
                        </div>
                        <div>
                          <label className={eventLabel}>{t('admin.events.descHe')}</label>
                          <textarea className={eventInput} dir="rtl" rows={3} value={eventForm.description_he}
                            onChange={e => setEventForm({ ...eventForm, description_he: e.target.value })} />
                        </div>
                        <div>
                          <label className={eventLabel}>{t('admin.events.date')}</label>
                          <input className={eventInput} type="date" required value={eventForm.event_date}
                            onChange={e => setEventForm({ ...eventForm, event_date: e.target.value })} />
                        </div>
                        <div>
                          <label className={eventLabel}>{t('admin.events.time')}</label>
                          <input className={eventInput} value={eventForm.time_text}
                            onChange={e => setEventForm({ ...eventForm, time_text: e.target.value })} />
                        </div>
                        <div>
                          <label className={eventLabel}>{t('admin.events.locationEn')}</label>
                          <input className={eventInput} value={eventForm.location}
                            onChange={e => setEventForm({ ...eventForm, location: e.target.value })} />
                        </div>
                        <div>
                          <label className={eventLabel}>{t('admin.events.locationHe')}</label>
                          <input className={eventInput} dir="rtl" value={eventForm.location_he}
                            onChange={e => setEventForm({ ...eventForm, location_he: e.target.value })} />
                        </div>
                      </div>
                      <EventImageField
                        url={eventForm.image}
                        file={eventForm.image_file}
                        inputClassName={eventInput}
                        onChange={({ image, image_file }) => setEventForm(f => f && { ...f, image, image_file })}
                      />
                      <div>
                        <label className={eventLabel}>{t('admin.events.registration')}</label>
                        <input className={eventInput} dir="ltr" type="url" placeholder="https://" value={eventForm.registration_link}
                          onChange={e => setEventForm({ ...eventForm, registration_link: e.target.value })} />
                      </div>
                      <div>
                        <label className={eventLabel}>{t('admin.events.recap')}</label>
                        <input className={eventInput} dir="ltr" type="url" placeholder="https://" value={eventForm.recap_link}
                          onChange={e => setEventForm({ ...eventForm, recap_link: e.target.value })} />
                      </div>
                      <div>
                        <label className={eventLabel}>{t('admin.events.feedback')}</label>
                        <input className={eventInput} dir="ltr" type="url" placeholder="https://" value={eventForm.feedback_link}
                          onChange={e => setEventForm({ ...eventForm, feedback_link: e.target.value })} />
                      </div>
                      <label className="flex items-center gap-2 text-sm text-slate-900">
                        <input type="checkbox" checked={eventForm.published}
                          onChange={e => setEventForm({ ...eventForm, published: e.target.checked })} />
                        {t('admin.events.published')}
                      </label>
                      <div className="flex gap-3">
                        <button type="submit" disabled={eventSaving}
                          className="bg-slate-900 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-slate-800 transition-colors text-sm disabled:opacity-60">
                          {eventSaving ? t('common.loading') : t('admin.events.save')}
                        </button>
                        <button type="button" onClick={() => setEventForm(null)}
                          className="bg-white border border-gray-200 text-slate-700 px-6 py-2.5 rounded-lg font-medium hover:bg-slate-50 transition-colors text-sm">
                          {t('admin.events.cancel')}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <button
                        onClick={() => { setEventStatus(null); setEventForm({ ...emptyEvent }) }}
                        className="bg-slate-900 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-slate-800 transition-colors text-sm"
                      >
                        + {t('admin.events.add')}
                      </button>
                      <div className="bg-white rounded-xl shadow-sm divide-y divide-gray-100">
                        {events.map(ev => (
                          <div key={ev.id} className="p-4 flex items-center gap-4 flex-wrap">
                            <div className="flex-1 min-w-[200px]">
                              <div className="font-medium text-slate-900">
                                {language === 'he' ? ev.title_he : ev.title}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {ev.event_date}{ev.time_text && ` · ${ev.time_text}`}
                              </div>
                            </div>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                              isPastEvent({ date: ev.event_date }) ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              {isPastEvent({ date: ev.event_date }) ? t('admin.events.past') : t('admin.events.upcoming')}
                            </span>
                            {!ev.published && (
                              <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                                {t('admin.events.hidden')}
                              </span>
                            )}
                            <button onClick={() => startEditEvent(ev)} className="text-xs text-slate-700 hover:text-slate-900 font-medium">
                              {t('admin.events.edit')}
                            </button>
                            <button onClick={() => handleDeleteEvent(ev.id)} className="text-xs text-red-500 hover:text-red-700 font-medium">
                              {t('admin.events.delete')}
                            </button>
                          </div>
                        ))}
                        {events.length === 0 && (
                          <div className="p-8 text-center text-slate-500">{t('admin.events.none')}</div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Stats */}
              {activeTab === 'stats' && stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="bg-white rounded-xl p-6 shadow-sm">
                    <div className="text-3xl font-bold text-slate-900 mb-1">{stats.total}</div>
                    <div className="text-sm text-slate-500">{t('admin.stats.totalAlumni')}</div>
                  </div>
                  <div className="bg-white rounded-xl p-6 shadow-sm">
                    <div className="text-3xl font-bold text-slate-900 mb-1">{stats.admins}</div>
                    <div className="text-sm text-slate-500">{t('admin.stats.admins')}</div>
                  </div>
                  <div className="bg-white rounded-xl p-6 shadow-sm">
                    <div className="text-3xl font-bold text-slate-900 mb-1">{stats.ever_logged_in}</div>
                    <div className="text-sm text-slate-500">{t('admin.stats.everLoggedIn')}</div>
                  </div>
                  <div className="bg-white rounded-xl p-6 shadow-sm">
                    <div className="text-3xl font-bold text-slate-900 mb-1">{user?.full_name_en}</div>
                    <div className="text-sm text-slate-500">{t('admin.stats.loggedInAs')}</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
