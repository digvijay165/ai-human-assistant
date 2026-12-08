import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

// Avatar SVG component
const AvatarSVG = ({ expression, isSpeaking, isListening, size = 'medium' }) => {
  const sizes = {
    small: 80,
    medium: 120,
    large: 180
  }
  
  const width = sizes[size] || 120
  const height = sizes[size] || 120
  
  // Expression configurations
  const expressions = {
    neutral: {
      mouth: { d: 'M30,70 Q50,80 70,70', curve: 0 },
      eyes: { left: 'M25,40 Q30,35 35,40 Q30,45 25,40', right: 'M65,40 Q70,35 75,40 Q70,45 65,40' },
      eyebrows: { left: 'M20,30 Q30,25 40,30', right: 'M60,30 Q70,25 80,30' }
    },
    happy: {
      mouth: { d: 'M30,70 Q50,60 70,70', curve: -10 },
      eyes: { left: 'M25,40 Q30,35 35,40 Q30,45 25,40', right: 'M65,40 Q70,35 75,40 Q70,45 65,40' },
      eyebrows: { left: 'M20,28 Q30,20 40,28', right: 'M60,28 Q70,20 80,28' }
    },
    sad: {
      mouth: { d: 'M30,70 Q50,85 70,70', curve: 15 },
      eyes: { left: 'M25,40 Q30,35 35,40 Q30,45 25,40', right: 'M65,40 Q70,35 75,40 Q70,45 65,40' },
      eyebrows: { left: 'M20,32 Q30,38 40,32', right: 'M60,32 Q70,38 80,32' }
    },
    angry: {
      mouth: { d: 'M30,70 Q50,75 70,70', curve: 5 },
      eyes: { left: 'M25,40 Q30,38 35,40 Q30,42 25,40', right: 'M65,40 Q70,38 75,40 Q70,42 65,40' },
      eyebrows: { left: 'M20,28 Q30,20 40,28', right: 'M60,28 Q70,20 80,28' }
    },
    surprised: {
      mouth: { d: 'M30,70 Q50,50 70,70', curve: -20 },
      eyes: { left: 'M25,40 Q30,30 35,40 Q30,50 25,40', right: 'M65,40 Q70,30 75,40 Q70,50 65,40' },
      eyebrows: { left: 'M20,25 Q30,15 40,25', right: 'M60,25 Q70,15 80,25' }
    },
    thinking: {
      mouth: { d: 'M30,70 Q50,72 70,70', curve: 2 },
      eyes: { left: 'M25,40 Q30,35 35,40 Q30,45 25,40', right: 'M65,40 Q70,35 75,40 Q70,45 65,40' },
      eyebrows: { left: 'M20,30 Q30,28 40,30', right: 'M60,30 Q70,28 80,30' }
    },
    listening: {
      mouth: { d: 'M30,70 Q50,72 70,70', curve: 2 },
      eyes: { left: 'M25,40 Q30,35 35,40 Q30,45 25,40', right: 'M65,40 Q70,35 75,40 Q70,45 65,40' },
      eyebrows: { left: 'M20,30 Q30,25 40,30', right: 'M60,30 Q70,25 80,30' }
    },
    speaking: {
      mouth: { d: 'M30,70 Q50,65 70,70', curve: -5 },
      eyes: { left: 'M25,40 Q30,35 35,40 Q30,45 25,40', right: 'M65,40 Q70,35 75,40 Q70,45 65,40' },
      eyebrows: { left: 'M20,30 Q30,28 40,30', right: 'M60,30 Q70,28 80,30' }
    }
  }
  
  const currentExpression = expressions[expression] || expressions.neutral
  
  // Calculate mouth animation based on speaking state
  const mouthPath = isSpeaking 
    ? { d: 'M30,70 Q50,55 70,70' } // More open when speaking
    : currentExpression.mouth
  
  // Calculate eye animation based on listening state
  const eyeScale = isListening ? 1.1 : 1
  
  return (
    <svg 
      width={width} 
      height={height} 
      viewBox="0 0 100 100"
      className="drop-shadow-lg"
    >
      {/* Head */}
      <ellipse cx="50" cy="50" rx="45" ry="50" fill="#f3e5f5" />
      
      {/* Hair */}
      <path 
        d="M10,20 Q50,5 90,20 Q95,40 90,60 Q85,80 50,85 Q15,80 10,60 Q5,40 10,20 Z" 
        fill="#4a148c" 
      />
      
      {/* Eyes */}
      <g transform={`scale(${eyeScale})`}>
        <path d={currentExpression.eyes.left} fill="#7c4dff" />
        <path d={currentExpression.eyes.right} fill="#7c4dff" />
      </g>
      
      {/* Pupils */}
      <circle cx="28" cy="40" r="3" fill="#ffffff" />
      <circle cx="72" cy="40" r="3" fill="#ffffff" />
      
      {/* Eyebrows */}
      <path d={currentExpression.eyebrows.left} stroke="#4a148c" strokeWidth="2" fill="none" />
      <path d={currentExpression.eyebrows.right} stroke="#4a148c" strokeWidth="2" fill="none" />
      
      {/* Mouth */}
      <AnimatePresence mode="wait">
        <motion.path
          key={isSpeaking ? 'speaking' : expression}
          d={mouthPath.d}
          stroke="#e91e63" 
          strokeWidth="2" 
          fill="none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        />
      </AnimatePresence>
      
      {/* Blush */}
      <circle cx="25" cy="55" r="5" fill="#ffcdd2" opacity="0.6" />
      <circle cx="75" cy="55" r="5" fill="#ffcdd2" opacity="0.6" />
      
      {/* Neck */}
      <rect x="45" y="90" width="10" height="20" fill="#f3e5f5" />
      
      {/* Shoulders */}
      <ellipse cx="50" cy="110" rx="30" ry="10" fill="#7c4dff" />
    </svg>
  )
}

// 3D Avatar component (simplified)
const Avatar3D = ({ expression, isSpeaking, isListening, size = 'medium' }) => {
  const sizes = {
    small: 80,
    medium: 120,
    large: 180
  }
  
  const width = sizes[size] || 120
  const height = sizes[size] || 120
  
  return (
    <div 
      className="relative rounded-full overflow-hidden"
      style={{ width, height }}
    >
      {/* Placeholder for 3D avatar */}
      <div 
        className="w-full h-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center"
        style={{ 
          background: 'linear-gradient(135deg, #ff9a9e 0%, #fad0c4 50%, #fbc2eb 100%)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
        }}
      >
        <div className="text-4xl">👩‍💻</div>
      </div>
      
      {/* Status indicator */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center space-x-1">
        {isSpeaking && (
          <motion.div
            className="w-2 h-2 bg-blue-400 rounded-full"
            animate={{ scale: [1, 1.5, 1] }}
            transition={{ duration: 0.5, repeat: Infinity }}
          />
        )}
        {isListening && (
          <motion.div
            className="w-2 h-2 bg-green-400 rounded-full"
            animate={{ scale: [1, 1.5, 1] }}
            transition={{ duration: 0.5, repeat: Infinity, delay: 0.2 }}
          />
        )}
      </div>
    </div>
  )
}

// Main Avatar component
const Avatar = ({ expression, isSpeaking, isListening, size = 'medium' }) => {
  const [use3D, setUse3D] = useState(false)
  
  // Check if WebGL is available for 3D
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      setUse3D(!!gl)
    } catch (e) {
      setUse3D(false)
    }
  }, [])
  
  return (
    <motion.div
      className="relative"
      whileHover={{ scale: 1.02 }}
      animate={{
        y: isSpeaking ? [0, -5, 0] : 0,
        rotate: isListening ? [0, 2, -2, 0] : 0
      }}
      transition={{ duration: 0.5 }}
    >
      {use3D ? (
        <Avatar3D 
          expression={expression} 
          isSpeaking={isSpeaking} 
          isListening={isListening}
          size={size}
        />
      ) : (
        <AvatarSVG 
          expression={expression} 
          isSpeaking={isSpeaking} 
          isListening={isListening}
          size={size}
        />
      )}
      
      {/* Floating particles when speaking */}
      <AnimatePresence>
        {isSpeaking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute -top-4 -right-4"
          >
            <motion.div
              className="w-2 h-2 bg-blue-400 rounded-full"
              animate={{
                y: [-10, -30, -10],
                x: [0, 10, 0],
                opacity: [1, 0, 1]
              }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <motion.div
              className="w-2 h-2 bg-purple-400 rounded-full"
              animate={{
                y: [-10, -30, -10],
                x: [0, -10, 0],
                opacity: [1, 0, 1]
              }}
              transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default Avatar
