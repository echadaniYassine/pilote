import { describe, expect, it } from 'vitest'
import { centsToInput, formatMoney, parseMoneyToCents } from '../lib/money.js'

const norm = (s) => s.replace(/[\u00a0\u202f]/g, ' ')

describe('parseMoneyToCents', () => {
  it.each([
    ['1500', 150000],
    ['1 500', 150000],
    ['1,500', 150000],
    ['1.500', 150000],
    ['1500.5', 150050],
    ['1500,50', 150050],
    ['1 500,05', 150005],
    ['1,234,567.89', 123456789],
    ['1.234.567,89', 123456789],
    ['0.01', 1],
    ['0', 0],
    ['0,10', 10],
    ['  2000 MAD ', 200000],
    ['١٥٠٠', 150000],
    ['1\u202f500', 150000],
    ['0.29', 29],
    ['19.99', 1999],
  ])('parses %j as %i centimes', (input, cents) => {
    expect(parseMoneyToCents(input)).toBe(cents)
  })

  it.each(['', '  ', 'abc', '-5', '12.345.6', '1,50,0', '1.5000', '1e3', '1.000,5.5', '1,000.555', null])('rejects %j', (input) => {
    expect(parseMoneyToCents(input)).toBeNull()
  })

  it('reads three digits after a single separator as thousands', () => {
    expect(parseMoneyToCents('1.234')).toBe(123400)
    expect(parseMoneyToCents('10,999')).toBe(1099900)
  })

  it('never goes through floating point (0.1 + 0.2 style errors)', () => {
    expect(parseMoneyToCents('0.29')).toBe(29)
    expect(parseMoneyToCents('1.15')).toBe(115)
    expect(parseMoneyToCents('4.35')).toBe(435)
  })
})

describe('formatMoney', () => {
  it('formats per locale with MAD', () => {
    expect(formatMoney(150000, 'en')).toBe('1,500 MAD')
    expect(norm(formatMoney(150000, 'fr'))).toBe('1 500 MAD')
    expect(formatMoney(150050, 'en')).toBe('1,500.50 MAD')
    expect(norm(formatMoney(150050, 'fr'))).toBe('1 500,50 MAD')
  })

  it('uses Western digits in Arabic', () => {
    const text = formatMoney(150000, 'ar')
    expect(text).toMatch(/1.?500 MAD/)
    expect(text).not.toMatch(/[٠-٩]/)
  })

  it('handles empty values', () => {
    expect(formatMoney(null)).toBe('—')
    expect(formatMoney(0, 'en')).toBe('0 MAD')
  })

  it('converts centimes back to an input string', () => {
    expect(centsToInput(150000)).toBe('1500')
    expect(centsToInput(150005)).toBe('1500.05')
  })
})
