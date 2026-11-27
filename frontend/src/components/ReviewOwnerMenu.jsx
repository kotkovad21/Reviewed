import { useEffect, useRef, useState } from 'react'

// Menu "tři tečky" u vlastní recenze: smazání a změna viditelnosti (původně reviewDropdown.js)
export default function ReviewOwnerMenu({ idViditelnosti, onDelete, onVisibilityChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  // zavření menu kliknutím mimo něj
  useEffect(() => {
    const closeOnOutsideClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('click', closeOnOutsideClick)
    return () => document.removeEventListener('click', closeOnOutsideClick)
  }, [])

  return (
    <div
      ref={ref}
      style={{ position: 'relative', display: 'inline-block' }}
      className="edit-menu-container"
    >
      <button type="button" className="settings" onClick={() => setOpen(!open)}>
        <span className="material-symbols-outlined">more_vert</span>
      </button>

      <div
        className={`review-dropdown${open ? ' show' : ''}`}
        style={{ display: open ? 'block' : 'none' }}
      >
        <button className="delete-button" onClick={onDelete}>
          <span className="material-symbols-outlined">delete</span>
          Smazat
        </button>
        <div className="visibility-changer">
          <select
            className="visibility-select"
            value={idViditelnosti}
            onChange={(e) => onVisibilityChange(Number(e.target.value))}
          >
            <option value="2">Veřejné</option>
            <option value="4">Pouze já</option>
            <option value="3">Pouze přátele</option>
            <option value="1">Anonymní</option>
          </select>
        </div>
      </div>
    </div>
  )
}
