import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Vercel marca con VERCEL_ENV si construye el sitio real ('production') o una vista previa ('preview').
// Toda vista previa usa la base de pruebas (.env.pruebas): un PR nunca toca los datos reales.
const vistaPrevia = process.env.VERCEL_ENV !== undefined && process.env.VERCEL_ENV !== 'production'

export default defineConfig({
  ...(vistaPrevia && { mode: 'pruebas' }),
  plugins: [react(), tailwindcss()],
})
