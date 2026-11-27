import ReviewsListView from '../components/ReviewsListView.jsx'
import { usePageStyles } from '../hooks/usePageStyles.js'
import visitsCss from '../styles/visits.css?inline'

const ORDER_OPTIONS = [
  { value: 'latest', label: 'Nejnovější' },
  { value: 'rating', label: 'nejlepší hodnocení' },
  { value: 'abc', label: 'Abecedně' },
]

// Moje recenze (původně visits.html)
export default function VisitsPage() {
  usePageStyles(visitsCss)
  return (
    <ReviewsListView
      title="Moje recenze"
      onlyMine
      zobrazitAutora={false}
      orderOptions={ORDER_OPTIONS}
    />
  )
}
