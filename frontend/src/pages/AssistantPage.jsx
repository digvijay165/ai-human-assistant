import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Mic, MicOff, Volume2, VolumeX, Send, Loader2, 
  X, Check, Sparkles, User, Bot, Code, FileText,
  Video, VideoOff, LayoutDashboard, Play
} from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'

// Store
import { useAppStore } from '../store/appStore'

// Components
import Avatar from '../components/Avatar'
import WorkPanel from '../components/WorkPanel'

// Browser speech (no extra installs): Chrome/Edge support both.
const SpeechRecognitionImpl = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null

const ACTION_LABELS = {
  write_document: (a, r) => `📄 Saved document: ${r.saved || a.filename}`,
  read_document: (a) => `📖 Read ${a.filename}`,
  list_documents: () => '📁 Checked your documents',
  add_task: (a) => `✅ Added task: ${a.title}${a.due ? ` (due ${a.due})` : ''}`,
  list_tasks: () => '📋 Checked your to-do list',
  complete_task: (a, r) => `☑️ Completed: ${r.completed?.title || a.task}`,
  save_note: () => '📝 Saved note to notes.md',
  draft_email: (a) => `✉️ Email draft opened: ${a.subject}`,
  open_website: (a, r) => `🌐 Opened ${r.opened || a.url}`,
  web_search: (a) => `🔎 Searched: ${a.query}`,
  open_app: (a) => `🖥️ Opened ${a.name}`,
  get_datetime: () => '🕒 Checked the date'
}

const describeAction = ({ tool, args = {}, result = {} }) => {
  if (result.error) return `⚠️ ${tool}: ${result.error}`
  return (ACTION_LABELS[tool] || (() => `⚙️ ${tool}`))(args, result)
}
import ChatMessage from '../components/ChatMessage'
import TaskSuggestion from '../components/TaskSuggestion'

export default function AssistantPage() {
  const {
    conversationId,
    messages,
    addMessage,
    setConversationId,
    isListening,
    setListening,
    isSpeaking,
    setSpeaking,
    avatarExpression,
    setAvatarExpression,
    workspaceUrl,
    setWorkspaceUrl,
    currentTask,
    setCurrentTask,
    aiModel,
    sttModel,
    ttsVoice
  } = useAppStore()

  const [inputText, setInputText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [socket, setSocket] = useState(null)
  const [mediaRecorder, setMediaRecorder] = useState(null)
  const [audioChunks, setAudioChunks] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [videoStream, setVideoStream] = useState(null)
  const [showVideo, setShowVideo] = useState(false)
  const [panelRefresh, setPanelRefresh] = useState(0)
  const [voiceOn, setVoiceOn] = useState(true)
  const recognitionRef = useRef(null)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const videoRef = useRef(null)
  const messageHandlerRef = useRef(() => {})

  // Initialize WebSocket connection
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/ws/${uuidv4()}`
    
    const newSocket = new WebSocket(wsUrl)
    setSocket(newSocket)

    newSocket.onopen = () => {
      console.log('WebSocket connected')
    }

    newSocket.onmessage = (event) => {
      const data = JSON.parse(event.data)
      console.log('WebSocket message:', data)
      
      messageHandlerRef.current(data)
    }

    newSocket.onclose = () => {
      console.log('WebSocket disconnected')
    }

    newSocket.onerror = (error) => {
      console.error('WebSocket error:', error)
    }

    return () => {
      if (newSocket) newSocket.close()
    }
  }, [])

  // Initialize conversation
  useEffect(() => {
    if (!conversationId) {
      setConversationId(uuidv4())
    }
  }, [conversationId, setConversationId])

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Handle WebSocket messages
  const handleWebSocketMessage = (data) => {
    switch (data.type) {
      case 'stt_result':
        // Speech-to-text result
        if (data.text) {
          addMessage({
            id: uuidv4(),
            role: 'user',
            content: data.text,
            type: 'voice',
            timestamp: new Date().toISOString()
          })
          
          // Process with AI
          processWithAI(data.text)
        }
        break
        
      case 'ai_response':
        setIsLoading(false)
        // Show what the assistant actually did (tools it used)
        if (data.actions?.length) {
          addMessage({
            id: uuidv4(),
            role: 'system',
            content: data.actions.map(describeAction).join('\n'),
            type: 'task',
            timestamp: new Date().toISOString()
          })
          setPanelRefresh(n => n + 1)
        }
        // AI response
        if (data.response) {
          addMessage({
            id: uuidv4(),
            role: 'assistant',
            content: data.response,
            type: 'text',
            timestamp: new Date().toISOString()
          })
          
          // Send speech synthesis as a separate TTS request, not another chat message.
          speakText(data.response)
        }
        break
        
      case 'task_analysis':
        // Task analysis result
        if (data.data) {
          setSuggestions(data.data.steps || [])
          setShowSuggestions(true)
        }
        break
        
      case 'tts_result':
        // Text-to-speech result
        if (data.audio) {
          playAudio(data.audio)
        }
        break
        
      case 'avatar_frame':
        // Avatar animation frame
        if (data.frame) {
          const frame = JSON.parse(data.frame)
          if (frame.expression) {
            setAvatarExpression(frame.expression)
          }
        }
        break
        
      case 'task_result':
        // Task execution result
        if (data.data) {
          addMessage({
            id: uuidv4(),
            role: 'system',
            content: `Task completed: ${data.action}`,
            type: 'task',
            data: data.data,
            timestamp: new Date().toISOString()
          })
          
          if (data.data.screenshot) {
            setWorkspaceUrl(data.data.screenshot)
          }
        }
        break
        
      case 'error':
        setIsLoading(false)
        setSpeaking(false)
        setAvatarExpression('neutral')
        console.error('WebSocket error:', data.error)
        addMessage({
          id: uuidv4(),
          role: 'system',
          content: `Error: ${data.error}`,
          type: 'error',
          timestamp: new Date().toISOString()
        })
        break
    }
  }
  // WebSocket callbacks must use the latest React state, not the first render.
  messageHandlerRef.current = handleWebSocketMessage

  // Process text with AI
  const processWithAI = useCallback(async (text) => {
    if (isLoading) return
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      addMessage({ id: uuidv4(), role: 'system', content: 'Not connected to the backend. Check that both servers are running and refresh the page.', type: 'error', timestamp: new Date().toISOString() })
      return
    }

    setIsLoading(true)
    setShowSuggestions(false)
    
    try {
      const message = {
        type: 'work',
        text: text,
        conversation_id: conversationId
      }

      socket.send(JSON.stringify(message))
    } catch (error) {
      setIsLoading(false)
      console.error('Error sending message:', error)
      addMessage({
        id: uuidv4(),
        role: 'system',
        content: 'Error processing your request',
        type: 'error',
        timestamp: new Date().toISOString()
      })
    }
  }, [socket, conversationId, isLoading, addMessage])

  // Speak text using TTS
  const speakText = useCallback((text) => {
    if (!voiceOn || !window.speechSynthesis) return
    window.speechSynthesis.cancel()

    // Speak a short version: strip markdown and cap length so long documents aren't read aloud.
    const plain = text.replace(/[#*_`>|-]/g, ' ').replace(/\s+/g, ' ').trim()
    const spoken = plain.length > 400 ? plain.slice(0, 400).replace(/[^.!?]*$/, '') || plain.slice(0, 400) : plain
    const utterance = new SpeechSynthesisUtterance(spoken)
    const isHindi = /[ऀ-ॿ]/.test(text)
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN'
    const voice = window.speechSynthesis.getVoices().find(v => v.lang === utterance.lang)
    if (voice) utterance.voice = voice

    const finish = () => { setSpeaking(false); setAvatarExpression('neutral') }
    utterance.onend = finish
    utterance.onerror = finish
    setSpeaking(true)
    setAvatarExpression('speaking')
    window.speechSynthesis.speak(utterance)
  }, [voiceOn, setSpeaking, setAvatarExpression])

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    setAvatarExpression('neutral')
  }, [setSpeaking, setAvatarExpression])

  // Play audio from base64
  const playAudio = useCallback((audioBase64) => {
    try {
      const audio = new Audio(`data:audio/wav;base64,${audioBase64}`)
      const finish = () => { setSpeaking(false); setAvatarExpression('neutral') }
      audio.onended = finish
      audio.onerror = finish
      audio.play().catch((error) => { console.error('Error playing audio:', error); finish() })
    } catch (error) {
      console.error('Error playing audio:', error)
      setSpeaking(false)
      setAvatarExpression('neutral')
    }
  }, [setSpeaking, setAvatarExpression])

  // Analyze text for task suggestions
  const analyzeForTasks = useCallback(async (text) => {
    if (!socket) return
    
    try {
      const message = {
        type: 'text',
        text: text,
        conversation_id: conversationId,
        analyze_task: true
      }
      
      socket.send(JSON.stringify(message))
    } catch (error) {
      console.error('Error analyzing for tasks:', error)
    }
  }, [socket, conversationId])

  // Handle voice input
  // Send a message as the user (used by typing, voice and the work panel)
  const sendText = useCallback((text) => {
    const clean = (text || '').trim()
    if (!clean || isLoading) return
    addMessage({
      id: uuidv4(),
      role: 'user',
      content: clean,
      type: 'text',
      timestamp: new Date().toISOString()
    })
    processWithAI(clean)
  }, [isLoading, addMessage, processWithAI])
  const sendTextRef = useRef(sendText)
  sendTextRef.current = sendText

  const startListening = useCallback(() => {
    if (isListening) return
    stopSpeaking()
    if (!SpeechRecognitionImpl) {
      addMessage({
        id: uuidv4(),
        role: 'system',
        content: 'Voice input needs Chrome or Edge. You can type instead.',
        type: 'error',
        timestamp: new Date().toISOString()
      })
      return
    }

    const recognition = new SpeechRecognitionImpl()
    recognition.lang = 'en-IN' // Understands Indian English and Hinglish
    recognition.interimResults = true
    recognition.continuous = false
    recognitionRef.current = recognition

    let finalText = ''
    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript
        if (event.results[i].isFinal) finalText += t
        else interim += t
      }
      setInputText(finalText + interim)
    }
    recognition.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        addMessage({
          id: uuidv4(),
          role: 'system',
          content: event.error === 'not-allowed' ? 'Microphone permission was denied.' : `Voice error: ${event.error}`,
          type: 'error',
          timestamp: new Date().toISOString()
        })
      }
    }
    recognition.onend = () => {
      setListening(false)
      setAvatarExpression('neutral')
      recognitionRef.current = null
      if (finalText.trim()) {
        setInputText('')
        sendTextRef.current(finalText)
      }
    }

    recognition.start()
    setListening(true)
    setAvatarExpression('listening')
  }, [isListening, stopSpeaking, addMessage, setListening, setAvatarExpression])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
  }, [])

  // Handle text input submission
  const handleSubmit = useCallback((e) => {
    e.preventDefault()
    
    if (!inputText.trim() || isLoading) return
    sendText(inputText)
    setInputText('')
    inputRef.current?.focus()
  }, [inputText, isLoading, sendText])

  // Execute task
  const executeTask = useCallback((task) => {
    if (!socket) return
    
    setCurrentTask(task)
    setShowSuggestions(false)
    
    try {
      const message = {
        type: 'task',
        action: task.action,
        data: task.data,
        conversation_id: conversationId
      }
      
      socket.send(JSON.stringify(message))
      
      addMessage({
        id: uuidv4(),
        role: 'system',
        content: `Executing: ${task.description || task.action}`,
        type: 'task',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      console.error('Error executing task:', error)
    }
  }, [socket, conversationId, addMessage, setCurrentTask])

  // Toggle video
  const toggleVideo = useCallback(async () => {
    if (showVideo) {
      if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop())
        setVideoStream(null)
      }
      setShowVideo(false)
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: true,
          video: true
        })
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
        
        setVideoStream(stream)
        setShowVideo(true)
      } catch (error) {
        console.error('Error accessing camera:', error)
      }
    }
  }, [showVideo, videoStream])

  // New conversation
  const startNewConversation = useCallback(() => {
    stopSpeaking()
    if (conversationId) fetch(`/api/work/conversation/${conversationId}`, { method: 'DELETE' }).catch(() => {})
    setConversationId(uuidv4())
    useAppStore.getState().setMessages([])
    setWorkspaceUrl('')
    setCurrentTask(null)
    setShowSuggestions(false)
    setInputText('')
    inputRef.current?.focus()
  }, [conversationId, stopSpeaking, setConversationId, setWorkspaceUrl, setCurrentTask])

  // Example work tasks (click to fill the input)
  const exampleTasks = [
    { name: '✉️ Draft an email', description: 'Draft an email to my manager asking for a meeting on Monday to discuss the project status' },
    { name: '📄 Write a letter', description: 'Write a formal leave application for 2 days and save it as a Word document' },
    { name: '📋 Plan my day', description: 'Show my to-do list and suggest the order I should do them in' },
    { name: '✅ Add a task', description: 'Add a high priority task to submit the monthly report by Friday' },
    { name: '📊 Write a report', description: 'Write a one-page weekly status report template and save it as Weekly Report.docx' },
    { name: '📝 Meeting notes', description: 'Save these meeting notes: ' },
    { name: '🔎 Research', description: 'Search the web for ' },
    { name: '🌐 Open a site', description: 'Open gmail.com' }
  ]

  return (
    <div className="min-h-screen bg-gradient-dark pt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row items-center justify-between mb-8"
        >
          <div className="flex items-center space-x-4 mb-4 md:mb-0">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl cursor-pointer"
              onClick={startNewConversation}
            >
              <Bot className="w-8 h-8 text-white" />
            </motion.div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold gradient-text">
                AI Work Assistant
              </h1>
              <p className="text-gray-300 text-sm">
                Emails, documents, to-dos, notes, research — just ask
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { if (voiceOn) stopSpeaking(); setVoiceOn(!voiceOn) }}
              className={`p-3 rounded-xl transition-all duration-200 ${voiceOn ? 'bg-white/10 text-gray-300 hover:bg-white/20' : 'bg-red-500/20 text-red-400'}`}
              title={voiceOn ? 'Mute spoken replies' : 'Turn on spoken replies'}
            >
              {voiceOn ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleVideo}
              className={`p-3 rounded-xl transition-all duration-200 ${
                showVideo 
                  ? 'bg-red-500/20 text-red-400' 
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
              title={showVideo ? 'Turn off camera' : 'Turn on camera'}
            >
              {showVideo ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={startNewConversation}
              className="p-3 bg-white/10 hover:bg-white/20 text-gray-300 rounded-xl transition-all duration-200"
              title="New Conversation"
            >
              <Sparkles className="w-6 h-6" />
            </motion.button>
          </div>
        </motion.div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Side - AI Video Call */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="card p-6 h-full flex flex-col">
              {/* Video/Avatar Section */}
              <div className="flex-1 flex flex-col items-center justify-center mb-6">
                {/* Video Feed (if enabled) */}
                <AnimatePresence>
                  {showVideo && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="relative w-full h-64 rounded-xl overflow-hidden mb-4"
                    >
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded-lg text-sm">
                        Your Camera
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {/* AI Avatar */}
                <motion.div
                  className="relative w-full flex justify-center"
                  animate={{ 
                    y: isSpeaking ? [0, -5, 0] : 0,
                    scale: isSpeaking ? [1, 1.02, 1] : 1
                  }}
                  transition={{ duration: 0.5 }}
                >
                  <Avatar 
                    expression={avatarExpression} 
                    isSpeaking={isSpeaking} 
                    isListening={isListening}
                    size="large"
                  />
                </motion.div>
                
                {/* Status */}
                <motion.div
                  className="mt-4 text-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  <p className="text-gray-300">
                    {isListening ? 'Listening...' : 
                     isSpeaking ? 'Speaking...' : 
                     currentTask ? `Working on: ${currentTask.name}` : 
                     'Ready to help'}
                  </p>
                </motion.div>
              </div>

              {/* Voice Controls */}
              <div className="flex items-center justify-center space-x-4">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={isListening ? stopListening : startListening}
                  disabled={isLoading}
                  className={`p-4 rounded-xl transition-all duration-200 ${
                    isListening 
                      ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' 
                      : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg hover:shadow-blue-500/20'
                  }`}
                  title={isListening ? 'Stop Listening' : 'Start Listening'}
                >
                  {isListening ? (
                    <MicOff className="w-8 h-8" />
                  ) : (
                    <Mic className="w-8 h-8" />
                  )}
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => inputRef.current?.focus()}
                  disabled={isSpeaking || isListening}
                  className="p-4 bg-white/10 hover:bg-white/20 text-gray-300 rounded-xl transition-all duration-200"
                  title="Type instead"
                >
                  <User className="w-8 h-8" />
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={startNewConversation}
                  className="p-4 bg-white/10 hover:bg-white/20 text-gray-300 rounded-xl transition-all duration-200"
                  title="New Conversation"
                >
                  <X className="w-8 h-8" />
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* Right Side - Live Workspace */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <div className="card p-6 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">
                  My Work
                </h2>
                <div className="flex items-center space-x-2">
                  <span className={`w-3 h-3 rounded-full ${isLoading ? 'bg-yellow-400 animate-pulse' : 'bg-green-500'}`} />
                  <span className="text-sm text-gray-400">{isLoading ? 'Working…' : 'Ready'}</span>
                </div>
              </div>

              {/* Work panel: to-do list + documents */}
              <div className="h-72 bg-gray-900 rounded-xl overflow-hidden mb-4">
                <WorkPanel
                  refreshKey={panelRefresh}
                  onAsk={sendText}
                  onUploaded={(name) => sendText(`I uploaded ${name}. Summarise it and list the key points.`)}
                />
              </div>
              
              {/* Task Info */}
              <AnimatePresence>
                {currentTask && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="bg-white/5 border border-white/10 rounded-lg p-4 mb-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-blue-500/20 rounded-lg">
                          <Code className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white">{currentTask.name}</p>
                          <p className="text-sm text-gray-400">{currentTask.description}</p>
                        </div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setCurrentTask(null)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <X className="w-5 h-5 text-gray-400" />
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Chat Area */}
              <div className="h-[28rem] overflow-y-auto mb-4 pr-1">
                <div className="space-y-4">
                  <AnimatePresence>
                    {messages.length === 0 ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-8"
                      >
                        <motion.div
                          className="w-16 h-16 bg-white/5 rounded-full mx-auto mb-4 flex items-center justify-center"
                          animate={{ scale: [1, 1.1, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        >
                          <Bot className="w-8 h-8 text-gray-400" />
                        </motion.div>
                        <p className="text-gray-400">
                          Start a conversation by speaking or typing
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2 justify-center">
                          {exampleTasks.map((task, index) => (
                            <motion.button
                              key={index}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                setInputText(task.description)
                                inputRef.current?.focus()
                              }}
                              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 rounded-lg text-sm transition-colors"
                            >
                              {task.name}
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    ) : (
                      messages.map((message) => (
                        <ChatMessage 
                          key={message.id} 
                          message={message} 
                          onRetry={() => processWithAI(message.content)}
                        />
                      ))
                    )}
                  </AnimatePresence>
                  
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* Task Suggestions */}
              <AnimatePresence>
                {showSuggestions && suggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="mb-4"
                  >
                    <p className="text-sm text-gray-400 mb-2">Suggested Actions:</p>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map((suggestion, index) => (
                        <TaskSuggestion
                          key={index}
                          task={suggestion}
                          onClick={() => executeTask({
                            action: 'execute',
                            name: suggestion,
                            description: suggestion
                          })}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Input Area */}
              <form onSubmit={handleSubmit} className="flex items-center space-x-4">
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={isLoading ? "Working on it..." : isListening ? "Listening..." : "Ask me to write, plan, summarise, search..."}
                    disabled={isLoading || isListening}
                    className="input-field pr-12"
                  />
                  {inputText && !isLoading && (
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      type="button"
                      onClick={() => setInputText('')}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </motion.button>
                  )}
                </div>
                
                <motion.button
                  type="submit"
                  disabled={!inputText.trim() || isLoading || isListening}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`p-4 rounded-xl transition-all duration-200 ${
                    inputText.trim() && !isLoading && !isListening
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                      : 'bg-white/10 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <Send className="w-6 h-6" />
                  )}
                </motion.button>
              </form>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
