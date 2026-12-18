// Client-side upload check. The server checks again (MIME + size); this only
// gives a quick, clear message before sending.
export const MAX_UPLOAD_BYTES = 300 * 1024 // 300 KB, same as Laravel `max:300`
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'application/pdf']
export const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'pdf']
export const ACCEPT_ATTR = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf'
export const IMAGE_MIME = ['image/jpeg', 'image/png']

function extension(name = '') {
  const i = name.lastIndexOf('.')
  return i === -1 ? '' : name.slice(i + 1).toLowerCase()
}

/**
 * Returns null when the file is fine, otherwise an error code:
 * 'required' | 'type' | 'size' | 'empty'
 */
export function validateUpload(file, { maxBytes = MAX_UPLOAD_BYTES, mimes = ALLOWED_MIME, exts = ALLOWED_EXT } = {}) {
  if (!file) return 'required'
  const ext = extension(file.name)
  // Known MIME must be allowed, and a present extension must match too
  // (so "scan.exe" sent as image/png is refused). Without a MIME, use the extension.
  const typeOk = file.type ? mimes.includes(file.type) && (ext === '' || exts.includes(ext)) : exts.includes(ext)
  if (!typeOk) return 'type'
  if (file.size === 0) return 'empty'
  if (file.size > maxBytes) return 'size'
  return null
}

export function isImageFile(file) {
  return !!file && IMAGE_MIME.includes(file.type)
}
