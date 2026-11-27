// Stav načítání a chyby místo obsahu stránky
export default function AsyncState({ loading, error, children }) {
  if (loading) return <p style={{ padding: '2rem', textAlign: 'center' }}>Načítání…</p>
  if (error) {
    return (
      <p style={{ padding: '2rem', textAlign: 'center' }} role="alert">
        Data se nepodařilo načíst. Zkuste to prosím znovu.
      </p>
    )
  }
  return children
}
