package com.kotkova.reviewed.service;

import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.*;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Zmenšování fotek pro seznamy a náhledy. Fotky v databázi jsou originály z mobilů (i několik MB),
 * v kartě o šířce pár stovek pixelů by se zbytečně stahovaly celé.
 * Zmenšený obrázek je JPEG, správně otočený podle EXIF a pamatuje si se v paměti (posledních {@value #CACHE_SIZE}).
 */
@Component
public class ImageResizer {

    static final int MIN_WIDTH = 80;
    static final int MAX_WIDTH = 2000;
    static final int WIDTH_STEP = 80;
    private static final int CACHE_SIZE = 300;
    private static final float JPEG_QUALITY = 0.82f;

    // Nejméně nedávno použité položky se po dosažení limitu zahazují
    private final Map<String, byte[]> cache = Collections.synchronizedMap(
            new LinkedHashMap<>(16, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, byte[]> eldest) {
                    return size() > CACHE_SIZE;
                }
            });

    /**
     * Požadovanou šířku upraví do rozumných mezí a zaokrouhlí nahoru na násobek 80 px,
     * aby vzniklo málo různých velikostí (a tedy málo položek v paměti). Bez šířky vrací null.
     */
    public Integer normalizujSirku(Integer sirka) {
        if (sirka == null || sirka <= 0) return null;
        int omezena = Math.min(Math.max(sirka, MIN_WIDTH), MAX_WIDTH);
        return ((omezena + WIDTH_STEP - 1) / WIDTH_STEP) * WIDTH_STEP;
    }

    /**
     * Vrátí obrázek zmenšený na danou šířku (JPEG). Menší obrázek se nezvětšuje a obrázek, který
     * nejde přečíst, se vrátí beze změny. klic identifikuje obrázek v paměti (např. "fotka-12").
     */
    public byte[] zmensi(String klic, byte[] original, int sirka) {
        String cacheKlic = klic + "@" + sirka;
        byte[] hotovy = cache.get(cacheKlic);
        if (hotovy != null) return hotovy;

        byte[] vysledek = zmensiBezPameti(original, sirka);
        cache.put(cacheKlic, vysledek);
        return vysledek;
    }

    byte[] zmensiBezPameti(byte[] original, int sirka) {
        try {
            BufferedImage obrazek = ImageIO.read(new ByteArrayInputStream(original));
            if (obrazek == null) return original;

            int orientace = prectiOrientaci(original);
            obrazek = otocPodleExif(obrazek, orientace);
            if (obrazek.getWidth() <= sirka) {
                // Nezvětšujeme. Obrázek ale mohl být otočený, takže ho zapíšeme znovu, jen když je to nutné
                return orientace == 1 ? original : zapisJpeg(obrazek);
            }

            int vyska = Math.max(1, Math.round((float) obrazek.getHeight() * sirka / obrazek.getWidth()));
            return zapisJpeg(zmensiObrazek(obrazek, sirka, vyska));
        } catch (IOException | RuntimeException e) {
            return original; // raději původní obrázek než chyba
        }
    }

    private static BufferedImage zmensiObrazek(BufferedImage zdroj, int sirka, int vyska) {
        // Velké zmenšení po částech (najednou by vznikaly zubaté hrany)
        BufferedImage aktualni = naRgb(zdroj);
        int w = aktualni.getWidth();
        int h = aktualni.getHeight();

        while (w / 2 >= sirka && h / 2 >= vyska) {
            w /= 2;
            h /= 2;
            aktualni = vykresli(aktualni, w, h);
        }
        return vykresli(aktualni, sirka, vyska);
    }

    private static BufferedImage vykresli(BufferedImage zdroj, int w, int h) {
        BufferedImage cil = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = cil.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.drawImage(zdroj, 0, 0, w, h, null);
        g.dispose();
        return cil;
    }

    // JPEG neumí průhlednost: PNG s průhledností se podloží bílou
    private static BufferedImage naRgb(BufferedImage zdroj) {
        if (zdroj.getType() == BufferedImage.TYPE_INT_RGB) return zdroj;
        BufferedImage cil = new BufferedImage(zdroj.getWidth(), zdroj.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = cil.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, cil.getWidth(), cil.getHeight());
        g.drawImage(zdroj, 0, 0, null);
        g.dispose();
        return cil;
    }

    private static byte[] zapisJpeg(BufferedImage obrazek) throws IOException {
        BufferedImage rgb = naRgb(obrazek);
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ImageWriteParam param = writer.getDefaultWriteParam();
        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        param.setCompressionQuality(JPEG_QUALITY);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (MemoryCacheImageOutputStream stream = new MemoryCacheImageOutputStream(out)) {
            writer.setOutput(stream);
            writer.write(null, new IIOImage(rgb, null, null), param);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }

    // ---------- otočení podle EXIF ----------

    /**
     * Přečte orientaci z EXIF hlavičky JPEG (1 = bez otočení, 3 = o 180°, 6 = o 90° vpravo, 8 = o 90° vlevo,
     * 2, 4, 5, 7 jsou zrcadlená varianty). Bez EXIF nebo u jiných formátů vrací 1.
     */
    static int prectiOrientaci(byte[] jpeg) {
        if (jpeg.length < 4 || (jpeg[0] & 0xFF) != 0xFF || (jpeg[1] & 0xFF) != 0xD8) return 1;

        int pos = 2;
        while (pos + 4 < jpeg.length) {
            if ((jpeg[pos] & 0xFF) != 0xFF) return 1;
            int marker = jpeg[pos + 1] & 0xFF;
            int delka = ((jpeg[pos + 2] & 0xFF) << 8) | (jpeg[pos + 3] & 0xFF);

            if (marker == 0xE1 && pos + 10 < jpeg.length
                    && jpeg[pos + 4] == 'E' && jpeg[pos + 5] == 'x' && jpeg[pos + 6] == 'i' && jpeg[pos + 7] == 'f') {
                return prectiOrientaciZTiff(jpeg, pos + 10, Math.min(jpeg.length, pos + 2 + delka));
            }
            if (marker == 0xDA) return 1; // začátek dat obrázku, EXIF už nebude
            pos += 2 + delka;
        }
        return 1;
    }

    private static int prectiOrientaciZTiff(byte[] b, int tiff, int konec) {
        if (tiff + 8 > konec) return 1;
        boolean littleEndian = b[tiff] == 'I' && b[tiff + 1] == 'I';
        if (!littleEndian && !(b[tiff] == 'M' && b[tiff + 1] == 'M')) return 1;

        int ifd = tiff + (int) cislo(b, tiff + 4, 4, littleEndian);
        if (ifd + 2 > konec) return 1;

        int pocet = (int) cislo(b, ifd, 2, littleEndian);
        for (int i = 0; i < pocet; i++) {
            int zaznam = ifd + 2 + i * 12;
            if (zaznam + 12 > konec) return 1;
            if (cislo(b, zaznam, 2, littleEndian) == 0x0112) { // značka Orientation
                int hodnota = (int) cislo(b, zaznam + 8, 2, littleEndian);
                return hodnota >= 1 && hodnota <= 8 ? hodnota : 1;
            }
        }
        return 1;
    }

    private static long cislo(byte[] b, int od, int bajtu, boolean littleEndian) {
        long vysledek = 0;
        for (int i = 0; i < bajtu; i++) {
            int bajt = b[od + (littleEndian ? bajtu - 1 - i : i)] & 0xFF;
            vysledek = (vysledek << 8) | bajt;
        }
        return vysledek;
    }

    static BufferedImage otocPodleExif(BufferedImage zdroj, int orientace) {
        if (orientace <= 1) return zdroj;

        int w = zdroj.getWidth();
        int h = zdroj.getHeight();
        boolean prohodit = orientace >= 5; // 5 až 8 otáčí o 90°, výška a šířka se prohodí

        AffineTransform t = new AffineTransform();
        switch (orientace) {
            case 2 -> { t.scale(-1, 1); t.translate(-w, 0); }
            case 3 -> { t.translate(w, h); t.rotate(Math.PI); }
            case 4 -> { t.scale(1, -1); t.translate(0, -h); }
            case 5 -> { t.rotate(-Math.PI / 2); t.scale(-1, 1); }
            case 6 -> { t.translate(h, 0); t.rotate(Math.PI / 2); }
            case 7 -> { t.scale(-1, 1); t.translate(-h, 0); t.translate(0, w); t.rotate(3 * Math.PI / 2); }
            case 8 -> { t.translate(0, w); t.rotate(3 * Math.PI / 2); }
            default -> { return zdroj; }
        }

        BufferedImage cil = new BufferedImage(prohodit ? h : w, prohodit ? w : h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = cil.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, cil.getWidth(), cil.getHeight());
        g.drawImage(zdroj, t, null);
        g.dispose();
        return cil;
    }
}
