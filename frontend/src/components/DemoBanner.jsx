import { useDataSource } from '../hooks/useDataSource.js'
import { checkBackend } from '../services/dataSource.js'

// Pruh nahoře, když se backend nepodařilo kontaktovat a zobrazují se ukázková data
export default function DemoBanner() {
  const mode = useDataSource()
  if (mode !== 'demo') return null

  return (
    <div
      role="status"
      style={{
        background: '#fff3cd', color: '#664d03', padding: '0.5rem 1rem', textAlign: 'center',
        fontSize: '0.9rem', fontWeight: 600,
      }}
    >
      Backend není dostupný, zobrazují se ukázková data (změny se ukládají jen v tomto prohlížeči).{' '}
      <button
        type="button"
        onClick={checkBackend}
        style={{ cursor: 'pointer', fontWeight: 700, marginLeft: '0.5rem' }}
      >
        Zkusit znovu
      </button>
    </div>
  )
}
