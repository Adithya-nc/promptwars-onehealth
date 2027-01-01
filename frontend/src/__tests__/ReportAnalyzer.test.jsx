import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { aiService } from '../services/aiService'
import ReportAnalyzer from '../components/reports/ReportAnalyzer'

describe('ReportAnalyzer Component', () => {
  it('renders report analyzer title and description', () => {
    render(
      <BrowserRouter>
        <ReportAnalyzer />
      </BrowserRouter>
    )
    expect(screen.getByText(/AI Report Analyzer/i)).toBeInTheDocument()
    expect(screen.getByText(/Upload diagnostic medical records/i)).toBeInTheDocument()
  })

  it('renders report type selection buttons', () => {
    render(
      <BrowserRouter>
        <ReportAnalyzer />
      </BrowserRouter>
    )
    expect(screen.getByRole('button', { name: /Blood Test/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Radiology/i })).toBeInTheDocument()
  })

  it('renders document upload dropzone area', () => {
    render(
      <BrowserRouter>
        <ReportAnalyzer />
      </BrowserRouter>
    )
    expect(screen.getByText(/Drag & Drop Medical Report/i)).toBeInTheDocument()
    expect(screen.getByText(/Supports PDF, JPG, PNG/i)).toBeInTheDocument()
  })

  it('retains input on service failure and only displays returned results on retry', async () => {
    const analyze = vi.spyOn(aiService, 'analyzeReport')
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce({ analysis: {
        overall_summary: 'Example returned by service', extracted_values: [],
        abnormal_findings: [], suggested_actions: [], report_type: 'Lab report',
      } })
    try {
      render(<BrowserRouter><ReportAnalyzer /></BrowserRouter>)
      const label = 'Report text or lab values'
      const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Analyze Report with AI' }))
      fireEvent.change(screen.getByLabelText(label), { target: { value: 'Test input' } })
      submit()
      expect(await screen.findByRole('alert')).toHaveTextContent('try again')
      expect(screen.getByLabelText(label)).toHaveValue('Test input')
      expect(screen.queryByText('Save to Passport')).not.toBeInTheDocument()
      submit()
      expect((await screen.findAllByText('Example returned by service')).length).toBeGreaterThan(0)
    } finally {
      analyze.mockRestore()
    }
  })
})
