import { test, expect } from '@playwright/test'
import { login, watchPageErrors } from './helpers.js'

test('switching to Arabic turns the page right-to-left with translated text', async ({ page }) => {
  const errors = watchPageErrors(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, 'student')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

  await page.getByRole('button', { name: 'العربية' }).first().click()

  const html = page.locator('html')
  await expect(html).toHaveAttribute('dir', 'rtl')
  await expect(html).toHaveAttribute('lang', 'ar')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('مرحبا، Salma')
  await expect(page.getByRole('navigation').getByRole('link', { name: 'الأداءات' }).first()).toBeVisible()
  // No English left in the main navigation, and no raw translation keys.
  await expect(page.getByRole('link', { name: 'Payments', exact: true })).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(/\b(nav|home|common|payments)\.[a-z]+[A-Z]?\w*/)

  // The choice is kept after a reload.
  await page.reload()
  await expect(html).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('مرحبا، Salma')
  expect(errors).toEqual([])
})
