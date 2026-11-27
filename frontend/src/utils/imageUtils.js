// Zmenší fotku (delší strana max. maxSize px) a vrátí ji jako JPEG data URL,
// aby se vešla do LocalStorage (cca 5 MB).
export async function compressImage(file, maxSize = 800, quality = 0.7) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  return canvas.toDataURL('image/jpeg', quality)
}
