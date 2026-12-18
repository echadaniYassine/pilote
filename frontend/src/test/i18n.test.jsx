import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from '../i18n/index.js'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import { getApiLanguage } from '../lib/api.js'

describe('language switch', () => {
  it('sets lang and dir=rtl on <html> for Arabic and back to ltr', async () => {
    const user = userEvent.setup()
    render(<LanguageSwitcher />)
    expect(document.documentElement.getAttribute('dir')).toBe('ltr')

    await user.click(screen.getByRole('button', { name: 'العربية' }))
    expect(document.documentElement.getAttribute('lang')).toBe('ar')
    expect(document.documentElement.getAttribute('dir')).toBe('rtl')
    expect(localStorage.getItem('pilote.lang')).toBe('ar')
    expect(getApiLanguage()).toBe('ar')
    expect(screen.getByRole('group', { name: 'اللغة' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Français' }))
    expect(document.documentElement.getAttribute('dir')).toBe('ltr')
    expect(document.documentElement.getAttribute('lang')).toBe('fr')
    expect(screen.getByRole('button', { name: 'Français' })).toHaveAttribute('aria-pressed', 'true')
    expect(i18n.language).toBe('fr')
  })
})
