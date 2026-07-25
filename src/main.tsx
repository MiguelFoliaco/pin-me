import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Supports weights 400-700
import '@fontsource-variable/google-sans/wght.css';
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
