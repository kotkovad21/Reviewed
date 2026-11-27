import { useState } from 'react'
import { compressImage } from '../utils/imageUtils.js'

// Vybrané fotky ve formuláři: zmenší je a drží jako data URL (pro náhledy i pozdější uložení)
export function usePhotoSelection() {
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState('')

  const selectFiles = async (files) => {
    setError('')
    try {
      const images = files.filter((f) => f.type.startsWith('image/'))
      setPhotos(await Promise.all(images.map((f) => compressImage(f))))
    } catch {
      setPhotos([])
      setError('Fotky se nepodařilo načíst.')
    }
  }

  return { photos, error, selectFiles }
}
