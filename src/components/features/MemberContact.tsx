import { useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import { contactHref, lookupContact } from '../../lib/members'

/** A member-written contact: a link when it is safely one, plain text otherwise. */
export function ContactValue({ contact }: { contact: string }) {
  const href = contactHref(contact)
  if (!href) return <bdi className="text-sm text-slate-900 break-words">{contact}</bdi>
  const external = href.startsWith('http')
  return (
    <a
      href={href}
      {...(external && { target: '_blank', rel: 'noopener noreferrer nofollow' })}
      className="text-sm font-medium text-blue-700 hover:underline break-all"
    >
      <bdi>{contact}</bdi>
    </a>
  )
}

/** Reveals one member's contact on request. Counts towards the daily limit. */
export function ContactButton({ memberId }: { memberId: string }) {
  const { t } = useLanguage()
  const [state, setState] = useState<{ contact?: string; message?: string; busy?: boolean }>({})

  const reveal = async () => {
    setState({ busy: true })
    const { data, error } = await lookupContact({ member_id: memberId })
    const contact = data?.matches[0]?.contact
    if (contact) setState({ contact })
    else setState({ message: t(error === 'limit' ? 'members.contact.limit' : 'common.error') })
  }

  if (state.contact) return <ContactValue contact={state.contact} />
  if (state.message) return <span role="alert" className="text-sm text-red-700">{state.message}</span>
  return (
    <button
      type="button"
      onClick={reveal}
      disabled={state.busy}
      className="text-sm font-medium text-blue-700 hover:underline disabled:opacity-50"
    >
      {t('members.contact.show')}
    </button>
  )
}
