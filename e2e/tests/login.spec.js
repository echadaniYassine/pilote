import { test, expect } from '@playwright/test'
import { login, watchPageErrors } from './helpers.js'

test.describe('sign in', () => {
  const homes = [
    { who: 'admin', url: /\/dashboard$/, heading: 'Dashboard' },
    { who: 'secretary', url: /\/payments$/, heading: 'Payment verification' },
    { who: 'instructor', url: /\/planner$/, heading: 'My schedule' },
    { who: 'student', url: /\/dashboard$/, heading: 'Hello, Salma' },
  ]

  for (const { who, url, heading } of homes) {
    test(`${who} lands on the right home`, async ({ page }) => {
      const errors = watchPageErrors(page)
      await login(page, who)
      await expect(page).toHaveURL(url)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
      expect(errors).toEqual([])
    })
  }

  test('wrong password shows an error and stays on the login page', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('student@demo.pilote')
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('not-the-password')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText(/do not match|incorrect|invalid/i)).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('a new student must change the temporary password first', async ({ page }) => {
    await login(page, 'anas')
    await expect(page).toHaveURL(/\/change-password$/)
    await expect(page.getByRole('heading', { name: 'Choose a new password' })).toBeVisible()

    // Other pages send him back here until the password is changed.
    await page.goto('/payments')
    await expect(page).toHaveURL(/\/change-password$/)

    await page.getByRole('textbox', { name: 'Current password' }).fill('password')
    await page.getByRole('textbox', { name: 'New password', exact: true }).fill('new-pass-2026')
    await page.getByRole('textbox', { name: 'Confirm new password' }).fill('new-pass-2026')
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Anas')
  })
})
