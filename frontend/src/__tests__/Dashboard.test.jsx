import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from '../components/dashboard/Dashboard'
import Emergency from '../components/emergency/Emergency'
import { useMedicationStore } from '../store/medicationStore'
import { useRecordsStore } from '../store/recordsStore'
import { useUserStore } from '../store/userStore'
import { useAuthStore } from '../store/authStore'

vi.mock('../services/api', () => ({ default: { patch: vi.fn() } }))

beforeEach(() => {
  useUserStore.setState({ profile: null, fetchProfile: vi.fn() })
  useAuthStore.setState({ user: { name: 'Anika Shah' } })
  useRecordsStore.setState({ fetchRecords: vi.fn() })
  useMedicationStore.setState({ fetchMedications: vi.fn(), medications: [], lastSynced: null })
})

describe('Patient portal', () => {
  it('links to key tools and switches readings without leaving the dashboard', () => {
    render(<MemoryRouter><Dashboard /></MemoryRouter>)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Anika')
    expect(screen.getByRole('link', { name: 'Open passport' })).toHaveAttribute('href', '/passport')
    expect(screen.getByRole('link', { name: /Check symptoms/ })).toHaveAttribute('href', '/symptoms')
    expect(screen.getByText('No active medications')).toBeVisible()
    expect(screen.getByText('Sample data')).toBeVisible()
    const pressure = screen.getByRole('button', { name: 'Blood pressure' })
    fireEvent.click(pressure)
    expect(pressure).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('118/78')).toBeVisible()
  })

  it('updates daily progress when a medication is marked or undone', () => {
    useMedicationStore.setState({ lastSynced: '2026-07-01', medications: [
      { id: 'abc', name: 'Active drug', status: 'active', taken_today: false },
      { id: 'def', name: 'Completed drug', status: 'completed', taken_today: true },
    ] })
    render(<MemoryRouter><Dashboard /></MemoryRouter>)
    expect(screen.queryByText('Completed drug')).not.toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Mark Active drug taken' })
    const progress = screen.getByRole('progressbar')
    expect(progress).toHaveAttribute('max', '1')
    fireEvent.click(button)
    expect(progress).toHaveAttribute('value', '1')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button)
    expect(progress).toHaveAttribute('value', '0')
  })

  it('keeps sample prescriptions and placeholder blood types off the emergency card', () => {
    useMedicationStore.setState({ medications: useMedicationStore.getInitialState().medications })
    render(<MemoryRouter><Emergency /></MemoryRouter>)
    expect(screen.getByText('Anika Shah')).toBeVisible()
    expect(screen.getByText('Not set')).toBeVisible()
    expect(screen.queryByText('O+')).not.toBeInTheDocument()
    expect(screen.queryByText(/Salbutamol/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Call 112' })).toHaveAttribute('href', 'tel:112')
  })
})
