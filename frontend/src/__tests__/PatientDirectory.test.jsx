import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { PatientDirectory } from '../pages/doctor/PatientDirectory'
import { useDoctorStore } from '../store/doctorStore'
import doctorService from '../services/doctorService'

vi.mock('../services/doctorService', () => ({
  default: { getDoctorPatients: vi.fn(), searchPatientById: vi.fn() }
}))

afterEach(() => useDoctorStore.setState(useDoctorStore.getInitialState(), true))

describe('Patient directory', () => {
  it('keeps cards hidden until searched, combines filters and sorts names', async () => {
    doctorService.getDoctorPatients.mockResolvedValue({ patients: [
      { name: 'Zoe Lee', patient_id: 'P1', blood_group: 'A+' },
      { name: 'Amy Lee', patient_id: 'P2', blood_group: 'O-' },
      { name: 'Kay Fox', patient_id: 'P3', blood_group: 'O-' }
    ] })
    render(<MemoryRouter><PatientDirectory /></MemoryRouter>)
    await screen.findByText(/View patients.*3/)
    expect(screen.queryByText('Amy Lee')).toBeNull()
    const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
    change('Filter patients', ' Lee ')
    change('Sort patients', 'asc')
    const cards = screen.getAllByRole('button', { name: /Open passport for/ })
    expect(cards.map(card => card.textContent)).toEqual(['Amy Lee', 'Zoe Lee'])
    change('Blood group', 'O-')
    expect(screen.getByText('1 of 3 patients')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Hide directory'))
    expect(screen.queryByText('Amy Lee')).toBeNull()
    expect(screen.getByLabelText('Filter patients')).toHaveValue('')
  })

  it('ignores a late response after a second lookup succeeds', async () => {
    const pending = Promise.withResolvers()
    doctorService.searchPatientById.mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({ patient: { patient_id: 'P2' } })
    const store = useDoctorStore.getState()
    const first = store.searchPatientById('P1')
    store.clearPatientSearch()
    await store.searchPatientById('P2')
    pending.resolve({ patient: { patient_id: 'P1' } })
    await first
    expect(useDoctorStore.getState().patientSearchResult.patient_id).toBe('P2')
  })
})
