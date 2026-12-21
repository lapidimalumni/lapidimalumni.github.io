import { useLanguage } from '../../hooks/useLanguage'
import { getTag, TagGroup } from '../../data/tags'

const COLORS: Record<TagGroup, string> = {
  role: 'bg-slate-100 text-slate-700',
  field: 'bg-sky-50 text-sky-800',
  open: 'bg-amber-100 text-amber-800',
}

export function TagChip({ id }: { id: string }) {
  const { language } = useLanguage()
  const tag = getTag(id)
  if (!tag) return null
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${COLORS[tag.group]}`}>
      {tag[language]}
    </span>
  )
}
