document.addEventListener('DOMContentLoaded', function() {
    // Najde všechna pole, která mají nastavený maxlength
    const inputs = document.querySelectorAll('input[maxlength], textarea[maxlength]');

    inputs.forEach(input => {
        input.addEventListener('input', function() {
            const maxLength = parseInt(this.getAttribute('maxlength'), 10);
            const errorDiv = this.nextElementSibling;

            // Zkontrolujeme, jestli je hned pod inputem náš div s chybou
            if (errorDiv && errorDiv.classList.contains('char-limit-error')) {
                // Pokud uživatel dosáhl limitu, zobrazíme hlášku
                if (this.value.length >= maxLength) {
                    errorDiv.style.display = 'block';
                } else {
                    errorDiv.style.display = 'none';
                }
            }
        });
    });
});

// Funkce z tvého kódu pro zobrazení náhledů
function previewImages(event) {
    const uploadArea = document.getElementById('upload-area');
    const uploadText = document.getElementById('upload-text');
    const files = event.target.files;

    const oldImages = uploadArea.querySelectorAll('img');
    oldImages.forEach(img => img.remove());

    if (files && files.length > 0) {
        if (uploadText) uploadText.style.display = 'none';

        Array.from(files).forEach(file => {
            if (!file.type.startsWith('image/')) return;

            const reader = new FileReader();
            reader.onload = function(e) {
                const img = document.createElement('img');
                img.src = e.target.result;
                uploadArea.appendChild(img);
            };
            reader.readAsDataURL(file);
        });
    } else {
        if (uploadText) uploadText.style.display = 'block';
    }
}