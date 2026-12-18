import { describe, expect, it } from 'vitest'
import { MAX_UPLOAD_BYTES, validateUpload } from '../lib/upload.js'

function file(name, type, size) {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}

describe('validateUpload', () => {
  it('accepts JPG, PNG and PDF up to 300 KB', () => {
    expect(validateUpload(file('recu.jpg', 'image/jpeg', 214 * 1024))).toBeNull()
    expect(validateUpload(file('scan.PNG', 'image/png', 1000))).toBeNull()
    expect(validateUpload(file('medical.pdf', 'application/pdf', MAX_UPLOAD_BYTES))).toBeNull()
  })

  it('refuses files over 300 KB', () => {
    expect(validateUpload(file('big.jpg', 'image/jpeg', MAX_UPLOAD_BYTES + 1))).toBe('size')
  })

  it('refuses other types', () => {
    expect(validateUpload(file('doc.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 1000))).toBe('type')
    expect(validateUpload(file('anim.gif', 'image/gif', 1000))).toBe('type')
    expect(validateUpload(file('evil.exe', 'image/png', 1000))).toBe('type')
  })

  it('falls back to the extension when the browser gives no MIME type', () => {
    expect(validateUpload(file('recu.pdf', '', 1000))).toBeNull()
    expect(validateUpload(file('recu.txt', '', 1000))).toBe('type')
  })

  it('needs a non-empty file', () => {
    expect(validateUpload(null)).toBe('required')
    expect(validateUpload(file('empty.pdf', 'application/pdf', 0))).toBe('empty')
  })
})
