import AsyncState from './AsyncState.jsx'
import ReviewListCard from './ReviewListCard.jsx'

// Veřejný profil: hlavička s fotkou, přezdívkou a popisem, volitelné tlačítko (children) a recenze.
// Používá se pro cizí profily i pro náhled vlastního profilu "tak, jak ho vidí ostatní".
// reviews je výsledek useAsync ({ data, loading, error }).
export default function PublicProfileView({ profile, photoUrl, reviews, children }) {
  const recenze = reviews.data ?? []

  return (
    <>
      <section className="section-basic">
        <div className="basic-info">
          <div className="profile-photo">
            <img src={photoUrl} alt="Profilová fotka" />
          </div>

          <div className="bio">
            <h4>{profile.popisProfilu}</h4>
          </div>

          <div className="name">
            <h2 className="first-name">{profile.prezdivka}</h2>
          </div>
        </div>
      </section>

      {children}

      <section className="visits">
        <h2 className="label">Recenze</h2>
        <AsyncState loading={reviews.loading} error={reviews.error}>
          {recenze.length === 0 ? (
            <div>
              <p>Tento uživatel zatím nenapsal žádné recenze.</p>
            </div>
          ) : (
            <div className="cards-grid">
              {recenze.map((r) => (
                <ReviewListCard key={r.idObsahu} recenze={r} />
              ))}
            </div>
          )}
        </AsyncState>
      </section>
    </>
  )
}
