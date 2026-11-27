import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AddPlacePage from './AddPlacePage.jsx'
import { checkBackend } from '../services/dataSource.js'

const json = (body) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })

// Backend vrací města i s PSČ, která se u nich používají v databázi
const LOOKUPS = {
  typyPodniku: [{ idTypuPodniku: 1, nazev: 'Kavárna' }],
  stitky: [],
  viditelnosti: [],
  mesta: [
    { idMesta: 18, nazev: 'Pardubice', psc: ['53003', '54101'] },
    { idMesta: 13, nazev: 'Most', psc: ['54101', '12345'] },
    { idMesta: 29, nazev: 'Ostrava', psc: [] },
  ],
}

beforeEach(async () => {
  localStorage.clear()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) =>
      String(url).includes('/api/lookups') ? json(LOOKUPS) : json({ status: 'ok' })
    )
  )
  await checkBackend()
})
afterEach(() => vi.unstubAllGlobals())

describe('PSČ města z databáze', () => {
  it('použije PSČ, které se u města už v databázi používá', async () => {
    render(<MemoryRouter><AddPlacePage /></MemoryRouter>)
    await screen.findByRole('option', { name: 'Pardubice' })

    await userEvent.selectOptions(screen.getByLabelText('* Město'), 'Pardubice')
    expect(screen.getByLabelText('* PSČ')).toHaveValue('53003') // z databáze, ne 53002 z tabulky
  })

  it('testovací PSČ v databázi (54101, 12345 u Mostu) přeskočí a použije tabulku', async () => {
    render(<MemoryRouter><AddPlacePage /></MemoryRouter>)
    await screen.findByRole('option', { name: 'Most' })

    await userEvent.selectOptions(screen.getByLabelText('* Město'), 'Most')
    expect(screen.getByLabelText('* PSČ')).toHaveValue('43401')
  })

  it('město bez adresy v databázi dostane PSČ z tabulky', async () => {
    render(<MemoryRouter><AddPlacePage /></MemoryRouter>)
    await screen.findByRole('option', { name: 'Ostrava' })

    await userEvent.selectOptions(screen.getByLabelText('* Město'), 'Ostrava')
    expect(screen.getByLabelText('* PSČ')).toHaveValue('70200')
  })
})
