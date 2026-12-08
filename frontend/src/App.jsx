import React, { Suspense, lazy } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import HelpPage from './pages/HelpPage'
import Navbar from './components/Navbar'
import { LangProvider } from './lib/lang'

// The call page carries the 3D avatar (three.js); load it only when needed
const CallPage = lazy(() => import('./pages/CallPage'))

const Loading = () => (
  <div className="min-h-[60vh] flex items-center justify-center text-ink-muted" role="status">Loading…</div>
)

export default function App() {
  return (
    <LangProvider>
      <Router>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn-ink">
          Skip to content
        </a>
        <Navbar />
        <main id="main">
          <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/assistant" element={<CallPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/setup" element={<Navigate to="/help" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </main>
      </Router>
    </LangProvider>
  )
}
