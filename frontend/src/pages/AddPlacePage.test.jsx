import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AddPlacePage from './AddPlacePage.jsx'
import PlaceGridCard from '../components/PlaceGridCard.jsx'
import { checkBackend } from '../services/dataSource.js'

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/addPlace']}>
      <Routes>
        <Route path="/admin/addPlace" element={<AddPlacePage />} />
        <Route path="/place/:id" element={<h1>Detail podniku</h1>} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(async () => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') })) // demo režim
  await checkBackend()
})
afterEach(() => vi.unstubAllGlobals())

describe('stránka Přidat podnik', () => {
  it('prázdný formulář ukáže chyby v seznamu s třídou alert-error', async () => {
    renderPage()
    await screen.findByRole('option', { name: 'Kavárna' })

    await userEvent.click(screen.getByRole('button', { name: 'Přidat podnik' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveClass('alert', 'alert-error')
    expect(alert).toHaveTextContent('Zadejte název podniku.')
    expect(alert).toHaveTextContent('PSČ musí mít 5 číslic.')
    // hláška je uvnitř formuláře, ne vedle něj
    expect(alert.closest('form')).not.toBeNull()
  })

  it('výběr města vyplní PSČ a zadání PSČ vybere město', async () => {
    renderPage()
    await screen.findByRole('option', { name: 'Kavárna' })

    // město -> PSČ
    await userEvent.selectOptions(screen.getByLabelText('* Město'), 'Brno')
    expect(screen.getByLabelText('* PSČ')).toHaveValue('60200')

    // PSČ -> město
    await userEvent.clear(screen.getByLabelText('* PSČ'))
    await userEvent.type(screen.getByLabelText('* PSČ'), '53002')
    expect(screen.getByLabelText('* Město')).toHaveDisplayValue('Pardubice')
  })

  it('už zadané PSČ, které k vybranému městu patří, se nepřepíše', async () => {
    renderPage()
    await screen.findByRole('option', { name: 'Kavárna' })

    await userEvent.type(screen.getByLabelText('* PSČ'), '63900')
    expect(screen.getByLabelText('* Město')).toHaveDisplayValue('Brno')

    await userEvent.selectOptions(screen.getByLabelText('* Město'), 'Brno')
    expect(screen.getByLabelText('* PSČ')).toHaveValue('63900')
  })

  it('po přidání podniku přesměruje na stránku nového podniku', async () => {
    renderPage()
    await screen.findByRole('option', { name: 'Kavárna' })

    await userEvent.type(screen.getByLabelText('* Název podniku'), 'Nová kavárna')
    await userEvent.selectOptions(screen.getByLabelText('* Typ podniku'), '1')
    await userEvent.type(screen.getByLabelText('* Ulice'), 'Dlouhá')
    await userEvent.type(screen.getByLabelText('* Číslo popisné'), '5')
    await userEvent.selectOptions(screen.getByLabelText('* Město'), '2')
    await userEvent.type(screen.getByLabelText('* PSČ'), '60200')
    await userEvent.click(screen.getByRole('button', { name: 'Přidat podnik' }))

    expect(await screen.findByRole('heading', { name: 'Detail podniku' })).toBeInTheDocument()
    const saved = JSON.parse(localStorage.getItem('customPlaces'))
    expect(saved[0].nazev).toBe('Nová kavárna')
  })
})

describe('náhled podniku v seznamu', () => {
  const wrap = (podnik) =>
    render(
      <MemoryRouter>
        <PlaceGridCard podnik={podnik} />
      </MemoryRouter>
    )

  it('zobrazí profilovou fotku podniku', () => {
    wrap({ idPodniku: 47, nazev: 'S fotkou', popis: '', profilovaFotka: true, idTitulniFotky: null })
    // karta si žádá zmenšenou fotku (480 px), ne několikamegabajtový originál
    expect(screen.getByRole('img', { name: 'Náhled' })).toHaveAttribute('src', '/image/podnik/47?w=480')
  })

  it('bez profilové fotky zobrazí fotku z recenze', () => {
    wrap({ idPodniku: 5, nazev: 'Z recenze', popis: '', profilovaFotka: false, idTitulniFotky: 31 })
    expect(screen.getByRole('img', { name: 'Náhled' })).toHaveAttribute('src', '/image/fotka/31?w=480')
  })

  it('bez jakékoli fotky zobrazí ikonu', () => {
    wrap({ idPodniku: 6, nazev: 'Bez fotky', popis: '', profilovaFotka: false, idTitulniFotky: null })
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('image')).toBeInTheDocument()
  })
})
