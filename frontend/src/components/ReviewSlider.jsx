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
      <button className="arrow" id="prevBtn" aria-label="Předchozí recenze" onClick={() => scrollByCard(-1)}>
        <span className="material-symbols-outlined">keyboard_arrow_left</span>
      </button>
      <div className="grid-cards-review" id="reviewsGrid" ref={gridRef}>
        {/* první dvě karty jsou hned vidět, jejich fotky se načítají okamžitě */}
        {recenze.map((r, i) => <ReviewCard key={r.idObsahu} recenze={r} eager={i < 2} />)}
      </div>
      <button className="arrow" id="nextBtn" aria-label="Další recenze" onClick={() => scrollByCard(1)}>
        <span className="material-symbols-outlined">keyboard_arrow_right</span>
      </button>
    </div>
  )
}