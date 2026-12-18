import { describe, expect, it } from 'vitest'

// Guard the owner's rules: tokens only (no raw colours in components) and
// logical, direction-safe classes (one layout for LTR and RTL).
const files = import.meta.glob('../{components,layouts,pages,auth}/**/*.{js,jsx}', { query: '?raw', import: 'default', eager: true })

const PHYSICAL = /(?<![\w-])(?:ml|mr|pl|pr|left|right|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|border-l|border-r|text-left|text-right|float-left|float-right|scroll-ml|scroll-mr)(?:-[\w./[\]]+)?(?![\w-])/
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|(?:bg|text|border|ring|fill|stroke|outline|from|to|via)-(?:\[#|(?:red|blue|green|gray|slate|zinc|neutral|stone|orange|amber|yellow|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose|black|white)\b)/

function classStrings(src) {
  return [...src.matchAll(/className=(?:"([^"]*)"|{`([^`]*)`}|{cx\(([\s\S]*?)\)})/g)].map((m) => m[1] ?? m[2] ?? m[3]).join(' ')
    + ' ' + [...src.matchAll(/'([^'\n]*)'/g)].map((m) => m[1]).filter((s) => /\b(?:bg|text|border|px|py|m[sel]?|p[se]?)-/.test(s)).join(' ')
}

describe('style rules', () => {
  it('uses no hard-coded colours in components', () => {
    const offenders = Object.entries(files).filter(([, src]) => RAW_COLOUR.test(src)).map(([f]) => f)
    expect(offenders).toEqual([])
  })

  it('uses logical (direction-safe) spacing and alignment classes', () => {
    const offenders = []
    Object.entries(files).forEach(([file, src]) => {
      const classes = classStrings(src).split(/\s+/).filter(Boolean)
      classes.forEach((c) => {
        const bare = c.replace(/^(?:[\w-]+:)+/, '')
        if (PHYSICAL.test(bare)) offenders.push(`${file}: ${c}`)
      })
    })
    expect(offenders).toEqual([])
  })
})
