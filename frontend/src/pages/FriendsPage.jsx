import { useEffect, useReducer, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import {
  accept, getFriends, getReceivedRequests, getSentRequests, getStatus, remove, sendRequest,
} from '../services/friendsService.js'
import { searchUsers } from '../services/userService.js'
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
  const suggestions = text.trim() ? searchUsers(text, mojeId) : []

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

        <div id="liveSearchResults" style={{ display: open && text.trim() ? 'block' : 'none' }}>
          {suggestions.length > 0 ? (
            suggestions.map((u) => (
              <div
                key={u.idUzivatele}
                className="search-suggestion"
                onClick={() => {
                  setText(u.prezdivka)
                  submit(u.prezdivka)
                }}
              >
                <span className="material-symbols-outlined">person</span> {u.prezdivka}
              </div>
            ))
          ) : (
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
  const [, refresh] = useReducer((n) => n + 1, 0)

  const hledanyText = params.get('search')
  const zadosti = getReceivedRequests(mojeId)
  const odeslaneZadosti = getSentRequests(mojeId)
  const pratele = getFriends(mojeId)
  const vysledkyHledani = hledanyText !== null ? searchUsers(hledanyText, mojeId) : null

  const run = (action) => (e) => {
    e.preventDefault()
    action()
    refresh()
  }

  return (
    <div className="friends-container">
      {zadosti.length > 0 && (
        <section className="requests-section">
          <h2>Žádosti o přátelství</h2>
          <div className="requests-grid">
            {zadosti.map((z) => (
              <div className="request-card" key={z.idUzivatele}>
                <UserLink user={z}><span className="user-name">{z.prezdivka}</span></UserLink>

                <div className="actions">
                  <form onSubmit={run(() => accept(mojeId, z.idUzivatele))}>
                    <button type="submit" className="btn-accept">Přijmout</button>
                  </form>
                  <form onSubmit={run(() => remove(mojeId, z.idUzivatele))}>
                    <button type="submit" className="btn-reject">Odmítnout</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {odeslaneZadosti.length > 0 && (
        <section className="requests-section">
          <h2>Odeslané žádosti</h2>
          <div className="requests-grid">
            {odeslaneZadosti.map((z) => (
              <div className="request-card" key={z.idUzivatele}>
                <UserLink user={z}><span className="user-name">{z.prezdivka}</span></UserLink>

                <div className="actions">
                  <form onSubmit={run(() => remove(mojeId, z.idUzivatele))}>
                    <button type="submit" className="btn-reject">Zrušit žádost</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ve Thymeleaf šabloně byl seznam přátel omylem uvnitř podmínky "mám žádosti o přátelství",
          takže bez žádostí zmizel. Tady je mimo ni. */}
      <section className="friends-list">
        <h2>Moji přátelé</h2>
        <div className="cards-grid">
          {pratele.map((p) => (
            <article className="card" key={p.idUzivatele}>
              <UserLink user={p}><h3>{p.prezdivka}</h3></UserLink>
              <form onSubmit={run(() => remove(mojeId, p.idUzivatele))}>
                <button type="submit" className="btn-remove">Odebrat</button>
              </form>
            </article>
          ))}
        </div>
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

          {vysledkyHledani !== null && (
            <div className="search-results">
              <h3>Výsledky hledání</h3>
              {vysledkyHledani.length === 0 ? (
                <p>Nenalezen žádný uživatel s tímto jménem.</p>
              ) : (
                <div className="cards-grid">
                  {vysledkyHledani.map((u) => {
                    const stav = getStatus(mojeId, u.idUzivatele)
                    return (
                      <article className="card" key={u.idUzivatele}>
                        <UserLink user={u}><h3>{u.prezdivka}</h3></UserLink>

                        <div>
                          {(stav === 'NONE' || stav === 'RECEIVED') && (
                            <form onSubmit={run(() => sendRequest(mojeId, u.idUzivatele))}>
                              <button type="submit" className="btn-add-friend">Přidat do přátel</button>
                            </form>
                          )}
                          {stav === 'FRIENDS' && <p>Jste přátelé</p>}
                          {stav === 'SENT' && <p>Žádost odeslána/čeká</p>}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
