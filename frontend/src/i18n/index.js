import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import fr from './fr.json'
import ar from './ar.json'
import { setApiLanguage } from '../lib/api.js'

export const LANGUAGES = [
  { code: 'en', short: 'EN', dir: 'ltr' },
  { code: 'fr', short: 'FR', dir: 'ltr' },
  { code: 'ar', short: 'ع', dir: 'rtl' },
]
const KEY = 'pilote.lang'

export function dirFor(lang) {
  return LANGUAGES.find((l) => l.code === lang)?.dir ?? 'ltr'
}

function initialLanguage() {
  // A shared link can force the language: /dashboard?lang=ar
  const fromUrl = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('lang') : null
  if (LANGUAGES.some((l) => l.code === fromUrl)) return fromUrl
  try {
    const saved = localStorage.getItem(KEY)
    if (LANGUAGES.some((l) => l.code === saved)) return saved
  } catch {
    // storage unavailable
  }
  const nav = (typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en').slice(0, 2)
  return LANGUAGES.some((l) => l.code === nav) ? nav : 'fr'
}

function applyLanguage(lang) {
  const html = document.documentElement
  html.setAttribute('lang', lang)
  html.setAttribute('dir', dirFor(lang))
  setApiLanguage(lang)
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    // ignore
  }
}

i18n.on('languageChanged', applyLanguage)

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr }, ar: { translation: ar } },
  lng: initialLanguage(),
  fallbackLng: 'en',
  supportedLngs: LANGUAGES.map((l) => l.code),
  interpolation: { escapeValue: false },
  returnNull: false,
})

applyLanguage(i18n.language)

export default i18n
