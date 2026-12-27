import { useEffect, useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'

const isDark = () => document.documentElement.classList.contains('dark')

/**
 * Dark mode follows the device until someone picks a side here. index.html
 * applies the same rule before the page is drawn, so it never flashes.
 *
 * menuItem: with its name written out, for the phone menu.
 */
export function ThemeToggle({ menuItem = false }: { menuItem?: boolean }) {
  const { t } = useLanguage()
  const [dark, setDark] = useState(isDark)

  const apply = (value: boolean) => {
    document.documentElement.classList.toggle('dark', value)
    setDark(value)
  }

  useEffect(() => {
    const device = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = () => {
      if (!localStorage.getItem('theme')) apply(device.matches)
    }
    device.addEventListener('change', follow)
    return () => device.removeEventListener('change', follow)
  }, [])

  const toggle = () => {
    apply(!dark)
    localStorage.setItem('theme', dark ? 'light' : 'dark')
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={t('nav.darkMode')}
      title={t('nav.darkMode')}
      className={menuItem
        ? 'flex items-center gap-2 text-sm font-medium text-white/80'
        : 'hidden md:block p-2 rounded-lg bg-fixed-white/10 hover:bg-fixed-white/20 text-white/80 hover:text-white transition-colors'}
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d={dark
            ? 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z'
            : 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z'}
        />
      </svg>
      {menuItem && t('nav.darkMode')}
    </button>
  )
}
