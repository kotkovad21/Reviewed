// Výběr fotek s náhledy (původně previewImages() v Insert.js a addPlace.js).
// previews: zmenšené fotky jako data URL, onFilesSelected: dostane pole vybraných souborů.
export default function PhotoUpload({ label, previews, onFilesSelected, style }) {
  return (
    <div className="photo-upload-container" style={style}>
      <label htmlFor="photos">{label}</label>
      <div className="file-upload-area" id="upload-area">
        <p id="upload-text" style={{ display: previews.length > 0 ? 'none' : 'block' }}>
          Přetáhněte nebo klikněte sem a vyberte
        </p>
        <input
          type="file"
          id="photos"
          name="fotkySoubory"
          multiple
          accept="image/*"
          onChange={(e) => onFilesSelected(Array.from(e.target.files))}
        />
        {previews.map((src, i) => (
          <img key={i} src={src} alt={`Náhled ${i + 1}`} />
        ))}
      </div>
    </div>
  )
}
