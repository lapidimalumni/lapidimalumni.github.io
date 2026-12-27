import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'

/**
 * Event text clamped to two lines. When it doesn't fit, the toggle's ::after covers
 * the nearest positioned ancestor, so clicking anywhere on the card expands it.
 * The card must be `relative`, and its own links `relative z-10` to stay clickable.
 */
export function EventDescription({ text }: { text: string }) {
  const { t } = useLanguage()
  const ref = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const el = ref.current
    // Only measurable while clamped; keep the last answer while expanded.
    if (!el || expanded) return
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [text, expanded])

  return (
    <div className="mb-4 text-sm">
      {/* Raised above the overlay when expanded so the text can be selected */}
      <p
        ref={ref}
        className={`text-slate-500 whitespace-pre-line break-words ${expanded ? 'relative z-10' : 'line-clamp-2'}`}
      >
        {text}
      </p>
      {overflows && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="mt-1 font-medium text-amber-600 hover:text-amber-700 after:absolute after:inset-0 after:content-['']"
        >
          {t(expanded ? 'members.events.showLess' : 'members.events.showMore')}
        </button>
      )}
    </div>
  )
}
