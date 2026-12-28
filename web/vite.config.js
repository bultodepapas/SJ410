import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// La carpeta privada y los originales de Drive quedan fuera del servidor de desarrollo.
export default defineConfig({
  server: {
    fs: {
      strict: true,
      allow: ['./', '../node_modules'].map(path => fileURLToPath(new URL(path, import.meta.url))),
    },
  },
})
