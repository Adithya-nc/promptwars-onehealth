import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Landing from '../pages/Landing'

vi.mock('../components/symptom/BodyMap', () => ({
  default: ({ symptoms }) => <div data-testid="map-input">{symptoms.join(', ')}</div>,
}))

const dialog = HTMLDialogElement.prototype
const { showModal, close } = dialog

beforeAll(() => {
  // jsdom does not implement the native modal dialog methods in all versions.
  dialog.showModal = function () { this.open = true }
  dialog.close = function () { this.open = false }
})
afterAll(() => {
  dialog.showModal = showModal
  dialog.close = close
})

function mountLanding() {
  render(<MemoryRouter><Landing /></MemoryRouter>)
}

describe('Landing page', () => {
  it.each([['Sign in', 'login'], ['Get started', 'register']])('routes %s to the selected portal', (action, path) => {
    mountLanding()
    const header = within(screen.getByRole('banner'))
    fireEvent.click(header.getAllByRole('button', { name: action }).at(-1))
    const choices = within(screen.getByRole('dialog'))
    expect(choices.getByRole('link', { name: /Patient Manage/ })).toHaveAttribute('href', '/' + path)
    expect(choices.getByRole('link', { name: /Doctor Review/ })).toHaveAttribute('href', '/doctor/' + path)
    fireEvent.click(choices.getByRole('button', { name: /Close dialog/ }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('previews example data and lets visitors navigate between features', () => {
    mountLanding()
    fireEvent.click(screen.getByRole('button', { name: 'Preview Medications' }))
    const tour = within(screen.getByRole('dialog'))
    expect(tour.getByText(/sample data/i)).toBeInTheDocument()
    fireEvent.click(tour.getByRole('button', { name: 'Next' }))
    expect(tour.getByRole('heading', { name: 'Emergency card' })).toBeInTheDocument()
    expect(tour.getByText(/Sign in to open/)).toBeInTheDocument()
    fireEvent.click(tour.getByRole('button', { name: 'Previous' }))
    expect(tour.getByRole('heading', { name: 'Medications' })).toBeInTheDocument()
  })

  it.each([
    ['Headache', 'Headache'],
    ['Shoulder pain', 'Right shoulder pain'],
    ['Cough', 'Cough'],
  ])('opens the matching %s example and keeps the regular tour independent', async (area, symptom) => {
    mountLanding()
    expect(screen.queryByRole('button', { name: /Explore .* on the 3D map/i })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '3D body map' }))
    fireEvent.click(screen.getByRole('button', { name: area }))
    expect(await screen.findByTestId('map-input')).toHaveTextContent(symptom)
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }))
    fireEvent.click(screen.getByRole('button', { name: 'Take a tour' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByTestId('map-input')).toHaveTextContent('Left knee pain, Right shoulder pain')
  })

  it('switches map examples and preserves the selection when jumping between tour steps', async () => {
    mountLanding()
    fireEvent.click(screen.getByRole('button', { name: '3D body map' }))
    const tour = within(screen.getByRole('dialog'))
    for (const [label, input] of [['Back pain', 'Back pain'], ['Knee pain', 'Left knee pain'], ['Cough', 'Cough']]) {
      const option = tour.getByRole('button', { name: label })
      fireEvent.click(option)
      expect(option).toHaveAttribute('aria-pressed', 'true')
      expect(await tour.findByTestId('map-input')).toHaveTextContent(input)
    }
    fireEvent.click(tour.getByRole('button', { name: 'Show Health passport' }))
    expect(tour.getByText('Annual checkup')).toBeInTheDocument()
    fireEvent.click(tour.getByRole('button', { name: 'Show Symptom checker' }))
    expect(await tour.findByTestId('map-input')).toHaveTextContent('Cough')
  })

  it('closes mobile navigation on Escape and restores focus', () => {
    mountLanding()
    const toggle = screen.getByRole('button', { name: 'Open menu' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(toggle, { key: 'Escape' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })
})
