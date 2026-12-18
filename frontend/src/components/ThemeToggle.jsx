import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applyTheme, getInitialTheme, saveTheme } from '../lib/theme.js'
import { IconButton } from './Button.jsx'

export default function ThemeToggle({ size }) {
  const { t } = useTranslation()
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('dark') ? 'dark' : getInitialTheme()))
  useEffect(() => {
    applyTheme(theme)
  }, [theme])
  const dark = theme === 'dark'
  return (
    <IconButton
      size={size}
      icon={dark ? 'sun' : 'moon'}
      label={dark ? t('theme.toLight') : t('theme.toDark')}
      onClick={() => {
        const next = dark ? 'light' : 'dark'
        saveTheme(next)
        setTheme(next)
      }}
    />
  )
}
