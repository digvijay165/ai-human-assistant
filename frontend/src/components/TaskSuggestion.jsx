import React from 'react'
import { motion } from 'framer-motion'
import { Play, Sparkles } from 'lucide-react'

export default function TaskSuggestion({ task, onClick }) {
  return (
    <motion.button
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="flex items-center space-x-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 px-4 py-2 rounded-lg transition-all duration-200 group"
    >
      <motion.div
        className="p-1.5 bg-blue-500/20 rounded-lg group-hover:bg-blue-500/30 transition-colors"
        whileHover={{ scale: 1.1 }}
      >
        <Play className="w-4 h-4 text-blue-400" />
      </motion.div>
      
      <span className="text-sm font-medium">
        {typeof task === 'string' ? task : task.name || task.description || 'Action'}
      </span>
      
      <motion.div
        className="opacity-0 group-hover:opacity-100"
        initial={{ x: -10, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <Sparkles className="w-4 h-4 text-yellow-400" />
      </motion.div>
    </motion.button>
  )
}
