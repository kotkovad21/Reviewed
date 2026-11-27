import { Fragment, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import CharLimitError from '../components/CharLimitError.jsx'
import FormAlert from '../components/FormAlert.jsx'
import PhotoUpload from '../components/PhotoUpload.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { useLookups } from '../hooks/useLookups.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { usePhotoSelection } from '../hooks/usePhotoSelection.js'
import { addReview, getPlaceOptions } from '../services/dataService.js'
import { ApiError } from '../services/httpClient.js'
import insertCss from '../styles/insert.css?inline'
import { REVIEW_TEXT_MAX, validateReviewForm } from '../utils/formValidation.js'

// Přidání recenze (původně insert.html + Insert.js + stitek.js)
export default function InsertPage() {
  usePageStyles(insertCss)
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { photos, error: photoError, selectFiles } = usePhotoSelection()

  // číselníky (typy, štítky, viditelnosti) a podniky z backendu, nebo z ukázkových dat
  const lookups = useLookups()
  const allTags = lookups.stitky
  const placeOptions = useAsync(() => getPlaceOptions(), [])
  const podniky = placeOptions.data ?? [] // než se načtou, je data null

  // předvyplnění při příchodu z detailu podniku (?podnikId=..&typId=..)
  const prefilled = params.get('podnikId') && params.get('typId')
  const [typId, setTypId] = useState(prefilled ? params.get('typId') : '')
  const [form, setForm] = useState({
    idPodniku: prefilled ? params.get('podnikId') : '',
    datumNavstevy: '',
    utrata: '',
    idViditelnosti: '',
    text: '',
    hodnoceni: 0,
  })
  const [tags, setTags] = useState([])
  const [tagInput, setTagInput] = useState('')
  const [messages, setMessages] = useState([])

  const setField = (name, value) => setForm({ ...form, [name]: value })
  const handleChange = (e) => setField(e.target.name, e.target.value)

  // Výběr typu zúží nabídku podniků, výběr podniku nastaví jeho typ
  const handleTypeChange = (e) => {
    const value = e.target.value
    const selected = podniky.find((p) => String(p.idPodniku) === form.idPodniku)
    const stillValid = selected && (value === '' || String(selected.typPodniku.idTypuPodniku) === value)
    setTypId(value)
    if (!stillValid) setField('idPodniku', '')
  }

  const handlePlaceChange = (e) => {
    const selected = podniky.find((p) => String(p.idPodniku) === e.target.value)
    setField('idPodniku', e.target.value)
    if (selected) setTypId(String(selected.typPodniku.idTypuPodniku))
  }

  // Štítek se přidá, jakmile se text shoduje s některým z nabízených
  const handleTagInput = (e) => {
    const value = e.target.value
    if (allTags.some((s) => s.nazev === value)) {
      if (!tags.includes(value)) setTags([...tags, value])
      setTagInput('')
    } else {
      setTagInput(value)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const errors = validateReviewForm(form)
    if (Object.keys(errors).length > 0) {
      setMessages(Object.values(errors))
      return
    }

    try {
      // prázdná viditelnost = veřejná; štítky se posílají jako objekty z číselníku (kvůli id)
      await addReview(
        {
          ...form,
          idViditelnosti: form.idViditelnosti || 2,
          stitky: tags.map((nazev) => allTags.find((s) => s.nazev === nazev)).filter(Boolean),
          fotky: photos,
        },
        user
      )
      navigate('/visits')
    } catch (error) {
      // chybu validace ze serveru ukážeme, jinak obecnou hlášku
      const serverMessage = error instanceof ApiError && error.status < 500 ? error.message : null
      setMessages([
        serverMessage ?? 'Jejda, něco se pokazilo a recenze se nevytvořila. Zkuste to prosím znovu.',
      ])
    }
  }

  const visiblePlaces = typId
    ? podniky.filter((p) => String(p.typPodniku.idTypuPodniku) === typId)
    : podniky

  return (
    <>
      <h2 className="section-title">Přidat recenzi</h2>

      <section className="insert">
        <form onSubmit={handleSubmit} noValidate>
          <FormAlert messages={[...messages, photoError]} />

          <div className="form-grid">
            <div>
              <label htmlFor="typPodnikuSelect">* Typ podniku</label>
              <select id="typPodnikuSelect" required value={typId} onChange={handleTypeChange}>
                <option value="">Vyberte typ</option>
                {lookups.typyPodniku.map((t) => (
                  <option key={t.idTypuPodniku} value={t.idTypuPodniku}>{t.nazev}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="podnikSelect">* Název podniku</label>
              <select
                id="podnikSelect" name="idPodniku" required
                value={form.idPodniku} onChange={handlePlaceChange}
              >
                <option value="">Vyber podnik</option>
                {visiblePlaces.map((p) => (
                  <option key={p.idPodniku} value={p.idPodniku}>{p.nazev}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="visit">Datum návštěvy</label>
              <input
                type="date" id="visit" name="datumNavstevy"
                value={form.datumNavstevy} onChange={handleChange}
              />
            </div>

            <div className="currency-container">
              <div className="amount-input">
                <label htmlFor="amount">Kolik jste utratili?</label>
                <input
                  type="number" id="amount" name="utrata" placeholder="20" min="0"
                  value={form.utrata} onChange={handleChange}
                />
              </div>
              <p className="currency">Kč</p>
            </div>

            <div>
              <label htmlFor="viditelnostSelect">Kdo tuto recenzi uvidí?</label>
              <select
                id="viditelnostSelect" name="idViditelnosti"
                value={form.idViditelnosti} onChange={handleChange}
              >
                <option value="">Vyberte viditelnost</option>
                {lookups.viditelnosti.map((v) => (
                  <option key={v.idViditelnosti} value={v.idViditelnosti}>{v.nazev}</option>
                ))}
              </select>
            </div>

            {/* Část s tagy */}
            <div className="form-group">
              <label htmlFor="tagInput">Přidejte štítky</label>
              <input
                type="text" id="tagInput" list="tagSuggestions" maxLength={20}
                placeholder="Napište nebo klikněte a vyberte"
                value={tagInput} onChange={handleTagInput}
              />
              <CharLimitError value={tagInput} max={20} />

              <datalist id="tagSuggestions">
                {allTags.map((s) => (
                  <option key={s.nazev} value={s.nazev} />
                ))}
              </datalist>
            </div>
          </div>
          <div id="selectedTags" className="tags">
            {tags.map((nazev) => (
              <span
                key={nazev} className="tag"
                onClick={() => setTags(tags.filter((t) => t !== nazev))}
              >
                {nazev} &times;
              </span>
            ))}
          </div>

          {/* Část s textem recenze */}
          <div className="text-area-container">
            <label htmlFor="review-text">* Text</label>
            <textarea
              id="review-text" name="text" rows={5} required maxLength={REVIEW_TEXT_MAX}
              placeholder="Rozepište se o vaší návštěvě"
              value={form.text} onChange={handleChange}
            />
            <CharLimitError value={form.text} max={REVIEW_TEXT_MAX} style={{ marginTop: '0.5rem' }} />
          </div>

          <fieldset className="star-rating">
            <div className="stars">
              {[5, 4, 3, 2, 1].map((n) => (
                <Fragment key={n}>
                  <input
                    type="radio" id={`star${n}`} name="hodnoceni" value={n}
                    checked={form.hodnoceni === n} onChange={() => setField('hodnoceni', n)}
                  />
                  <label htmlFor={`star${n}`} title={`${n} stars`}>
                    <span className="material-symbols-outlined">star</span>
                  </label>
                </Fragment>
              ))}
            </div>
          </fieldset>

          <PhotoUpload label="Fotky" previews={photos} onFilesSelected={selectFiles} />

          <button className="upload" type="submit">Nahrát recenzi</button>
        </form>
      </section>
    </>
  )
}
