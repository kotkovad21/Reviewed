import CharLimitError from './CharLimitError.jsx'

// Textové pole formuláře: popisek + input s maxlength + hláška o limitu znaků
export default function LimitedField({ className, id, label, value, max, ...inputProps }) {
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <input type="text" id={id} value={value} maxLength={max} {...inputProps} />
      <CharLimitError value={value} max={max} />
    </div>
  )
}
