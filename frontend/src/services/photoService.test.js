import { beforeEach, describe, it, expect } from 'vitest'
import {
  DETAIL_WIDTH, fotkaUrl, podnikFotkaUrl, savePhoto, THUMB_WIDTH, userPhotoUrl,
} from './photoService'

beforeEach(() => localStorage.clear())

describe('adresy fotek', () => {
  it('fotka ze serveru bez šířky je originál, se šířkou zmenšená', () => {
    expect(fotkaUrl(31)).toBe('/image/fotka/31')
    expect(fotkaUrl(31, THUMB_WIDTH)).toBe('/image/fotka/31?w=480')
    expect(fotkaUrl(31, DETAIL_WIDTH)).toBe('/image/fotka/31?w=960')
  })

  it('nová fotka z LocalStorage je už malá, takže se vrací bez šířky', () => {
    const id = savePhoto('data:image/jpeg;base64,AAAA')
    expect(fotkaUrl(id, THUMB_WIDTH)).toBe('data:image/jpeg;base64,AAAA')
  })

  it('profilová fotka podniku: ze serveru zmenšená, z LocalStorage přímo', () => {
    expect(podnikFotkaUrl({ idPodniku: 47 }, THUMB_WIDTH)).toBe('/image/podnik/47?w=480')
    expect(podnikFotkaUrl({ idPodniku: 47 })).toBe('/image/podnik/47')

    const id = savePhoto('data:image/jpeg;base64,BBBB')
    expect(podnikFotkaUrl({ idPodniku: 48, profilovaFotkaId: id }, THUMB_WIDTH)).toBe(
      'data:image/jpeg;base64,BBBB'
    )
  })

  it('profilová fotka uživatele zůstává bez zmenšení (už je malá)', () => {
    expect(userPhotoUrl({ idUzivatele: 3, maFotku: true })).toBe('/image/uzivatel/3')
  })
})
