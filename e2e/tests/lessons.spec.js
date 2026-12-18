import { test, expect } from '@playwright/test'
import { apiCall, login, logout } from './helpers.js'

test('student requests a slot, the secretary approves it and a double booking is blocked', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, 'student')
  await page.goto('/lessons')

  // Two weeks ahead so the slot is free whatever day the seed ran on.
  await page.getByRole('button', { name: 'Next week' }).click()
  await page.getByRole('button', { name: 'Next week' }).click()
  await page.getByRole('group', { name: 'Day' }).getByRole('button').nth(1).click()
  const slot = page.getByRole('button', { name: /^10:00/ })
  await expect(slot).toBeEnabled()
  await slot.click()
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByText('Request sent.', { exact: false })).toBeVisible()

  const mine = await apiCall(page, 'GET', '/lessons?status=requested')
  const startsAt = mine.json.data.find((l) => l.starts_at.includes('T10:00')).starts_at

  // A second student asks for the same hour.
  await logout(page)
  await login(page, 'hamza')
  const second = await apiCall(page, 'POST', '/lessons/requests', { starts_at: startsAt })
  expect(second.status).toBe(201)

  await logout(page)
  await page.setViewportSize({ width: 1280, height: 800 })
  await login(page, 'secretary')
  await page.goto('/planner')

  const card = (name) => page.locator('article').filter({ has: page.getByRole('button', { name }) }).filter({ hasText: '10:00–11:00' })

  const salma = card('Salma Bennani')
  await salma.getByRole('button', { name: 'Salma Bennani' }).click()
  await salma.getByLabel(/^Instructor/).selectOption({ label: 'Karim Bennis' })
  await salma.getByLabel(/^Vehicle/).selectOption({ index: 1 })
  const vehicle = await salma.getByLabel(/^Vehicle/).inputValue()
  await salma.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByText('Lesson approved.', { exact: false })).toBeVisible()
  await expect(salma).toHaveCount(0)

  const hamza = card('Hamza Kettani')
  await hamza.getByRole('button', { name: 'Hamza Kettani' }).click()
  await hamza.getByLabel(/^Instructor/).selectOption({ label: 'Karim Bennis' })
  await hamza.getByLabel(/^Vehicle/).selectOption(vehicle)
  await hamza.getByRole('button', { name: 'Approve' }).click()
  await expect(hamza.getByRole('alert')).toContainText('Double booking: this slot is not free')
  await expect(hamza).toBeVisible()
})
