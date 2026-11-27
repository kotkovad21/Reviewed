import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import InsertPage from './InsertPage.jsx'
import AuthProvider from '../context/AuthProvider.jsx'
import { checkBackend } from '../services/dataSource.js'

function renderPage(path = '/insert') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <InsertPage />
      </AuthProvider>
    </MemoryRouter>
  )
}

beforeEach(async () => {
  localStorage.clear()
  // backend neběží -> ukázková data
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
  localStorage.setItem('currentUser', JSON.stringify({ idUzivatele: 555, prezdivka: 'Dani', idRole: 1 }))
  await checkBackend()
})
afterEach(() => vi.unstubAllGlobals())

describe('stránka Přidat recenzi', () => {
  it('se vykreslí a nabídne podniky a typy z dat', async () => {
    renderPage()

    expect(screen.getByRole('heading', { name: 'Přidat recenzi' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('option', { name: 'Kavárna U Mostu' })).toBeInTheDocument())
    expect(screen.getByRole('option', { name: 'Restaurace' })).toBeInTheDocument()
  })

  it('předvyplní podnik, když se přijde z jeho detailu', async () => {
    renderPage('/insert?podnikId=2&typId=2')

    await waitFor(() => expect(screen.getByLabelText('* Název podniku')).toHaveValue('2'))
    expect(screen.getByLabelText('* Typ podniku')).toHaveValue('2')
  })

  it('bez textu recenze ukáže chybu a nic neodešle', async () => {
    renderPage()
    await screen.findByRole('option', { name: 'Kavárna U Mostu' })

    await userEvent.selectOptions(screen.getByLabelText('* Název podniku'), '1')
    await userEvent.click(screen.getByRole('button', { name: 'Nahrát recenzi' }))

    expect(await screen.findByText(/Napište text recenze/)).toBeInTheDocument()
  })

  it('uloží recenzi v demo režimu', async () => {
    renderPage()
    await screen.findByRole('option', { name: 'Kavárna U Mostu' })

    await userEvent.selectOptions(screen.getByLabelText('* Název podniku'), '1')
    await userEvent.type(screen.getByLabelText('* Text'), 'Skvělé místo, doporučuji')
    await userEvent.click(screen.getByRole('button', { name: 'Nahrát recenzi' }))

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('reviews') ?? '[]')
      expect(saved.some((r) => r.text === 'Skvělé místo, doporučuji' && r.idAutora === 555)).toBe(true)
    })
  })
})
