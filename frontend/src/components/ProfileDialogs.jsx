import { useEffect, useState } from 'react'
import FormAlert from './FormAlert.jsx'
import { useAuth } from '../context/useAuth.js'
import { useLookups } from '../hooks/useLookups.js'
import {
  changeCity, changeEmail, changePassword, setProfilePhoto, updateProfile,
} from '../services/accountService.js'
import { userPhotoUrl } from '../services/photoService.js'
import '../styles/profileEdit.css'
import { compressImage } from '../utils/imageUtils.js'
import {
  BIO_MAX, EMAIL_MAX, NAME_MAX, NICKNAME_MAX, validateEmailChange, validatePasswordChange, validateProfile,
} from '../utils/profileValidation.js'

// ---------- společný rámec okna ----------

// Okno se zavře křížkem mimo okno, tlačítkem Zrušit nebo klávesou Escape.
function DialogShell({ title, onClose, onSubmit, submitLabel = 'Uložit', busy, errors, children, extraButtons }) {
  useEffect(() => {
    const closeOnEscape = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <div
      className="auth-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="auth-modal-box profile-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        <form className="profile-dialog-form" onSubmit={onSubmit} noValidate>
          <FormAlert messages={errors} />
          {children}
          <div className="auth-modal-buttons">
            <button type="submit" className="login-button" disabled={busy}>{submitLabel}</button>
            {extraButtons}
            <button type="button" className="back-button" onClick={onClose}>Zrušit</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Odeslání formuláře: nejdřív kontrola v prohlížeči (validate), pak uložení (send).
// Po úspěchu se přihlášený uživatel načte znovu a okno se zavře (onSaved).
function useDialogSubmit(onSaved) {
  const { refreshUser } = useAuth()
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)

  const submit = async (validate, send) => {
    const local = validate ? validate() : {}
    if (Object.keys(local).length > 0) {
      setErrors(Object.values(local))
      return
    }

    setBusy(true)
    try {
      const result = await send()
      if (result.ok) {
        await refreshUser()
        onSaved()
      } else {
        setErrors(Object.values(result.errors))
        setBusy(false)
      }
    } catch {
      setErrors(['Změnu se nepodařilo uložit, zkuste to prosím znovu.'])
      setBusy(false)
    }
  }

  return { submit, errors, busy }
}

// Údaje, které se při úpravě profilu posílají vždy všechny (změní se jen to, co dialog upraví)
const profileData = (user, changes = {}) => ({
  prezdivka: user.prezdivka,
  krestniJmeno: user.krestniJmeno,
  prijmeni: user.prijmeni,
  popisProfilu: user.popisProfilu ?? '',
  ...changes,
})

// ---------- nastavení profilu ----------

export function NicknameDialog({ user, onClose, onSaved }) {
  const [prezdivka, setPrezdivka] = useState(user.prezdivka)
  const { submit, errors, busy } = useDialogSubmit(onSaved)

  return (
    <DialogShell
      title="Přezdívka" onClose={onClose} errors={errors} busy={busy}
      onSubmit={(e) => {
        e.preventDefault()
        const data = profileData(user, { prezdivka })
        submit(() => validateProfile(data), () => updateProfile(user.idUzivatele, data))
      }}
    >
      <div>
        <label htmlFor="dlg-prezdivka">Nová přezdívka</label>
        <input
          id="dlg-prezdivka" type="text" value={prezdivka} maxLength={NICKNAME_MAX}
          onChange={(e) => setPrezdivka(e.target.value)} autoFocus
        />
      </div>
    </DialogShell>
  )
}

export function BioDialog({ user, onClose, onSaved }) {
  const [popisProfilu, setPopisProfilu] = useState(user.popisProfilu ?? '')
  const { submit, errors, busy } = useDialogSubmit(onSaved)

  return (
    <DialogShell
      title="Popis profilu" onClose={onClose} errors={errors} busy={busy}
      onSubmit={(e) => {
        e.preventDefault()
        const data = profileData(user, { popisProfilu })
        submit(() => validateProfile(data), () => updateProfile(user.idUzivatele, data))
      }}
    >
      <div>
        <label htmlFor="dlg-popis">Krátký popis o vás</label>
        <textarea
          id="dlg-popis" value={popisProfilu} maxLength={BIO_MAX}
          onChange={(e) => setPopisProfilu(e.target.value)} autoFocus
        />
        <p className="profile-dialog-hint">{popisProfilu.length} / {BIO_MAX}</p>
      </div>
    </DialogShell>
  )
}

export function NameDialog({ user, onClose, onSaved }) {
  const [krestniJmeno, setKrestniJmeno] = useState(user.krestniJmeno ?? '')
  const [prijmeni, setPrijmeni] = useState(user.prijmeni ?? '')
  const { submit, errors, busy } = useDialogSubmit(onSaved)

  return (
    <DialogShell
      title="Jméno a příjmení" onClose={onClose} errors={errors} busy={busy}
      onSubmit={(e) => {
        e.preventDefault()
        const data = profileData(user, { krestniJmeno, prijmeni })
        submit(() => validateProfile(data), () => updateProfile(user.idUzivatele, data))
      }}
    >
      <div>
        <label htmlFor="dlg-krestni">Křestní jméno</label>
        <input
          id="dlg-krestni" type="text" value={krestniJmeno} maxLength={NAME_MAX}
          onChange={(e) => setKrestniJmeno(e.target.value)} autoFocus
        />
      </div>
      <div>
        <label htmlFor="dlg-prijmeni">Příjmení</label>
        <input
          id="dlg-prijmeni" type="text" value={prijmeni} maxLength={NAME_MAX}
          onChange={(e) => setPrijmeni(e.target.value)}
        />
      </div>
    </DialogShell>
  )
}

export function PhotoDialog({ user, photoVersion, onClose, onSaved }) {
  const [newPhoto, setNewPhoto] = useState(null) // zmenšená vybraná fotka (data URL)
  const [fileError, setFileError] = useState('')
  const { submit, errors, busy } = useDialogSubmit(onSaved)
  const hasPhoto = Boolean(user.maFotku || user.profilovaFotkaId)

  const handleFile = async (e) => {
    const file = e.target.files[0]
    setFileError('')
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setFileError('Vyberte obrázek.')
      return
    }
    try {
      setNewPhoto(await compressImage(file, 400, 0.85))
    } catch {
      setFileError('Fotku se nepodařilo načíst.')
    }
  }

  return (
    <DialogShell
      title="Profilová fotka" onClose={onClose} errors={[...errors, fileError]} busy={busy}
      submitLabel="Uložit fotku"
      onSubmit={(e) => {
        e.preventDefault()
        submit(
          () => (newPhoto ? {} : { fotka: 'Nejdřív vyberte fotku.' }),
          () => setProfilePhoto(user.idUzivatele, newPhoto)
        )
      }}
      extraButtons={
        hasPhoto && (
          <button
            type="button" className="register-button" disabled={busy}
            onClick={() => submit(null, () => setProfilePhoto(user.idUzivatele, null))}
          >
            Odebrat fotku
          </button>
        )
      }
    >
      <div className="profile-dialog-photo">
        <img src={newPhoto ?? userPhotoUrl(user, photoVersion)} alt="Náhled profilové fotky" />
      </div>
      <div>
        <label htmlFor="dlg-fotka">Vyberte novou fotku</label>
        <input id="dlg-fotka" type="file" accept="image/*" onChange={handleFile} />
      </div>
    </DialogShell>
  )
}

// ---------- nastavení účtu ----------

export function EmailDialog({ user, onClose, onSaved }) {
  const [email, setEmail] = useState(user.email ?? '')
  const [heslo, setHeslo] = useState('')
  const { submit, errors, busy } = useDialogSubmit(onSaved)

  return (
    <DialogShell
      title="E-mail" onClose={onClose} errors={errors} busy={busy}
      onSubmit={(e) => {
        e.preventDefault()
        const data = { email: email.trim(), heslo }
        submit(() => validateEmailChange(data), () => changeEmail(user.idUzivatele, data))
      }}
    >
      <div>
        <label htmlFor="dlg-email">Nový e-mail</label>
        <input
          id="dlg-email" type="email" value={email} maxLength={EMAIL_MAX}
          onChange={(e) => setEmail(e.target.value)} autoFocus
        />
      </div>
      <div>
        <label htmlFor="dlg-email-heslo">Vaše heslo (pro potvrzení)</label>
        <input
          id="dlg-email-heslo" type="password" value={heslo} autoComplete="current-password"
          onChange={(e) => setHeslo(e.target.value)}
        />
      </div>
    </DialogShell>
  )
}

export function PasswordDialog({ user, onClose, onSaved }) {
  const [form, setForm] = useState({ stareHeslo: '', noveHeslo: '', noveHesloZnovu: '' })
  const { submit, errors, busy } = useDialogSubmit(onSaved)
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  return (
    <DialogShell
      title="Změna hesla" onClose={onClose} errors={errors} busy={busy}
      onSubmit={(e) => {
        e.preventDefault()
        submit(() => validatePasswordChange(form), () => changePassword(user.idUzivatele, form))
      }}
    >
      <div>
        <label htmlFor="dlg-stare">Současné heslo</label>
        <input
          id="dlg-stare" type="password" value={form.stareHeslo} autoComplete="current-password"
          onChange={set('stareHeslo')} autoFocus
        />
      </div>
      <div>
        <label htmlFor="dlg-nove">Nové heslo</label>
        <input
          id="dlg-nove" type="password" value={form.noveHeslo} autoComplete="new-password"
          onChange={set('noveHeslo')}
        />
      </div>
      <div>
        <label htmlFor="dlg-nove2">Nové heslo znovu</label>
        <input
          id="dlg-nove2" type="password" value={form.noveHesloZnovu} autoComplete="new-password"
          onChange={set('noveHesloZnovu')}
        />
      </div>
    </DialogShell>
  )
}

// Lokace = město uživatele
export function CityDialog({ user, onClose, onSaved }) {
  const lookups = useLookups()
  const [idMesta, setIdMesta] = useState(user.mesto ? String(user.mesto.idMesta) : '')
  const { submit, errors, busy } = useDialogSubmit(onSaved)

  return (
    <DialogShell
      title="Lokace" onClose={onClose} errors={errors} busy={busy}
      onSubmit={(e) => {
        e.preventDefault()
        const mesto = lookups.mesta.find((m) => String(m.idMesta) === idMesta)
        submit(
          () => (mesto ? {} : { idMesta: 'Vyberte město.' }),
          () => changeCity(user.idUzivatele, mesto)
        )
      }}
    >
      <div>
        <label htmlFor="dlg-mesto">Vaše město</label>
        <select id="dlg-mesto" value={idMesta} onChange={(e) => setIdMesta(e.target.value)} autoFocus>
          <option value="">Vyberte město</option>
          {lookups.mesta.map((m) => (
            <option key={m.idMesta} value={m.idMesta}>{m.nazev}</option>
          ))}
        </select>
      </div>
    </DialogShell>
  )
}
