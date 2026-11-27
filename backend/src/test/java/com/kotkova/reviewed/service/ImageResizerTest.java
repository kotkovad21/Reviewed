package com.kotkova.reviewed.service;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

import static org.junit.jupiter.api.Assertions.*;

/** Test bez Springu a bez databáze: zmenšování fotek a otáčení podle EXIF. */
class ImageResizerTest {

    private final ImageResizer resizer = new ImageResizer();

    /** Obrázek 400x200: levá polovina červená, pravá modrá (podle barev poznáme otočení). */
    private static BufferedImage testovaciObrazek() {
        BufferedImage img = new BufferedImage(400, 200, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, 200, 200);
        g.setColor(Color.BLUE);
        g.fillRect(200, 0, 200, 200);
        g.dispose();
        return img;
    }

    private static byte[] jpeg(BufferedImage img) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "jpeg", out);
        return out.toByteArray();
    }

    /** Vloží do JPEG za SOI segment APP1 s EXIF orientací (big endian). */
    private static byte[] sOrientaci(byte[] jpeg, int orientace) {
        byte[] exif = {
                (byte) 0xFF, (byte) 0xE1, 0x00, 0x22,           // APP1, délka 34
                'E', 'x', 'i', 'f', 0, 0,
                'M', 'M', 0x00, 0x2A, 0x00, 0x00, 0x00, 0x08,   // TIFF hlavička, IFD0 na pozici 8
                0x00, 0x01,                                      // 1 záznam
                0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01,  // značka 0x0112, typ SHORT, počet 1
                0x00, (byte) orientace, 0x00, 0x00,              // hodnota
                0x00, 0x00, 0x00, 0x00                           // konec IFD
        };
        byte[] vysledek = new byte[jpeg.length + exif.length];
        System.arraycopy(jpeg, 0, vysledek, 0, 2);               // SOI
        System.arraycopy(exif, 0, vysledek, 2, exif.length);
        System.arraycopy(jpeg, 2, vysledek, 2 + exif.length, jpeg.length - 2);
        return vysledek;
    }

    private static BufferedImage nacti(byte[] data) throws IOException {
        return ImageIO.read(new ByteArrayInputStream(data));
    }

    private static boolean jeBarva(int rgb, Color ocekavana) {
        Color c = new Color(rgb);
        return Math.abs(c.getRed() - ocekavana.getRed()) < 60
                && Math.abs(c.getGreen() - ocekavana.getGreen()) < 60
                && Math.abs(c.getBlue() - ocekavana.getBlue()) < 60;
    }

    @Test
    void zmensiNaPozadovanouSirkuSeZachovanymPomerem() throws IOException {
        byte[] vysledek = resizer.zmensiBezPameti(jpeg(testovaciObrazek()), 160);

        BufferedImage img = nacti(vysledek);
        assertEquals(160, img.getWidth());
        assertEquals(80, img.getHeight());
    }

    @Test
    void mensiObrazekNezvetsuje() throws IOException {
        byte[] original = jpeg(testovaciObrazek());

        assertArrayEquals(original, resizer.zmensiBezPameti(original, 800));
    }

    @Test
    void nejdeCistJakoObrazekVratiOriginal() {
        byte[] nesmysl = {1, 2, 3, 4, 5};

        assertArrayEquals(nesmysl, resizer.zmensiBezPameti(nesmysl, 100));
    }

    @Test
    void sirkuOmeziAZaokrouhliNahoruNaNasobek80() {
        assertNull(resizer.normalizujSirku(null));
        assertNull(resizer.normalizujSirku(0));
        assertNull(resizer.normalizujSirku(-5));
        assertEquals(80, resizer.normalizujSirku(10));
        assertEquals(480, resizer.normalizujSirku(450));
        assertEquals(480, resizer.normalizujSirku(480));
        assertEquals(2000, resizer.normalizujSirku(99999));
    }

    @Test
    void prectePrientaciZExifAObrazekBezExifMaJednicku() throws IOException {
        byte[] bezExif = jpeg(testovaciObrazek());

        assertEquals(1, ImageResizer.prectiOrientaci(bezExif));
        assertEquals(6, ImageResizer.prectiOrientaci(sOrientaci(bezExif, 6)));
        assertEquals(8, ImageResizer.prectiOrientaci(sOrientaci(bezExif, 8)));
    }

    @Test
    void orientace6OtociOKilo90VpravoAProhodiRozmery() throws IOException {
        byte[] vysledek = resizer.zmensiBezPameti(sOrientaci(jpeg(testovaciObrazek()), 6), 100);

        BufferedImage img = nacti(vysledek);
        assertEquals(100, img.getWidth());   // z 400x200 vznikne po otočení 200x400, zmenšeno na šířku 100
        assertEquals(200, img.getHeight());
        // otočení o 90° vpravo: červená (levá polovina) skončí nahoře, modrá dole
        assertTrue(jeBarva(img.getRGB(50, 30), Color.RED), "nahoře má být červená");
        assertTrue(jeBarva(img.getRGB(50, 170), Color.BLUE), "dole má být modrá");
    }

    @Test
    void orientace8OtociOKilo90VlevoAModraJeNahore() throws IOException {
        byte[] vysledek = resizer.zmensiBezPameti(sOrientaci(jpeg(testovaciObrazek()), 8), 100);

        BufferedImage img = nacti(vysledek);
        assertEquals(100, img.getWidth());
        assertEquals(200, img.getHeight());
        assertTrue(jeBarva(img.getRGB(50, 30), Color.BLUE), "nahoře má být modrá");
        assertTrue(jeBarva(img.getRGB(50, 170), Color.RED), "dole má být červená");
    }

    @Test
    void orientace3OtociOKilo180() throws IOException {
        byte[] vysledek = resizer.zmensiBezPameti(sOrientaci(jpeg(testovaciObrazek()), 3), 200);

        BufferedImage img = nacti(vysledek);
        assertEquals(200, img.getWidth());
        assertEquals(100, img.getHeight());
        assertTrue(jeBarva(img.getRGB(30, 50), Color.BLUE), "vlevo má být modrá");
        assertTrue(jeBarva(img.getRGB(170, 50), Color.RED), "vpravo má být červená");
    }
}
