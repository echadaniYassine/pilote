import { expect } from '@playwright/test'

export const PASSWORD = 'password'

export const ACCOUNTS = {
  admin: 'admin@demo.pilote',
  secretary: 'secretary@demo.pilote',
  instructor: 'instructor@demo.pilote',
  student: 'student@demo.pilote',
  youssef: 'youssef@demo.pilote',
  anas: 'anas@demo.pilote',
  hamza: 'hamza@demo.pilote',
}

/** Fail the test on uncaught errors in the page. */
export function watchPageErrors(page) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}

/** Sign in through the login form. The UI starts in English. */
export async function login(page, who, password = PASSWORD) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(ACCOUNTS[who] ?? who)
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login$/)
}

export async function logout(page) {
  await page.evaluate(async () => {
    const xsrf = decodeURIComponent((document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN=')) ?? '').slice(11))
    await fetch('/api/logout', { method: 'POST', credentials: 'include', headers: { Accept: 'application/json', 'X-XSRF-TOKEN': xsrf } })
  })
  await page.context().clearCookies()
}

/** JSON call to the API from inside the page (same cookies and CSRF token as the app). */
export async function apiCall(page, method, path, body) {
  return page.evaluate(
    async ({ method, path, body }) => {
      await fetch('/sanctum/csrf-cookie', { credentials: 'include' })
      const xsrf = decodeURIComponent((document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN=')) ?? '').slice(11))
      const res = await fetch(`/api${path}`, {
        method,
        credentials: 'include',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-XSRF-TOKEN': xsrf },
        body: body ? JSON.stringify(body) : undefined,
      })
      return { status: res.status, json: await res.json().catch(() => null) }
    },
    { method, path, body },
  )
}
