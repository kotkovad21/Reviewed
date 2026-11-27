import { Link } from 'react-router-dom'
import AsyncState from '../components/AsyncState.jsx'
import ReviewSlider from '../components/ReviewSlider.jsx'
import PlaceCard from '../components/PlaceCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { getHome } from '../services/dataService.js'
import homepageCss from '../styles/homepage.css?inline'

export default function HomePage() {
  usePageStyles(homepageCss)
  const { user } = useAuth()
  const viewerId = user ? user.idUzivatele : null
  const { data, loading, error } = useAsync(() => getHome(viewerId), [viewerId])

  return (
    <>
      <section className="about-us-section">
        <div className="about-us-stripe-solid">
          <img
            className="about-us-stripe" src="/background_img.webp" alt="food composition"
            fetchPriority="high" decoding="async"
          />
          <article className="about-us">
            <div className="about-us-text">
              <h2>Reviewed</h2>
              <p>Your culinary journey, recorded.</p>
            </div>
          </article>
        </div>
      </section>

      <AsyncState loading={loading} error={error}>
        {data && (
          <>
            <section className="reviews-section">
              <div className="reviews">
                <h2>Nedávno nahrané recenze</h2>
                <ReviewSlider recenze={data.recenze} />
              </div>
            </section>

            <section className="popular-section">
              <h2>Doporučujeme</h2>
              <div className="grid-cards-popular">
                {data.podniky.map((p) => <PlaceCard key={p.idPodniku} podnik={p} />)}
              </div>
              <Link to="/places" className="popular-bottom">Prozkoumat další</Link>
            </section>
          </>
        )}
      </AsyncState>
    </>
  )
}
