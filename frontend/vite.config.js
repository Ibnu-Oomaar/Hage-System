import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'



// https://vite.dev/config/
export default defineConfig({
  // The backend's CORS policy allows http://localhost:5173 unless CLIENT_URL says otherwise.
  server: { port: 5173, strictPort: true },
  build: {
    // The libraries change far less often than the app, so browsers can keep their file.
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'vendor', test: /node_modules/ }] } } },
  },
  plugins: [
    react(),
     tailwindcss(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
