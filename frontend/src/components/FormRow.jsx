// Jeden řádek formuláře: chyba + label + input (třída "row" z login.css)
export default function FormRow({ id, label, error, ...inputProps }) {
  return (
    <div className="row">
      {error && <p>{error}</p>}
      <label htmlFor={id}>{label}</label>
      <br />
      <input id={id} {...inputProps} />
    </div>
  )
}
