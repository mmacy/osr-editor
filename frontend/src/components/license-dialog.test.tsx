// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import { OpenGameLicenseButton } from '@/components/license-dialog'
import { api } from '@/lib/api'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return { ...actual, api: { ...actual.api, getCatalogLicense: vi.fn() } }
})

const getCatalogLicense = vi.mocked(api.getCatalogLicense)

test('the button opens the license osrlib ships, fetched once and shown whole', async () => {
  getCatalogLicense.mockResolvedValue({ text: '# Open Game License\n\n15 COPYRIGHT NOTICE\n' })
  render(<OpenGameLicenseButton />)
  fireEvent.click(screen.getByRole('button', { name: 'Open Game License' }))
  const text = await screen.findByTestId('license-text')
  expect(text).toHaveTextContent('15 COPYRIGHT NOTICE')
  expect(screen.getByRole('dialog')).toHaveTextContent('Open Game Content from osrlib')
  expect(getCatalogLicense).toHaveBeenCalledTimes(1)
})

test('a failed load says so, and reopening the dialog tries again', async () => {
  vi.resetModules()
  const { OpenGameLicenseButton: FreshButton } = await import('@/components/license-dialog')
  getCatalogLicense.mockReset()
  getCatalogLicense.mockRejectedValueOnce(new Error('offline'))
  getCatalogLicense.mockResolvedValueOnce({ text: 'END OF LICENSE' })
  render(<FreshButton />)
  fireEvent.click(screen.getByRole('button', { name: 'Open Game License' }))
  expect(await screen.findByText(/could not load the license/)).toBeInTheDocument()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  fireEvent.click(await screen.findByRole('button', { name: 'Open Game License' }))
  expect(await screen.findByTestId('license-text')).toHaveTextContent('END OF LICENSE')
})
