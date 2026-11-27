import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CharLimitError from '../components/CharLimitError.jsx'
import FormAlert from '../components/FormAlert.jsx'
import LimitedField from '../components/LimitedField.jsx'
import PhotoUpload from '../components/PhotoUpload.jsx'
import { useLookups } from '../hooks/useLookups.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { usePhotoSelection } from '../hooks/usePhotoSelection.js'
import { addPlace } from '../services/dataService.js'
import { ApiError } from '../services/httpClient.js'
import insertCss from '../styles/insert.css?inline'
import { validatePlaceForm } from '../utils/formValidation.js'
import { cityForPsc, pscBelongsToCity, pscForCity } from '../utils/postalCodes.js'

const EMPTY_FORM = {
  nazev: '', idTypu: '', telefon: '', urlWebu: '', oteviraciDoba: '', popis: '',
  ulice: '', cisloPopisne: '', idMesta: '', psc: '',
}

// Přidání podniku, jen pro adminy (původně addPlace.html + addPlace.js).
// Po úspěšném přidání se otevře stránka nového podniku.
export default function AddPlacePage() {
  usePageStyles(insertCss)

  return (
    <>
      <h2 className="section-title">Přidat nový podnik</h2>

      <section className="insert">
        <AddPlaceForm />
      </section>
    </>
  )
}

function AddPlaceForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [messages, setMessages] = useState([])
  const [saving, setSaving] = useState(false)
  const { photos, error: photoError, selectFiles } = usePhotoSelection()
  const lookups = useLookups()

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  // Výběr města doplní PSČ (pokud zadané PSČ k městu nepatří)
  const handleCityChange = (e) => {
    const idMesta = e.target.value
    const mesto = lookups.mesta.find((m) => String(m.idMesta) === idMesta)
    const jeShoda = mesto !== undefined && pscBelongsToCity(form.psc, mesto.nazev)
    // PSČ, která už se u města používají v databázi (lookups.mesta[].psc), jinak tabulka v postalCodes.js
    const psc = mesto !== undefined && !jeShoda ? pscForCity(mesto.nazev, mesto.psc) : null

    setForm({ ...form, idMesta, psc: psc ?? form.psc })
  }

  // Zadání PSČ vybere město (stačí první tři číslice)
  const handlePscChange = (e) => {
    const psc = e.target.value
    const nazev = cityForPsc(psc)
    const mesto = nazev === null ? null : lookups.mesta.find((m) => m.nazev === nazev)

    setForm({ ...form, psc, idMesta: mesto ? String(mesto.idMesta) : form.idMesta })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const errors = validatePlaceForm(form)
    if (Object.keys(errors).length > 0) {
      setMessages(Object.values(errors))
      return
    }

    setSaving(true)
    try {
      // jako ve Springu se použije jen první fotka (profilová fotka podniku)
      const place = await addPlace({ ...form, profilovaFotka: photos.length > 0 ? photos[0] : null })
      navigate(`/place/${place.idPodniku}`)
    } catch (error) {
      const serverMessage = error instanceof ApiError && error.status < 500 ? error.message : null
      setMessages([serverMessage ?? 'Chyba při přidávání podniku.'])
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormAlert messages={[...messages, photoError]} />

      {/* PRVNÍ ČÁST: Základní informace */}
      <div className="form-grid">
        <LimitedField
          className="full-width" id="nazev" name="nazev" label="* Název podniku" required
          max={50} placeholder="Např. Kavárna Severka" value={form.nazev} onChange={handleChange}
        />

        <div>
          <label htmlFor="typPodnikuSelect">* Typ podniku</label>
          <select
            id="typPodnikuSelect" name="idTypu" required value={form.idTypu} onChange={handleChange}
          >
            <option value="">Vyberte typ</option>
            {lookups.typyPodniku.map((t) => (
              <option key={t.idTypuPodniku} value={t.idTypuPodniku}>{t.nazev}</option>
            ))}
          </select>
        </div>

        <LimitedField
          id="telefon" name="telefon" label="Telefon" max={20}
          placeholder="+420 123 456 789" value={form.telefon} onChange={handleChange}
        />
        <LimitedField
          id="urlWebu" name="urlWebu" label="URL Webu" max={255}
          placeholder="www.priklad.cz" value={form.urlWebu} onChange={handleChange}
        />
        <LimitedField
          id="oteviraciDoba" name="oteviraciDoba" label="Otevírací doba" max={100}
          placeholder="Po-Pá: 8:00 - 20:00" value={form.oteviraciDoba} onChange={handleChange}
        />
      </div>
      <div className="text-area-container">
        <label htmlFor="popis">Popis</label>
        <textarea
          id="popis" name="popis" rows={5} maxLength={2000}
          placeholder="Zadejte krátký popis podniku..." value={form.popis} onChange={handleChange}
        />
        <CharLimitError value={form.popis} max={2000} style={{ marginTop: '0.5rem' }} />
      </div>

      <div className="address-title"></div>

      {/* DRUHÁ ČÁST: Adresa */}
      <div className="form-grid" style={{ gridTemplateRows: 'auto' }}>
        <LimitedField
          id="ulice" name="ulice" label="* Ulice" required max={100}
          placeholder="Např. Nádražní" value={form.ulice} onChange={handleChange}
        />
        <LimitedField
          id="cisloPopisne" name="cisloPopisne" label="* Číslo popisné" required max={10}
          placeholder="123/4a" value={form.cisloPopisne} onChange={handleChange}
        />

        <div>
          <label htmlFor="mestoSelect">* Město</label>
          <select
            id="mestoSelect" name="idMesta" required value={form.idMesta} onChange={handleCityChange}
          >
            <option value="">Vyberte město</option>
            {lookups.mesta.map((m) => (
              <option key={m.idMesta} value={m.idMesta}>{m.nazev}</option>
            ))}
          </select>
        </div>

        <LimitedField
          id="psc" name="psc" label="* PSČ" required max={5}
          placeholder="12345" value={form.psc} onChange={handlePscChange}
        />
      </div>

      <PhotoUpload
        label="Fotky podniku" previews={photos} onFilesSelected={selectFiles}
        style={{ width: '100%', marginTop: '1rem' }}
      />

      <button className="upload" type="submit" disabled={saving}>Přidat podnik</button>
    </form>
  )
}
