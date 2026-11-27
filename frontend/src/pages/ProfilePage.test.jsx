import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProfilePage from './ProfilePage.jsx'
import RequireAuth from '../components/RequireAuth.jsx'
import AuthProvider from '../context/AuthProvider.jsx'
import { checkBackend } from '../services/dataSource.js'

const USER = {
  idUzivatele: 555, email: 'dani@example.com', heslo: 'tajne123', prezdivka: 'Dani',
  krestniJmeno: 'Daniela', prijmeni: 'Kotková', popisProfilu: 'Ahoj, jsem Dani.',
  mesto: { idMesta: 1, nazev: 'Praha' }, idRole: 1, datumRegistrace: '2026-01-01',
}
const OTHER = { ...USER, idUzivatele: 556, email: 'jina@example.com', prezdivka: 'Jina' }

const getStored = () => JSON.parse(localStorage.getItem('users')).find((u) => u.idUzivatele === 555)

async function openSettings() {
  await userEvent.click(await screen.findByRole('button', { name: 'Nastavení profilu' }))
  return screen.findByRole('button', { name: 'Zobrazit veřejný profil' })
}

async function openDialog(buttonName) {
  await openSettings()
  await userEvent.click(screen.getByRole('button', { name: buttonName }))
  return screen.findByRole('dialog')
}

beforeEach(async () => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') })) // demo režim
  const safe = { ...USER }
  delete safe.heslo // přihlášený uživatel se do session ukládá bez hesla
  localStorage.setItem('users', JSON.stringify([USER, OTHER]))
  localStorage.setItem('currentUser', JSON.stringify(safe))
  await checkBackend()

  // stejně jako v aplikaci: stránka je za RequireAuth, který počká na načtení přihlášeného uživatele
  render(
    <MemoryRouter>
      <AuthProvider>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/" element={<ProfilePage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('přepínání pohledů', () => {
  it('výchozí je veřejný profil, tak jak ho vidí ostatní', async () => {
    expect(await screen.findByRole('heading', { name: 'Dani' })).toBeInTheDocument()
    expect(screen.getByText('Ahoj, jsem Dani.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nastavení profilu' })).toBeInTheDocument()
    // soukromé údaje se ve veřejném profilu nezobrazují
    expect(screen.queryByText('dani@example.com')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Přezdívka' })).toBeNull()
  })

  it('tlačítko přepne na nastavení a druhé tlačítko zpět na veřejný profil', async () => {
    await openSettings()

    for (const name of ['Přezdívka', 'Profilová fotka', 'Popis Profilu', 'Jméno a Příjmení', 'Heslo', 'Email', 'Lokace']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    expect(screen.getByText('dani@example.com')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Zobrazit veřejný profil' }))
    expect(await screen.findByRole('button', { name: 'Nastavení profilu' })).toBeInTheDocument()
    expect(screen.queryByText('dani@example.com')).toBeNull()
  })
})

describe('nastavení profilu', () => {
  it('změní přezdívku', async () => {
    const dialog = await openDialog('Přezdívka')
    const input = within(dialog).getByLabelText('Nová přezdívka')
    await userEvent.clear(input)
    await userEvent.type(input, 'NovaDani')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))

    expect(await screen.findByRole('heading', { name: 'NovaDani' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(getStored().prezdivka).toBe('NovaDani')
  })

  it('krátkou nebo obsazenou přezdívku odmítne s hláškou', async () => {
    const dialog = await openDialog('Přezdívka')
    const input = within(dialog).getByLabelText('Nová přezdívka')

    await userEvent.clear(input)
    await userEvent.type(input, 'ab')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('3 až 40 znaků')

    await userEvent.clear(input)
    await userEvent.type(input, 'Jina') // už ji má jiný uživatel
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('už je zabraná')
    expect(getStored().prezdivka).toBe('Dani')
  })

  it('změní popis profilu, který se objeví ve veřejném profilu', async () => {
    const dialog = await openDialog('Popis Profilu')
    const area = within(dialog).getByLabelText('Krátký popis o vás')
    await userEvent.clear(area)
    await userEvent.type(area, 'Nový popis')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))

    await userEvent.click(await screen.findByRole('button', { name: 'Zobrazit veřejný profil' }))
    expect(await screen.findByText('Nový popis')).toBeInTheDocument()
  })

  it('změní jméno a příjmení a nenechá je prázdné', async () => {
    const dialog = await openDialog('Jméno a Příjmení')
    const first = within(dialog).getByLabelText('Křestní jméno')

    await userEvent.clear(first)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Zadejte křestní jméno')

    await userEvent.type(first, 'Dana')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))
    expect(await screen.findByText('Dana')).toBeInTheDocument()
    expect(getStored().krestniJmeno).toBe('Dana')
  })

  it('fotku bez vybraného souboru neuloží a "Odebrat fotku" je jen když fotka existuje', async () => {
    const dialog = await openDialog('Profilová fotka')
    expect(within(dialog).queryByRole('button', { name: 'Odebrat fotku' })).toBeNull()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit fotku' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Nejdřív vyberte fotku')
  })
})

describe('nastavení účtu', () => {
  it('změní heslo jen se správným současným heslem', async () => {
    const dialog = await openDialog('Heslo')
    await userEvent.type(within(dialog).getByLabelText('Současné heslo'), 'spatne')
    await userEvent.type(within(dialog).getByLabelText('Nové heslo'), 'noveHeslo1')
    await userEvent.type(within(dialog).getByLabelText('Nové heslo znovu'), 'noveHeslo1')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Nesprávné současné heslo')

    const current = within(dialog).getByLabelText('Současné heslo')
    await userEvent.clear(current)
    await userEvent.type(current, 'tajne123')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))

    await screen.findByRole('status')
    expect(getStored().heslo).toBe('noveHeslo1')
  })

  it('nová hesla se musí shodovat', async () => {
    const dialog = await openDialog('Heslo')
    await userEvent.type(within(dialog).getByLabelText('Současné heslo'), 'tajne123')
    await userEvent.type(within(dialog).getByLabelText('Nové heslo'), 'noveHeslo1')
    await userEvent.type(within(dialog).getByLabelText('Nové heslo znovu'), 'jineHeslo')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('neshodují')
    expect(getStored().heslo).toBe('tajne123')
  })

  it('změní e-mail po zadání hesla, obsazený e-mail odmítne', async () => {
    const dialog = await openDialog('Email')
    const email = within(dialog).getByLabelText('Nový e-mail')
    await userEvent.clear(email)
    await userEvent.type(email, 'jina@example.com') // obsazený
    await userEvent.type(within(dialog).getByLabelText('Vaše heslo (pro potvrzení)'), 'tajne123')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('už je zaregistrovaný')

    await userEvent.clear(email)
    await userEvent.type(email, 'nova@example.com')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))

    expect(await screen.findByText('nova@example.com')).toBeInTheDocument()
    expect(getStored().email).toBe('nova@example.com')
  })

  it('e-mail bez správného hesla nezmění', async () => {
    const dialog = await openDialog('Email')
    const email = within(dialog).getByLabelText('Nový e-mail')
    await userEvent.clear(email)
    await userEvent.type(email, 'nova@example.com')
    await userEvent.type(within(dialog).getByLabelText('Vaše heslo (pro potvrzení)'), 'spatne')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Nesprávné heslo')
    expect(getStored().email).toBe('dani@example.com')
  })

  it('změní město (lokaci)', async () => {
    const dialog = await openDialog('Lokace')
    await screen.findByRole('option', { name: 'Brno' })
    await userEvent.selectOptions(within(dialog).getByLabelText('Vaše město'), 'Brno')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Uložit' }))

    expect(await screen.findByText('Brno')).toBeInTheDocument()
    expect(getStored().mesto.nazev).toBe('Brno')
  })

  it('okno jde zavřít tlačítkem Zrušit i klávesou Escape bez uložení', async () => {
    const dialog = await openDialog('Přezdívka')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Zrušit' }))
    expect(screen.queryByRole('dialog')).toBeNull()

    // stránka zůstala v nastavení, otevřeme další okno a zavřeme ho klávesou
    await userEvent.click(screen.getByRole('button', { name: 'Heslo' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(getStored().prezdivka).toBe('Dani')
  })
})
