import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

import { autosave } from './stores/recovery-store'

const root = createRoot(document.getElementById('root')!)
root.render(<p role="status" className="p-4 text-fnf-muted">Checking local recovery…</p>)

// Bootstrap once outside React StrictMode. A failed read still opens the workspace.
void autosave.start().then(() => root.render(
  <StrictMode>
    <App />
  </StrictMode>,
))
