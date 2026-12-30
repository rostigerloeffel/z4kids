import { defineConfig } from 'vite';

export default defineConfig({
  // Relative Pfade, damit der Build auch in Unterverzeichnissen läuft (z. B. itch.io).
  base: './',
  build: {
    // Bilder bleiben eigene Dateien, statt als data:-URL im Code zu landen.
    assetsInlineLimit: 0,
    // Phaser allein überschreitet das Standardlimit von 500 kB.
    chunkSizeWarningLimit: 2000,
  },
});
