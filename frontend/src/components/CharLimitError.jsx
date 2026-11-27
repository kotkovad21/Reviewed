// Hláška "Dosažen limit znaků" pod polem s maxlength (původně hlídal addPlace.js / Insert.js)
export default function CharLimitError({ value, max, style }) {
  return (
    <div className="char-limit-error" style={{ ...style, display: value.length >= max ? 'block' : 'none' }}>
      Dosažen limit znaků ({max}).
    </div>
  )
}
