import { beforeEach, describe, it, expect } from 'vitest'
import { accept, areFriends, getReceivedRequests, getStatus, remove, sendRequest } from './friendsService'
import { getReviews } from './mockDataService'

beforeEach(() => localStorage.clear())

describe('friendsService', () => {
  it('žádost projde stavy NONE -> SENT / RECEIVED -> FRIENDS', () => {
    expect(getStatus(101, 102)).toBe('NONE')

    sendRequest(101, 102)
    expect(getStatus(101, 102)).toBe('SENT')
    expect(getStatus(102, 101)).toBe('RECEIVED')
    expect(getReceivedRequests(102).map((u) => u.idUzivatele)).toEqual([101])

    accept(102, 101)
    expect(areFriends(101, 102)).toBe(true)
  })

  it('remove zruší žádost i přátelství', () => {
    sendRequest(101, 102)
    accept(102, 101)
    remove(101, 102)
    expect(getStatus(101, 102)).toBe('NONE')
  })

  it('recenze "Pouze přátelé" vidí jen přátelé autora', () => {
    localStorage.setItem(
      'reviews',
      JSON.stringify([
        {
          idObsahu: 99, idPodniku: 1, idAutora: 101, autorPrezdivka: 'Jana', hodnoceni: 3,
          text: 'jen pro přátele', utrata: 100, datumVytvoreni: '2026-11-01',
          datumNavstevy: '2026-10-31', idViditelnosti: 3, stitky: [], fotky: [],
        },
      ])
    )
    expect(getReviews({}, 102)).toHaveLength(0)

    sendRequest(101, 102)
    accept(102, 101)
    expect(getReviews({}, 102)).toHaveLength(1)
  })
})
