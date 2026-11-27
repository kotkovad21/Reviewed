import ReviewsListView from '../components/ReviewsListView.jsx'
import { usePageStyles } from '../hooks/usePageStyles.js'
import visitsCss from '../styles/visits.css?inline'

const ORDER_OPTIONS = [
  { value: 'latest', label: 'Nejnovější' },
  { value: 'rating', label: 'Nejlépe hodnocené' },
  { value: 'abc', label: 'Abecedně' },
]

export default function ReviewsPage() {
  usePageStyles(visitsCss)
  return <ReviewsListView title="Recenze" zobrazitAutora orderOptions={ORDER_OPTIONS} />
}
