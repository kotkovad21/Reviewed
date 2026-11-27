import '../styles/alerts.css'

// Hláška nad formulářem. messages je text nebo pole textů (víc chyb se zobrazí jako seznam).
// Patří dovnitř formuláře, aby se nezobrazila vedle něj (.insert je flex řádek).
export default function FormAlert({ type = 'error', messages }) {
  const list = (Array.isArray(messages) ? messages : [messages]).filter(Boolean)
  if (list.length === 0) return null

  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="material-symbols-outlined">{type === 'error' ? 'error' : 'check_circle'}</span>
      {list.length === 1 ? (
        <p>{list[0]}</p>
      ) : (
        <ul>
          {list.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
