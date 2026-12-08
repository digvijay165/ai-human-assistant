import React from 'react'
import { motion } from 'framer-motion'
import { User, Bot, Code, AlertTriangle, Volume2, Clock } from 'lucide-react'
import { useAppStore } from '../store/appStore'

export default function ChatMessage({ message, onRetry }) {
  const { userId } = useAppStore()
  
  // Get message type styling
  const getMessageStyle = () => {
    switch (message.role) {
      case 'user':
        return {
          bg: 'bg-blue-600/20',
          border: 'border-blue-500/30',
          text: 'text-white',
          icon: User,
          align: 'justify-end'
        }
      case 'assistant':
        return {
          bg: 'bg-purple-600/20',
          border: 'border-purple-500/30',
          text: 'text-white',
          icon: Bot,
          align: 'justify-start'
        }
      case 'system':
        return {
          bg: 'bg-gray-700/50',
          border: 'border-gray-600/30',
          text: 'text-gray-300',
          icon: Code,
          align: 'justify-center'
        }
      default:
        return {
          bg: 'bg-gray-700/50',
          border: 'border-gray-600/30',
          text: 'text-gray-300',
          icon: User,
          align: 'justify-start'
        }
    }
  }
  
  const style = getMessageStyle()
  
  // Format timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return ''
    
    const date = new Date(timestamp)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  
  // Get message type label
  const getMessageTypeLabel = () => {
    switch (message.type) {
      case 'voice':
        return 'Voice'
      case 'text':
        return 'Text'
      case 'task':
        return 'Task'
      case 'error':
        return 'Error'
      case 'listening':
        return 'Listening...'
      default:
        return ''
    }
  }
  
  // Render message content based on type
  const renderContent = () => {
    switch (message.type) {
      case 'listening':
        return (
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-white/50 rounded-full animate-pulse" />
            <span className="text-white/70">Listening...</span>
          </div>
        )
      
      case 'task':
        return (
          <div className="bg-white/5 rounded-lg p-3 whitespace-pre-wrap">
            {message.content}
            {message.data && (
              <div className="mt-2 text-sm text-gray-300">
                <pre className="whitespace-pre-wrap">{JSON.stringify(message.data, null, 2)}</pre>
              </div>
            )}
          </div>
        )
      
      case 'error':
        return (
          <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
            <div className="flex items-center space-x-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <span className="font-medium text-red-400">Error</span>
            </div>
            <p className="text-red-300">{message.content}</p>
            {onRetry && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onRetry}
                className="mt-3 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg text-sm transition-colors"
              >
                Retry
              </motion.button>
            )}
          </div>
        )
      
      default:
        return (
          <p className="whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )
    }
  }
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: message.role === 'user' ? 50 : -50 }}
      transition={{ duration: 0.3 }}
      className={`flex ${style.align} max-w-[80%]`}
    >
      <div 
        className={`flex items-start space-x-3 ${message.role === 'user' ? 'flex-row-reverse' : ''} ${style.bg} ${style.border} border rounded-xl p-4`}
      >
        {/* Avatar/Icon */}
        <div className={`flex-shrink-0 ${message.role === 'assistant' ? 'mt-1' : ''}`}>
          {message.role === 'user' ? (
            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
          ) : message.role === 'assistant' ? (
            <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
          ) : (
            <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
              <Code className="w-5 h-5 text-white" />
            </div>
          )}
        </div>
        
        {/* Message Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            {message.type && (
              <span className={`text-xs px-2 py-1 rounded-full ${
                message.type === 'voice' ? 'bg-blue-500/20 text-blue-300' :
                message.type === 'task' ? 'bg-green-500/20 text-green-300' :
                message.type === 'error' ? 'bg-red-500/20 text-red-300' :
                'bg-gray-500/20 text-gray-300'
              }`}>
                {getMessageTypeLabel()}
              </span>
            )}
            
            <span className="text-xs text-gray-400">
              {formatTime(message.timestamp)}
            </span>
          </div>
          
          <div className={style.text}>
            {renderContent()}
          </div>
        </div>
        
        {/* Voice indicator */}
        {message.type === 'voice' && (
          <div className="flex-shrink-0">
            <Volume2 className="w-5 h-5 text-gray-400" />
          </div>
        )}
      </div>
    </motion.div>
  )
}
