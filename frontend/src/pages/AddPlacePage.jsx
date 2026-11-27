import { useState } from 'react'
import CharLimitError from '../components/CharLimitError.jsx'
import LimitedField from '../components/LimitedField.jsx'
import PhotoUpload from '../components/PhotoUpload.jsx'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { usePhotoSelection } from '../hooks/usePhotoSelection.js'
import { addPlace, getCities, getPlaceTypes } from '../services/dataService.js'
import insertCss from '../styles/insert.css?inline'
import { validatePlaceForm } from '../utils/formValidation.js'

const EMPTY_FORM = {
  nazev: '', idTypu: '', telefon: '', urlWebu: '', oteviraciDoba: '', popis: '',
  ulice: '', cisloPopisne: '', idMesta: '', psc: '',
}

// Formulář je zvlášť, aby se po úspěšném přidání podniku celý vyprázdnil (nová "key")
function AddPlaceForm({ onResult }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const { photos, error: photoError, selectFiles } = usePhotoSelection()

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = (e) => {
    e.preventDefault()

    const errors = validatePlaceForm(form)
    if (Object.keys(errors).length > 0) {
      onResult({ type: 'error', text: Object.values(errors).join(' ') })
      return
    }

    try {
      // jako ve Springu se použije jen první fotka (profilová fotka podniku)
      addPlace({ ...form, profilovaFotka: photos.length > 0 ? photos[0] : null })
      onResult({ type: 'success', text: 'Podnik byl úspěšně přidán do databáze!' })
    } catch {
      onResult({ type: 'error', text: 'Chyba při přidávání podniku.' })
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {photoError && <div className="alert alert-error">{photoError}</div>}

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
            {getPlaceTypes().map((t) => (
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
            id="mestoSelect" name="idMesta" required value={form.idMesta} onChange={handleChange}
          >
            <option value="">Vyberte město</option>
            {getCities().map((m) => (
              <option key={m.idMesta} value={m.idMesta}>{m.nazev}</option>
            ))}
          </select>
        </div>

        <LimitedField
          id="psc" name="psc" label="* PSČ" required max={5}
          placeholder="12345" value={form.psc} onChange={handleChange}
        />
      </div>

      <PhotoUpload
        label="Fotky podniku" previews={photos} onFilesSelected={selectFiles}
        style={{ width: '100%', marginTop: '1rem' }}
      />

      <button className="upload" type="submit">Přidat podnik</button>
    </form>
  )
}

// Přidání podniku, jen pro adminy (původně addPlace.html + addPlace.js)
export default function AddPlacePage() {
  usePageStyles(insertCss)
  const [message, setMessage] = useState(null)
  const [formKey, setFormKey] = useState(0)

  const handleResult = (result) => {
    setMessage(result)
    if (result.type === 'success') setFormKey(formKey + 1)
  }

  return (
    <>
      <h2 className="section-title">Přidat nový podnik</h2>

      <section className="insert">
        {message && (
          <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
            {message.text}
          </div>
        )}

        <AddPlaceForm key={formKey} onResult={handleResult} />
      </section>
    </>
  )
}
