import { test, expect } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { login, logout } from './helpers.js'

const receipt = path.join(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/receipt.png')

test('student pays online with a receipt and the secretary validates it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, 'student')
  await page.goto('/payments')

  const balance = page.getByText('Remaining balance').locator('..')
  await expect(balance).toContainText('2,000 MAD')

  // A file over 300 KB is refused before it is sent.
  const upload = page.getByLabel(/^Receipt/)
  await upload.setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(301 * 1024, 1) })
  await expect(page.getByText(/The maximum is 300/)).toBeVisible()

  // More than the remaining balance is blocked with the balance in the message.
  await upload.setInputFiles(receipt)
  await page.getByLabel(/^Amount/).fill('2500')
  await page.getByRole('button', { name: 'Send for verification' }).click()
  await expect(page.getByText('Amount too high. Remaining balance: 2,000 MAD.')).toBeVisible()

  await page.getByLabel(/^Amount/).fill('750')
  await page.getByRole('button', { name: 'Send for verification' }).click()
  await expect(page.getByText('Payment sent. The secretary will check the receipt.')).toBeVisible()
  const sent = page.getByRole('listitem').filter({ hasText: '750 MAD' })
  await expect(sent).toContainText('Pending')
  // Pending payments do not change the balance.
  await expect(balance).toContainText('2,000 MAD')

  await logout(page)
  await page.setViewportSize({ width: 1280, height: 800 })
  await login(page, 'secretary')
  await page.goto('/payments')
  const row = page.getByRole('row').filter({ hasText: 'Salma Bennani' }).filter({ hasText: '750 MAD' })
  await expect(row).toBeVisible()
  await expect(row).toContainText('AB123456')
  await row.getByRole('button', { name: 'Salma Bennani' }).click()

  const panel = page.getByRole('complementary', { name: 'Payment details' })
  await expect(panel).toContainText('750 MAD')
  await expect(panel.getByRole('img', { name: /receipt/i })).toBeVisible()
  await panel.getByRole('button', { name: 'Valid', exact: true }).click()
  await expect(page.getByText('Payment marked as valid.')).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Salma Bennani' }).filter({ hasText: '750 MAD' })).toHaveCount(0)

  await logout(page)
  await login(page, 'student')
  await page.goto('/payments')
  await expect(page.getByText('Remaining balance').locator('..')).toContainText('1,250 MAD')
  const valid = page.getByRole('listitem').filter({ hasText: '750 MAD' })
  await expect(valid).toContainText('Valid')

  // The printable receipt opens in a new tab and is served to the signed-in student.
  const printable = page.context().waitForEvent('response', (r) => r.url().includes('/printable'))
  await valid.getByRole('link', { name: 'Printable receipt' }).click()
  expect((await printable).status()).toBe(200)
})
