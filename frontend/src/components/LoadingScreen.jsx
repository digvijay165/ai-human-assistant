import React from 'react'
import { motion } from 'framer-motion'
import { Bot, Loader2, Sparkles } from 'lucide-react'

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-gradient-dark flex items-center justify-center z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.5 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="text-center"
      >
        {/* Loading animation */}
        <motion.div
          className="relative mb-8"
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        >
          <motion.div
            className="absolute inset-0 border-4 border-blue-500/30 rounded-full"
            style={{ borderTopColor: '#3b82f6' }}
          />
          <motion.div
            className="absolute inset-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center"
            whileHover={{ scale: 1.1 }}
          >
            <Bot className="w-12 h-12 text-white" />
          </motion.div>
          <motion.div
            className="absolute -top-2 -right-2 text-blue-400"
            animate={{ 
              scale: [1, 1.5, 1], 
              opacity: [1, 0.5, 1] 
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles className="w-6 h-6" />
          </motion.div>
        </motion.div>

        {/* Loading text */}
        <motion.h1
          className="text-4xl md:text-5xl font-bold mb-4 gradient-text"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          AI Work Assistant
        </motion.h1>

        <motion.p
          className="text-gray-300 text-lg mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          Initializing your AI assistant...
        </motion.p>

        {/* Loading bar */}
        <motion.div
          className="w-64 h-1 bg-white/10 rounded-full mx-auto overflow-hidden"
          initial={{ width: 0 }}
          animate={{ width: 256 }}
          transition={{ delay: 0.8, duration: 1.5 }}
        >
          <motion.div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ delay: 0.8, duration: 1.5 }}
          />
        </motion.div>

        <motion.p
          className="text-gray-400 text-sm mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.3 }}
        >
          <Loader2 className="w-4 h-4 inline-block mr-2 animate-spin" />
          Loading components...
        </motion.p>
      </motion.div>
    </div>
  )
}
