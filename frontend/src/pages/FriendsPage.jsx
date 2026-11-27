import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AsyncState from '../components/AsyncState.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import {
  acceptFriend, getFriends, removeFriend, searchUsers, sendFriendRequest,
} from '../services/dataService.js'
import friendsCss from '../styles/friends.css?inline'

function UserLink({ user, children }) {
  return (
    <Link to={`/profil/${user.idUzivatele}`}>
      <div className="fallback-icon"><span className="material-symbols-outlined">person</span></div>
      {children}
    </Link>
  )
}

// Hledání s našeptávačem (původně friendsSearch.js)
function SearchForm({ initial, mojeId, onSearch }) {
  const [text, setText] = useState(initial)
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  const query = text.trim()
  const suggestions = useAsync(
    () => (query ? searchUsers(query, mojeId) : Promise.resolve([])),
    [query, mojeId]
  )

  useEffect(() => {
    const closeOnOutsideClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('click', closeOnOutsideClick)
    return () => document.removeEventListener('click', closeOnOutsideClick)
  }, [])

  const submit = (value) => {
    setOpen(false)
    onSearch(value)
  }

  const found = suggestions.data ?? []

  return (
    <form
      className="search-form"
      onSubmit={(e) => {
        e.preventDefault()
        submit(text)
      }}
    >
      <div ref={boxRef}>
        <input
          type="text" id="liveSearchInput" name="search" value={text}
          placeholder="Zadejte přezdívku nebo část přezdívky..." required autoComplete="off"
          onChange={(e) => {
            setText(e.target.value)
            setOpen(true)
          }}
        />

        <div id="liveSearchResults" style={{ display: open && query ? 'block' : 'none' }}>
          {found.map(({ uzivatel }) => (
            <div
              key={uzivatel.idUzivatele}
              className="search-suggestion"
              onClick={() => {
                setText(uzivatel.prezdivka)
                submit(uzivatel.prezdivka)
              }}
            >
              <span className="material-symbols-outlined">person</span> {uzivatel.prezdivka}
            </div>
          ))}
          {!suggestions.loading && found.length === 0 && (
            <div className="search-no-results">Žádný uživatel nenalezen</div>
          )}
        </div>
      </div>
      <button type="submit">Hledat</button>
    </form>
  )
}

export default function FriendsPage() {
  usePageStyles(friendsCss)
  const { user } = useAuth()
  const mojeId = user.idUzivatele
  const [params, setParams] = useSearchParams()
  const hledanyText = params.get('search')

  const friends = useAsync(() => getFriends(mojeId), [mojeId])
  const results = useAsync(
    () => (hledanyText !== null ? searchUsers(hledanyText, mojeId) : Promise.resolve(null)),
    [mojeId, hledanyText]
  )

  // provede akci (přijmout, odmítnout, přidat...) a načte seznamy znovu
  const run = (action) => async (e) => {
    e.preventDefault()
    await action()
    friends.reload()
    results.reload()
  }

  const { pratele = [], zadosti = [], odeslane = [] } = friends.data ?? {}
  const vysledkyHledani = results.data

  return (
    <div className="friends-container">
      {/* Levý sloupec: stejně jako ve Thymeleaf šabloně je všechno (žádosti, odeslané žádosti
          a seznam přátel) vnořené v jedné sekci requests-section, kterou CSS rozloží do sloupce. */}
      <section className="requests-section">
      <AsyncState loading={friends.loading} error={friends.error}>
        {zadosti.length > 0 && (
          <>
            <h2>Žádosti o přátelství</h2>
            <div className="requests-grid">
              {zadosti.map((z) => (
                <div className="request-card" key={z.idUzivatele}>
                  <UserLink user={z}><span className="user-name">{z.prezdivka}</span></UserLink>

                  <div className="actions">
                    <form onSubmit={run(() => acceptFriend(mojeId, z.idUzivatele))}>
                      <button type="submit" className="btn-accept">Přijmout</button>
                    </form>
                    <form onSubmit={run(() => removeFriend(mojeId, z.idUzivatele))}>
                      <button type="submit" className="btn-reject">Odmítnout</button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {odeslane.length > 0 && (
          <section className="requests-section">
            <h2>Odeslané žádosti</h2>
            <div className="requests-grid">
              {odeslane.map((z) => (
                <div className="request-card" key={z.idUzivatele}>
                  <UserLink user={z}><span className="user-name">{z.prezdivka}</span></UserLink>

                  <div className="actions">
                    <form onSubmit={run(() => removeFriend(mojeId, z.idUzivatele))}>
                      <button type="submit" className="btn-reject">Zrušit žádost</button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Ve Thymeleaf šabloně byl celý levý sloupec omylem uvnitř podmínky "mám žádosti o přátelství",
            takže bez žádostí zmizel i seznam přátel. Tady se sekce zobrazuje vždy. */}
        <section className="friends-list">
          <h2>Moji přátelé</h2>
          <div className="cards-grid">
            {pratele.map((p) => (
              <article className="card" key={p.idUzivatele}>
                <UserLink user={p}><h3>{p.prezdivka}</h3></UserLink>
                <form onSubmit={run(() => removeFriend(mojeId, p.idUzivatele))}>
                  <button type="submit" className="btn-remove">Odebrat</button>
                </form>
              </article>
            ))}
          </div>
        </section>
      </AsyncState>
      </section>

      <div className="column2">
        <h2>Najít přátele</h2>

        <section className="search-section">
          <SearchForm
            key={hledanyText ?? ''}
            initial={hledanyText ?? ''}
            mojeId={mojeId}
            onSearch={(value) => setParams({ search: value.trim() })}
          />

          {hledanyText !== null && (
            <AsyncState loading={results.loading} error={results.error}>
              <div className="search-results">
                <h3>Výsledky hledání</h3>
                {vysledkyHledani && vysledkyHledani.length === 0 ? (
                  <p>Nenalezen žádný uživatel s tímto jménem.</p>
                ) : (
                  <div className="cards-grid">
                    {vysledkyHledani?.map(({ uzivatel: u, stav }) => (
                      <article className="card" key={u.idUzivatele}>
                        <UserLink user={u}><h3>{u.prezdivka}</h3></UserLink>

                        <div>
                          {(stav === 'NONE' || stav === 'RECEIVED') && (
                            <form onSubmit={run(() => sendFriendRequest(mojeId, u.idUzivatele))}>
                              <button type="submit" className="btn-add-friend">Přidat do přátel</button>
                            </form>
                          )}
                          {stav === 'FRIENDS' && <p>Jste přátelé</p>}
                          {stav === 'SENT' && <p>Žádost odeslána/čeká</p>}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </AsyncState>
          )}
        </section>
      </div>
    </div>
  )
}
