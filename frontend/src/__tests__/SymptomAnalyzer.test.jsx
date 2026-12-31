import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import SymptomAnalyzer from '../components/symptom/SymptomAnalyzer'
import { findRegions } from '../components/symptom/regions'
import api from '../services/api'

vi.mock('../services/api', () => ({ default: { post: vi.fn() } }))
vi.mock('../store/userStore', () => ({
  useUserStore: selector => selector({ profile: { chronic_diseases: ['Asthma'], allergies: ['Pollen'], name: 'Test' } })
}))

const assessment = {
  severity: 'medium', severity_explanation: 'The cause is uncertain.',
  urgency: 'Contact a clinician', possible_conditions: [],
  recommendations: ['Discuss your symptoms.'], warning_signs: ['Worsening pain'],
  seek_emergency: false, disclaimer: 'Test only',
}

function fill() {
  render(<SymptomAnalyzer />)
  fireEvent.change(screen.getByLabelText('Custom symptom input'), { target: { value: 'Left knee pain' } })
  fireEvent.click(screen.getByText('1–3 days'))
  fireEvent.click(screen.getByText('Moderate'))
  fireEvent.change(screen.getByLabelText(/How are your symptoms/), { target: { value: 'worsening' } })
}

describe('Symptom checker', () => {
  beforeEach(() => api.post.mockReset())

  it('introduces the checker with no symptoms preselected', () => {
    render(<SymptomAnalyzer />)
    expect(screen.getByRole('heading', { name: 'Symptom checker' })).toBeInTheDocument()
    expect(screen.getByText('What symptoms do you have?')).toBeInTheDocument()
    expect(screen.getByLabelText('Custom symptom input')).toHaveValue('')
    expect(screen.getByRole('button', { name: /Analyze with AI/i })).toBeDisabled()
  })

  it('supports selecting and removing quick symptoms', () => {
    render(<SymptomAnalyzer />)
    fireEvent.click(screen.getByText(/Fever/))
    expect(screen.getByRole('button', { name: /Analyze with AI/i })).toBeEnabled()
    fireEvent.click(screen.getByLabelText('Remove Fever'))
    expect(screen.getByRole('button', { name: /Analyze with AI/i })).toBeDisabled()
  })

  it('requires explicit severity and duration before requesting an assessment', () => {
    render(<SymptomAnalyzer />)
    fireEvent.click(screen.getByText(/Fatigue/))
    fireEvent.click(screen.getByRole('button', { name: /Analyze with AI/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Choose how long')
    expect(api.post).not.toHaveBeenCalled()
  })

  it('only maps identifiable regions and respects side and simple negations', () => {
    expect(findRegions(['Fatigue', 'Fever', 'No chest pain', 'Joint pain'])).toEqual([])
    expect(findRegions(['left knee pain and right shoulder pain', 'headache', 'Migraine'])).toEqual(['left knee', 'right shoulder', 'Head'])
    expect(findRegions(['Abdominal pain', 'Back Pain', 'Sore throat'])).toEqual(['Abdomen', 'Back', 'Neck'])
  })

  it('submits pending text without defaults and rotates the map for that report', async () => {
    api.post.mockResolvedValueOnce({ data: assessment })
    fill()
    fireEvent.click(screen.getByText('Analyze with AI'))
    await screen.findByText('Contact a clinician')
    expect(api.post).toHaveBeenCalledWith('/ai/analyze-symptoms', {
      symptoms: ['Left knee pain'], duration: '1–3 days', severity: 'moderate',
      course: 'worsening', include_context: false,
    }, expect.any(Object))
    await screen.findByText('left knee', {}, { timeout: 4000 })
    expect(screen.queryByText('Possible causes')).toBeNull()
    const slider = screen.getByRole('slider')
    expect(slider.closest('section').querySelector('canvas')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Back'))
    expect(slider.value).toBe('180')
    const knee = screen.getByText('left knee').closest('button')
    fireEvent.click(knee)
    expect(knee).toHaveAttribute('aria-pressed', 'true')
    expect(slider.value).toBe('0')
    fireEvent.click(screen.getByLabelText('Reset body view'))
    expect(knee).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByText('New Symptom Check'))
    expect(screen.queryByText('3D symptom map')).toBeNull()
    expect(screen.getByText('Analyze with AI').closest('button')).toBeDisabled()
  })

  it('sends only opted-in history and never substitutes a diagnosis for invalid data', async () => {
    api.post.mockResolvedValueOnce({ data: { severity: 'medium' } })
    fill()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByText('Analyze with AI'))
    await screen.findByRole('alert')
    expect(api.post.mock.calls[0][1].history).toEqual({ chronic_diseases: ['Asthma'], allergies: ['Pollen'] })
    expect(screen.queryByText('Save to Passport')).toBeNull()
    await screen.findByText('left knee')
    fireEvent.click(screen.getByLabelText('Remove Left knee pain'))
    expect(screen.queryByText('3D symptom map')).toBeNull()
  })

  it('keeps emergency advice visible without offering follow-ups', async () => {
    api.post.mockResolvedValueOnce({ data: { ...assessment, urgency: 'Call emergency services', severity: 'critical', seek_emergency: true } })
    fill()
    fireEvent.click(screen.getByText('Analyze with AI'))
    await screen.findByText('Call emergency services')
    expect(screen.queryByLabelText('Follow-up question')).toBeNull()
  })
})
