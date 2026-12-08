import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { v4 as uuidv4 } from 'uuid'

// Pages
import HomePage from './pages/HomePage'
import AssistantPage from './pages/AssistantPage'
import CallPage from './pages/CallPage'
import SetupPage from './pages/SetupPage'

// Components
import Navbar from './components/Navbar'
import LoadingScreen from './components/LoadingScreen'

// Store
import { useAppStore } from './store/appStore'

function App() {
  const [isLoading, setIsLoading] = useState(true)
  const { setUserId, setSessionId } = useAppStore()

  useEffect(() => {
    // Initialize app
    const userId = localStorage.getItem('ai-assistant-user-id') || uuidv4()
    const sessionId = uuidv4()
    
    setUserId(userId)
    setSessionId(sessionId)
    localStorage.setItem('ai-assistant-user-id', userId)
    
    // Simulate loading
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 2000)
    
    return () => clearTimeout(timer)
  }, [setUserId, setSessionId])

  if (isLoading) {
    return <LoadingScreen />
  }

  return (
    <Router>
      <div className="min-h-screen bg-gradient-dark">
        <AnimatePresence mode="wait">
          <motion.div
            key="app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Navbar />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/assistant" element={<CallPage />} />
              <Route path="/classic" element={<AssistantPage />} />
              <Route path="/setup" element={<SetupPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </div>
    </Router>
  )
}

export default App
