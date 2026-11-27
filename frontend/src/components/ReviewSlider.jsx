import { useRef } from 'react'
import ReviewCard from './ReviewCard.jsx'

export default function ReviewSlider({ recenze }) {
  const gridRef = useRef(null)

  const scrollByCard = (direction) => {
    const grid = gridRef.current
    const card = grid.querySelector('.card')
    const step = card ? card.offsetWidth + 32 : 332
    grid.scrollTo({ left: grid.scrollLeft + direction * step, behavior: 'smooth' })
  }

  return (
    <div className="reviews-container">
      <button className="arrow" id="prevBtn" onClick={() => scrollByCard(-1)}>
        <span className="material-symbols-outlined">keyboard_arrow_left</span>
      </button>
      <div className="grid-cards-review" id="reviewsGrid" ref={gridRef}>
        {recenze.map((r) => <ReviewCard key={r.idObsahu} recenze={r} />)}
      </div>
      <button className="arrow" id="nextBtn" onClick={() => scrollByCard(1)}>
        <span className="material-symbols-outlined">keyboard_arrow_right</span>
      </button>
    </div>
  )
}