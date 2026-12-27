import { ChangeEvent, useEffect, useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'
import { toUploadJpeg } from '../../lib/image'

interface EventImageFieldProps {
  /** Saved image path or URL */
  url: string
  /** Picked image, not uploaded until the event is saved */
  file?: Blob
  onChange: (value: { image: string; image_file?: Blob }) => void
  inputClassName: string
}

export function EventImageField({ url, file, onChange, inputClassName }: EventImageFieldProps) {
  const { t } = useLanguage()
  const [filePreview, setFilePreview] = useState('')
  const [unreadable, setUnreadable] = useState(false)

  useEffect(() => {
    if (!file) return setFilePreview('')
    const objectUrl = URL.createObjectURL(file)
    setFilePreview(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  const handlePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    e.target.value = '' // so picking the same file again still fires
    if (!picked) return
    setUnreadable(false)
    try {
      onChange({ image: url, image_file: await toUploadJpeg(picked) })
    } catch {
      setUnreadable(true)
    }
  }

  const preview = file ? filePreview : url

  return (
    <div>
      <span className="block text-sm font-medium text-slate-900 mb-1">{t('admin.events.image')}</span>
      {preview && (
        <img src={preview} alt="" className="w-full max-w-sm h-40 object-cover rounded-lg mb-3 bg-stone-100" />
      )}
      <div className="flex items-center gap-4 mb-3">
        <label className="cursor-pointer bg-white border border-gray-200 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors text-sm focus-within:ring-2 focus-within:ring-amber-500">
          {t(preview ? 'admin.events.imageReplace' : 'admin.events.imageUpload')}
          <input type="file" accept="image/*" className="sr-only" onChange={handlePick} />
        </label>
        {preview && (
          <button
            type="button"
            onClick={() => onChange({ image: '' })}
            className="text-sm text-red-500 hover:text-red-700 font-medium"
          >
            {t('admin.events.imageRemove')}
          </button>
        )}
      </div>
      {unreadable && <p role="alert" className="text-sm text-red-600 mb-3">{t('admin.events.imageUnreadable')}</p>}
      {!file && (
        <>
          <input
            className={inputClassName}
            dir="ltr"
            aria-label={t('admin.events.imageHint')}
            value={url}
            onChange={e => onChange({ image: e.target.value })}
          />
          <p className="text-xs text-slate-500 mt-1">{t('admin.events.imageHint')}</p>
        </>
      )}
    </div>
  )
}
