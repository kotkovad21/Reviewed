// Hvězdičky hodnocení (třída wrapperu se liší podle stránky: "rating", "rating-review"...)
export default function StarRating({ value, className = 'rating' }) {
  return (
    <div className={className}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={`material-symbols-outlined${i <= value ? ' filled' : ''}`}
        >
          star
        </span>
      ))}
    </div>
  )
}
