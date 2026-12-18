import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import StaffLayout from '../layouts/StaffLayout.jsx'
import { makeUser, mockFetch, renderWithProviders } from './utils.jsx'

function nav() {
  return within(screen.getAllByRole('navigation', { name: 'Main navigation' })[0])
}

describe('permission-based navigation', () => {
  it('shows admin-only items to the admin', () => {
    mockFetch([])
    const admin = makeUser({
      role: 'admin',
      permissions: ['dashboard.view', 'students.view_all', 'payments.verify', 'schedule.view_all', 'vehicles.manage', 'users.manage', 'permissions.manage', 'settings.edit', 'audit.view'],
    })
    renderWithProviders(<StaffLayout />, { user: admin, route: '/' })
    const n = nav()
    expect(n.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(n.getByRole('link', { name: 'Permissions' })).toBeInTheDocument()
    expect(n.getByRole('link', { name: 'Audit log' })).toBeInTheDocument()
    expect(n.getByRole('link', { name: 'Planner' })).toBeInTheDocument()
  })

  it('hides items the secretary lacks permission for', () => {
    mockFetch([])
    const secretary = makeUser({ role: 'secretary', permissions: ['students.view_all', 'students.create', 'payments.verify', 'schedule.view_all', 'lessons.approve', 'tickets.answer'] })
    renderWithProviders(<StaffLayout />, { user: secretary, route: '/' })
    const n = nav()
    expect(n.getByRole('link', { name: 'Payments' })).toBeInTheDocument()
    expect(n.getByRole('link', { name: 'Support' })).toBeInTheDocument()
    expect(n.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
    expect(n.queryByRole('link', { name: 'Permissions' })).not.toBeInTheDocument()
    expect(n.queryByRole('link', { name: 'Vehicles' })).not.toBeInTheDocument()
    expect(n.queryByText('Admin')).not.toBeInTheDocument()
  })

  it('gives the instructor a read-only schedule and own students', () => {
    mockFetch([])
    const instructor = makeUser({ role: 'instructor', permissions: ['students.view_own', 'schedule.view_own'] })
    renderWithProviders(<StaffLayout />, { user: instructor, route: '/' })
    const n = nav()
    expect(n.getByRole('link', { name: 'My schedule' })).toBeInTheDocument()
    expect(n.getByRole('link', { name: 'My students' })).toBeInTheDocument()
    expect(n.queryByRole('link', { name: 'Payments' })).not.toBeInTheDocument()
  })
})
