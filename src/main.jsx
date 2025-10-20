import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AudioToTextPage from './AudioToTextPage.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AudioToTextPage />
  </StrictMode>,
)
