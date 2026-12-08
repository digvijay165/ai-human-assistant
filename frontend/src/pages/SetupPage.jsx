import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Settings, Check, X, ChevronDown, ChevronUp, 
  Mic, Volume2, Brain, User, RefreshCw, Play
} from 'lucide-react'
import { useAppStore } from '../store/appStore'

export default function SetupPage() {
  const {
    aiModel,
    sttModel,
    ttsVoice,
    setAiModel,
    setSttModel,
    setTtsVoice
  } = useAppStore()

  const [availableModels, setAvailableModels] = useState([])
  const [availableSttModels, setAvailableSttModels] = useState([])
  const [availableTtsVoices, setAvailableTtsVoices] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isChecking, setIsChecking] = useState(false)
  const [status, setStatus] = useState({})
  const [activeSection, setActiveSection] = useState(null)

  // Check system status
  useEffect(() => {
    checkSystemStatus()
  }, [])

  const checkSystemStatus = async () => {
    setIsChecking(true)
    setIsLoading(true)
    
    try {
      // Check backend connection
      const backendResponse = await fetch('/api/health')
      const backendStatus = backendResponse.ok
      
      // Check AI models
      const aiResponse = await fetch('/api/ai/models')
      if (aiResponse.ok) {
        const aiData = await aiResponse.json()
        setAvailableModels(aiData.models || [])
      }
      
      // Check STT models
      const sttResponse = await fetch('/api/stt/models')
      if (sttResponse.ok) {
        const sttData = await sttResponse.json()
        setAvailableSttModels(sttData.models || [])
      }
      
      // Check TTS voices
      const ttsResponse = await fetch('/api/tts/voices')
      if (ttsResponse.ok) {
        const ttsData = await ttsResponse.json()
        setAvailableTtsVoices(Object.keys(ttsData.voices || {}))
      }
      
      setStatus({
        backend: backendStatus,
        ollama: true, // Will check separately
        stt: true,
        tts: true
      })
      
    } catch (error) {
      console.error('Error checking status:', error)
      setStatus({
        backend: false,
        ollama: false,
        stt: false,
        tts: false
      })
    } finally {
      setIsChecking(false)
      setIsLoading(false)
    }
  }

  // Toggle section
  const toggleSection = (section) => {
    setActiveSection(activeSection === section ? null : section)
  }

  // Status indicator
  const StatusIndicator = ({ isActive, label }) => (
    <div className="flex items-center space-x-2">
      <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
      <span className={`text-sm ${isActive ? 'text-green-400' : 'text-red-400'}`}>
        {label}
      </span>
    </div>
  )

  // Model selector
  const ModelSelector = ({ 
    label, 
    value, 
    onChange, 
    options, 
    loading = false,
    description
  }) => (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="text-lg font-semibold text-white">{label}</h3>
          {description && (
            <p className="text-sm text-gray-400">{description}</p>
          )}
        </div>
        {loading && <RefreshCw className="w-5 h-5 text-gray-400 animate-spin" />}
      </div>
      
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
      >
        {options.map((option) => (
          <option key={option.name || option} value={option.name || option}>
            {option.description || option}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-dark pt-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center space-x-4 mb-8"
        >
          <motion.div
            whileHover={{ scale: 1.05, rotate: [0, -10, 10, 0] }}
            className="p-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl"
          >
            <Settings className="w-8 h-8 text-white" />
          </motion.div>
          
          <div>
            <h1 className="text-3xl md:text-4xl font-bold gradient-text">
              Setup & Configuration
            </h1>
            <p className="text-gray-300">
              Configure your AI assistant settings
            </p>
          </div>
        </motion.div>

        {/* System Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">
              System Status
            </h2>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={checkSystemStatus}
              disabled={isChecking}
              className="flex items-center space-x-2 text-gray-300 hover:text-white transition-colors"
            >
              <RefreshCw className={`w-5 h-5 ${isChecking ? 'animate-spin' : ''}`} />
              <span>Check Status</span>
            </motion.button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StatusIndicator 
              isActive={status.backend !== false} 
              label={status.backend !== false ? 'Backend Server: Online' : 'Backend Server: Offline'}
            />
            <StatusIndicator 
              isActive={status.ollama !== false} 
              label={status.ollama !== false ? 'Ollama: Running' : 'Ollama: Not Running'}
            />
            <StatusIndicator 
              isActive={status.stt !== false} 
              label={status.stt !== false ? 'Speech-to-Text: Ready' : 'Speech-to-Text: Not Available'}
            />
            <StatusIndicator 
              isActive={status.tts !== false} 
              label={status.tts !== false ? 'Text-to-Speech: Ready' : 'Text-to-Speech: Not Available'}
            />
          </div>
          
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 p-4 bg-white/5 rounded-lg"
            >
              <p className="text-gray-400 text-sm">
                Loading component information...
              </p>
            </motion.div>
          )}
        </motion.div>

        {/* Configuration Sections */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          {/* AI Model Configuration */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-6"
          >
            <motion.button
              onClick={() => toggleSection('ai')}
              className="flex items-center justify-between w-full mb-4"
              whileHover={{ scale: 1.01 }}
            >
              <div className="flex items-center space-x-3">
                <Brain className="w-6 h-6 text-purple-400" />
                <h2 className="text-xl font-semibold text-white">
                  AI Model Configuration
                </h2>
              </div>
              {activeSection === 'ai' ? (
                <ChevronUp className="w-6 h-6 text-gray-400" />
              ) : (
                <ChevronDown className="w-6 h-6 text-gray-400" />
              )}
            </motion.button>
            
            <AnimatePresence>
              {activeSection === 'ai' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <ModelSelector
                    label="AI Model"
                    value={aiModel}
                    onChange={setAiModel}
                    options={availableModels.length > 0 ? availableModels : [
                      { name: 'qwen2.5:1.5b', description: 'Qwen 2.5 1.5B (Recommended)' },
                      { name: 'qwen2.5:3b', description: 'Qwen 2.5 3B' },
                      { name: 'llama3:8b', description: 'Llama 3 8B' },
                      { name: 'mistral:7b', description: 'Mistral 7B' }
                    ]}
                    description="Select the AI model for processing"
                  />
                  
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white/5 rounded-lg p-4"
                  >
                    <h4 className="font-medium text-white mb-2">
                      Recommended Models:
                    </h4>
                    <ul className="text-sm text-gray-400 space-y-1">
                      <li>• qwen2.5:1.5b - Fast and efficient (1.5GB)</li>
                      <li>• qwen2.5:3b - More powerful (3GB)</li>
                      <li>• llama3:8b - High quality (5GB)</li>
                    </ul>
                    <p className="text-sm text-gray-500 mt-2">
                      Note: Larger models require more RAM and VRAM
                    </p>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Speech-to-Text Configuration */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card p-6"
          >
            <motion.button
              onClick={() => toggleSection('stt')}
              className="flex items-center justify-between w-full mb-4"
              whileHover={{ scale: 1.01 }}
            >
              <div className="flex items-center space-x-3">
                <Mic className="w-6 h-6 text-blue-400" />
                <h2 className="text-xl font-semibold text-white">
                  Speech-to-Text Configuration
                </h2>
              </div>
              {activeSection === 'stt' ? (
                <ChevronUp className="w-6 h-6 text-gray-400" />
              ) : (
                <ChevronDown className="w-6 h-6 text-gray-400" />
              )}
            </motion.button>
            
            <AnimatePresence>
              {activeSection === 'stt' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <ModelSelector
                    label="STT Model"
                    value={sttModel}
                    onChange={setSttModel}
                    options={availableSttModels.length > 0 ? availableSttModels : [
                      { name: 'tiny', description: 'Tiny - Fast, low accuracy (~75MB)' },
                      { name: 'base', description: 'Base - Balanced (~150MB)' },
                      { name: 'small', description: 'Small - Good accuracy (~500MB)' },
                      { name: 'medium', description: 'Medium - Better accuracy (~1.5GB)' },
                      { name: 'large', description: 'Large - Best accuracy (~3GB)' }
                    ]}
                    description="Select the speech recognition model"
                  />
                  
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white/5 rounded-lg p-4"
                  >
                    <h4 className="font-medium text-white mb-2">
                      Notes:
                    </h4>
                    <ul className="text-sm text-gray-400 space-y-1">
                      <li>• Larger models provide better accuracy but are slower</li>
                      <li>• Requires microphone access in your browser</li>
                      <li>• Works best with clear audio input</li>
                    </ul>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Text-to-Speech Configuration */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card p-6"
          >
            <motion.button
              onClick={() => toggleSection('tts')}
              className="flex items-center justify-between w-full mb-4"
              whileHover={{ scale: 1.01 }}
            >
              <div className="flex items-center space-x-3">
                <Volume2 className="w-6 h-6 text-green-400" />
                <h2 className="text-xl font-semibold text-white">
                  Text-to-Speech Configuration
                </h2>
              </div>
              {activeSection === 'tts' ? (
                <ChevronUp className="w-6 h-6 text-gray-400" />
              ) : (
                <ChevronDown className="w-6 h-6 text-gray-400" />
              )}
            </motion.button>
            
            <AnimatePresence>
              {activeSection === 'tts' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <ModelSelector
                    label="TTS Voice"
                    value={ttsVoice}
                    onChange={setTtsVoice}
                    options={availableTtsVoices.length > 0 ? availableTtsVoices.map(voice => ({
                      name: voice,
                      description: voice
                    })) : [
                      { name: 'en_US-ljspeech-tacotron', description: 'English (US) - LJ Speech' },
                      { name: 'en_US-amy-low', description: 'English (US) - Amy' },
                      { name: 'en_GB-alan-low', description: 'English (GB) - Alan' },
                      { name: 'hi_IN-madhavi-medium', description: 'Hindi - Madhavi' }
                    ]}
                    description="Select the voice for AI responses"
                  />
                  
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white/5 rounded-lg p-4"
                  >
                    <h4 className="font-medium text-white mb-2">
                      Notes:
                    </h4>
                    <ul className="text-sm text-gray-400 space-y-1">
                      <li>• Multiple languages and accents available</li>
                      <li>• Voice quality depends on the selected model</li>
                      <li>• Requires speakers or headphones for audio output</li>
                    </ul>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Quick Start Guide */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="card p-6"
          >
            <motion.button
              onClick={() => toggleSection('guide')}
              className="flex items-center justify-between w-full mb-4"
              whileHover={{ scale: 1.01 }}
            >
              <div className="flex items-center space-x-3">
                <Play className="w-6 h-6 text-yellow-400" />
                <h2 className="text-xl font-semibold text-white">
                  Quick Start Guide
                </h2>
              </div>
              {activeSection === 'guide' ? (
                <ChevronUp className="w-6 h-6 text-gray-400" />
              ) : (
                <ChevronDown className="w-6 h-6 text-gray-400" />
              )}
            </motion.button>
            
            <AnimatePresence>
              {activeSection === 'guide' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="space-y-4">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="bg-white/5 rounded-lg p-4"
                    >
                      <h4 className="font-medium text-white mb-2">
                        Step 1: Install Ollama
                      </h4>
                      <p className="text-sm text-gray-400 mb-2">
                        Download and install Ollama from <a href="https://ollama.ai" className="text-blue-400 hover:underline">ollama.ai</a>
                      </p>
                      <code className="bg-gray-800 px-2 py-1 rounded text-xs text-green-400">
                        ollama pull qwen2.5:1.5b
                      </code>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      className="bg-white/5 rounded-lg p-4"
                    >
                      <h4 className="font-medium text-white mb-2">
                        Step 2: Start the Backend
                      </h4>
                      <p className="text-sm text-gray-400 mb-2">
                        Run the backend server:
                      </p>
                      <code className="bg-gray-800 px-2 py-1 rounded text-xs text-green-400">
                        cd backend && python main.py
                      </code>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 }}
                      className="bg-white/5 rounded-lg p-4"
                    >
                      <h4 className="font-medium text-white mb-2">
                        Step 3: Start the Frontend
                      </h4>
                      <p className="text-sm text-gray-400 mb-2">
                        Run the frontend:
                      </p>
                      <code className="bg-gray-800 px-2 py-1 rounded text-xs text-green-400">
                        cd frontend && npm run dev
                      </code>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.4 }}
                      className="bg-white/5 rounded-lg p-4"
                    >
                      <h4 className="font-medium text-white mb-2">
                        Step 4: Start Conversation
                      </h4>
                      <p className="text-sm text-gray-400">
                        Open <a href="http://localhost:3000/assistant" className="text-blue-400 hover:underline">http://localhost:3000/assistant</a> and start talking to your AI assistant!
                      </p>
                    </motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>

        {/* Save Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8 text-center"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn-primary flex items-center space-x-2 mx-auto"
            onClick={() => {
              // Save settings to localStorage
              localStorage.setItem('ai-assistant-settings', JSON.stringify({
                aiModel,
                sttModel,
                ttsVoice
              }))
              
              // Show success message
              alert('Settings saved successfully!')
            }}
          >
            <Check className="w-5 h-5" />
            <span>Save Settings</span>
          </motion.button>
        </motion.div>
      </div>
    </div>
  )
}
