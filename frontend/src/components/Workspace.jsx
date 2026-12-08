import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Globe, Loader2, X, RefreshCw, ExternalLink } from 'lucide-react'

export default function Workspace({ url }) {
  const [iframeUrl, setIframeUrl] = useState(url)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const iframeRef = useRef(null)

  // Update iframe URL when prop changes
  useEffect(() => {
    if (url) {
      setIsLoading(true)
      setError(null)
      setIframeUrl(url)
      
      // Reset loading state after a delay
      const timer = setTimeout(() => {
        setIsLoading(false)
      }, 2000)
      
      return () => clearTimeout(timer)
    }
  }, [url])

  // Handle iframe load
  const handleLoad = () => {
    setIsLoading(false)
    setError(null)
  }

  // Handle iframe error
  const handleError = () => {
    setIsLoading(false)
    setError('Failed to load content')
  }

  // Refresh iframe
  const refresh = () => {
    setIsLoading(true)
    setError(null)
    if (iframeRef.current) {
      iframeRef.current.src = iframeUrl
    }
  }

  // Default content when no URL
  const renderDefaultContent = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full h-full flex flex-col items-center justify-center text-center p-8"
    >
      <motion.div
        className="w-20 h-20 bg-white/5 rounded-full mb-6 flex items-center justify-center"
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Globe className="w-10 h-10 text-gray-400" />
      </motion.div>
      
      <h3 className="text-2xl font-semibold gradient-text mb-2">
        Live Workspace
      </h3>
      
      <p className="text-gray-400 mb-6 max-w-md">
        The AI will perform tasks here, such as opening websites, 
        filling forms, and preparing documents.
      </p>
      
      <p className="text-gray-500 text-sm">
        Try asking: "File a police complaint" or "Open a website"
      </p>
    </motion.div>
  )

  // Loading state
  const renderLoading = () => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full h-full flex flex-col items-center justify-center"
    >
      <motion.div
        className="w-12 h-12 border-4 border-blue-500/30 rounded-full mb-4"
        style={{ borderTopColor: '#3b82f6' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
      <p className="text-gray-400">Loading workspace...</p>
    </motion.div>
  )

  // Error state
  const renderError = () => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full h-full flex flex-col items-center justify-center p-8"
    >
      <motion.div
        className="w-16 h-16 bg-red-500/20 rounded-full mb-4 flex items-center justify-center"
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      >
        <X className="w-8 h-8 text-red-400" />
      </motion.div>
      
      <h3 className="text-xl font-semibold text-red-400 mb-2">
        Error Loading Content
      </h3>
      
      <p className="text-gray-400 mb-4">{error}</p>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={refresh}
        className="flex items-center space-x-2 text-blue-400 hover:text-blue-300 transition-colors"
      >
        <RefreshCw className="w-5 h-5" />
        <span>Retry</span>
      </motion.button>
    </motion.div>
  )

  // Iframe content
  const renderIframe = () => (
    <iframe
      ref={iframeRef}
      src={iframeUrl}
      className="w-full h-full border-0"
      sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
      onLoad={handleLoad}
      onError={handleError}
      allow="accelerometer; camera; microphone; geolocation"
    />
  )

  return (
    <div className="w-full h-full bg-gray-800 rounded-lg overflow-hidden relative">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 bg-black/50 backdrop-blur-sm p-3 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {iframeUrl ? (
              <>
                <Globe className="w-5 h-5 text-gray-400" />
                <span className="text-sm text-white truncate max-w-xs">
                  {iframeUrl}
                </span>
              </>
            ) : (
              <span className="text-sm text-gray-400">No content</span>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {iframeUrl && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={refresh}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4 text-gray-400" />
              </motion.button>
            )}
            
            {iframeUrl && (
              <motion.a
                href={iframeUrl}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                title="Open in new tab"
              >
                <ExternalLink className="w-4 h-4 text-gray-400" />
              </motion.a>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="pt-12 h-full">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {renderLoading()}
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {renderError()}
            </motion.div>
          ) : iframeUrl ? (
            <motion.div
              key="iframe"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {renderIframe()}
            </motion.div>
          ) : (
            <motion.div
              key="default"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {renderDefaultContent()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
