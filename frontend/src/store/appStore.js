import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'

export const useAppStore = create((set, get) => ({
  // User info
  userId: null,
  sessionId: null,
  
  // Connection status
  isConnected: false,
  connectionError: null,
  
  // AI settings
  aiModel: 'qwen2.5:3b',
  sttModel: 'small',
  ttsVoice: 'en_US-ljspeech-tacotron',
  
  // Conversation
  conversationId: null,
  messages: [],
  currentTask: null,
  
  // UI state
  isListening: false,
  isSpeaking: false,
  avatarExpression: 'neutral',
  workspaceUrl: '',
  
  // Actions
  setUserId: (userId) => set({ userId }),
  setSessionId: (sessionId) => set({ sessionId }),
  
  setConnected: (isConnected) => set({ isConnected }),
  setConnectionError: (error) => set({ connectionError: error }),
  
  setAiModel: (model) => set({ aiModel: model }),
  setSttModel: (model) => set({ sttModel: model }),
  setTtsVoice: (voice) => set({ ttsVoice: voice }),
  
  setConversationId: (id) => set({ conversationId: id || uuidv4() }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message]
  })),
  setCurrentTask: (task) => set({ currentTask: task }),
  
  setListening: (isListening) => set({ isListening }),
  setSpeaking: (isSpeaking) => set({ isSpeaking }),
  setAvatarExpression: (expression) => set({ avatarExpression: expression }),
  setWorkspaceUrl: (url) => set({ workspaceUrl: url }),
  
  // Reset
  resetConversation: () => set({
    conversationId: null,
    messages: [],
    currentTask: null
  }),
  
  // Clear all
  clearAll: () => set({
    userId: null,
    sessionId: null,
    isConnected: false,
    connectionError: null,
    conversationId: null,
    messages: [],
    currentTask: null,
    isListening: false,
    isSpeaking: false,
    workspaceUrl: ''
  })
}))

export const useSocketStore = create((set) => ({
  socket: null,
  isConnected: false,
  
  setSocket: (socket) => set({ socket }),
  setConnected: (isConnected) => set({ isConnected }),
  
  connect: (url) => {
    const socket = new WebSocket(url)
    set({ socket, isConnected: false })
    return socket
  },
  
  disconnect: () => {
    const { socket } = get()
    if (socket) {
      socket.close()
    }
    set({ socket: null, isConnected: false })
  }
}))
