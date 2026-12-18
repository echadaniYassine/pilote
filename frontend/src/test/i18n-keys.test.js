import { describe, expect, it } from 'vitest'
import en from '../i18n/en.json'
import fr from '../i18n/fr.json'
import ar from '../i18n/ar.json'

function flatten(obj, prefix = '') {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') Object.assign(acc, flatten(value, path))
    else acc[path] = value
    return acc
  }, {})
}

const vars = (text) => [...String(text).matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort()

describe('translations', () => {
  const flat = { en: flatten(en), fr: flatten(fr), ar: flatten(ar) }
  const keys = Object.keys(flat.en).sort()

  it.each(['fr', 'ar'])('%s has exactly the same keys as en', (lang) => {
    expect(Object.keys(flat[lang]).sort()).toEqual(keys)
  })

  it.each(['en', 'fr', 'ar'])('%s has no empty strings', (lang) => {
    const empty = Object.entries(flat[lang]).filter(([, v]) => typeof v !== 'string' || !v.trim())
    expect(empty).toEqual([])
  })

  it.each(['fr', 'ar'])('%s uses the same {{placeholders}} as en', (lang) => {
    const mismatched = keys.filter((k) => vars(flat.en[k]).join() !== vars(flat[lang][k]).join())
    expect(mismatched).toEqual([])
  })

  it('Arabic uses Western digits only', () => {
    const eastern = Object.entries(flat.ar).filter(([, v]) => /[٠-٩]/.test(v))
    expect(eastern).toEqual([])
  })

  it('every t() key used in the code exists in en', async () => {
    const files = import.meta.glob('../**/*.{js,jsx}', { query: '?raw', import: 'default', eager: true })
    const missing = new Set()
    Object.entries(files).forEach(([file, src]) => {
      if (file.includes('/test/')) return
      for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
        if (!(m[1] in flat.en)) missing.add(`${m[1]} (${file})`)
      }
    })
    expect([...missing]).toEqual([])
  })
})
