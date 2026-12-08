import React from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { 
  Bot, Mic, Volume2, Code, FileText, 
  Sparkles, ArrowRight, Play, Shield, Heart
} from 'lucide-react'

export default function HomePage() {
  const features = [
    {
      icon: Mic,
      title: 'Voice Interaction',
      description: 'Talk to AI naturally using your voice',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      icon: Bot,
      title: 'Human-like Avatar',
      description: 'Realistic AI avatar with expressions and lip-sync',
      color: 'from-purple-500 to-pink-500'
    },
    {
      icon: Volume2,
      title: 'Voice Response',
      description: 'AI responds in natural, human-like voice',
      color: 'from-green-500 to-emerald-500'
    },
    {
      icon: Code,
      title: 'Task Automation',
      description: 'AI performs computer tasks automatically',
      color: 'from-orange-500 to-yellow-500'
    },
    {
      icon: FileText,
      title: 'Form Filling',
      description: 'Automatically fill forms based on conversation',
      color: 'from-indigo-500 to-violet-500'
    },
    {
      icon: Shield,
      title: 'Privacy First',
      description: 'All processing happens locally on your device',
      color: 'from-rose-500 to-pink-500'
    }
  ]

  const useCases = [
    {
      title: 'File Police Complaint',
      description: 'AI guides you through filing a police complaint step by step',
      icon: '👮'
    },
    {
      title: 'Government Forms',
      description: 'Fill complex government forms with AI assistance',
      icon: '📋'
    },
    {
      title: 'Book Appointments',
      description: 'Schedule appointments with doctors, officials, etc.',
      icon: '📅'
    },
    {
      title: 'Draft Documents',
      description: 'Create professional documents with AI help',
      icon: '📄'
    },
    {
      title: 'Search & Summarize',
      description: 'Find information and get summaries instantly',
      icon: '🔍'
    },
    {
      title: 'Technical Support',
      description: 'Get help with technical issues and troubleshooting',
      icon: '💻'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-dark">
      {/* Hero Section */}
      <section className="relative pt-16 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-4 py-2 mb-8"
            >
              <Sparkles className="w-5 h-5 text-yellow-400" />
              <span className="text-sm text-gray-300">AI-Powered Assistant</span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-5xl md:text-7xl font-bold mb-6"
            >
              <span className="gradient-text">Talk to AI </span>
              <br />
              <span className="text-white">Like a Human</span>
            </motion.h1>

            {/* Subheading */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto mb-10"
            >
              An AI Human Assistant that listens, understands, and performs 
              real tasks on your computer with your permission.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Link to="/assistant">
                <motion.button
                  whileHover={{ scale: 1.05, x: 5 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn-primary flex items-center space-x-2"
                >
                  <Play className="w-5 h-5" />
                  <span>Start Conversation</span>
                  <ArrowRight className="w-5 h-5" />
                </motion.button>
              </Link>
              
              <Link to="/setup">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn-secondary flex items-center space-x-2"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>Setup & Customize</span>
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>

          {/* Floating Avatar */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2"
          >
            <motion.div
              className="relative w-32 h-32 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-2xl"
              animate={{ 
                y: [0, -10, 0],
                rotate: [0, 2, -2, 0]
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Bot className="w-16 h-16 text-white" />
              <motion.div
                className="absolute -top-2 -right-2 w-6 h-6 bg-blue-400 rounded-full flex items-center justify-center"
                animate={{ scale: [1, 1.5, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Sparkles className="w-4 h-4 text-white" />
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-4xl md:text-5xl font-bold mb-4"
            >
              <span className="gradient-text">Powerful Features</span>
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="text-xl text-gray-300 max-w-2xl mx-auto"
            >
              Everything you need for seamless human-AI interaction
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="card p-8 text-center group"
              >
                <motion.div
                  className={`w-16 h-16 mx-auto mb-6 rounded-xl flex items-center justify-center bg-gradient-to-r ${feature.color}`}
                  whileHover={{ scale: 1.1, rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 0.3 }}
                >
                  <feature.icon className="w-8 h-8 text-white" />
                </motion.div>
                
                <motion.h3
                  className="text-xl font-semibold text-white mb-3"
                >
                  {feature.title}
                </motion.h3>
                
                <motion.p
                  className="text-gray-400"
                >
                  {feature.description}
                </motion.p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-4xl md:text-5xl font-bold mb-4"
            >
              <span className="gradient-text">How It Works</span>
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="text-xl text-gray-300 max-w-2xl mx-auto"
            >
              Simple and intuitive workflow for maximum productivity
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="card p-8 text-center"
            >
              <motion.div
                className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center"
                whileHover={{ scale: 1.1 }}
              >
                <span className="text-3xl font-bold text-white">1</span>
              </motion.div>
              
              <motion.h3
                className="text-xl font-semibold text-white mb-3"
              >
                Speak Naturally
              </motion.h3>
              
              <motion.p
                className="text-gray-400"
              >
                Talk to the AI assistant using your natural voice. No need to type.
              </motion.p>
            </motion.div>

            {/* Step 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="card p-8 text-center"
            >
              <motion.div
                className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center"
                whileHover={{ scale: 1.1 }}
              >
                <span className="text-3xl font-bold text-white">2</span>
              </motion.div>
              
              <motion.h3
                className="text-xl font-semibold text-white mb-3"
              >
                AI Understands
              </motion.h3>
              
              <motion.p
                className="text-gray-400"
              >
                The AI listens, understands your request, and asks clarifying questions.
              </motion.p>
            </motion.div>

            {/* Step 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="card p-8 text-center"
            >
              <motion.div
                className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center"
                whileHover={{ scale: 1.1 }}
              >
                <span className="text-3xl font-bold text-white">3</span>
              </motion.div>
              
              <motion.h3
                className="text-xl font-semibold text-white mb-3"
              >
                Tasks Completed
              </motion.h3>
              
              <motion.p
                className="text-gray-400"
              >
                AI performs tasks on your behalf while showing everything on screen.
              </motion.p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-4xl md:text-5xl font-bold mb-4"
            >
              <span className="gradient-text">Use Cases</span>
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="text-xl text-gray-300 max-w-2xl mx-auto"
            >
              Real-world applications for your AI assistant
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {useCases.map((useCase, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="card p-6 group"
              >
                <motion.div
                  className="flex items-center space-x-4 mb-4"
                >
                  <motion.span
                    className="text-3xl"
                    whileHover={{ scale: 1.2, rotate: [0, -10, 10, 0] }}
                  >
                    {useCase.icon}
                  </motion.span>
                  
                  <div className="flex-1">
                    <motion.h3
                      className="text-lg font-semibold text-white mb-1"
                    >
                      {useCase.title}
                    </motion.h3>
                    
                    <motion.p
                      className="text-gray-400 text-sm"
                    >
                      {useCase.description}
                    </motion.p>
                  </div>
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="card p-12 text-center"
          >
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="text-4xl md:text-5xl font-bold mb-4"
            >
              Ready to Experience the Future?
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto"
            >
              Start your conversation with the AI Human Assistant today and 
              experience the next generation of human-AI interaction.
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
            >
              <Link to="/assistant">
                <motion.button
                  whileHover={{ scale: 1.05, x: 5 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn-primary flex items-center space-x-2 mx-auto"
                >
                  <Play className="w-6 h-6" />
                  <span>Start Conversation</span>
                  <ArrowRight className="w-6 h-6" />
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="flex items-center justify-center space-x-2 mb-4"
            >
              <Bot className="w-8 h-8 text-purple-400" />
              <span className="text-2xl font-bold gradient-text">AI Human Assistant</span>
            </motion.div>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="text-gray-400 mb-4"
            >
              Built with <Heart className="w-4 h-4 inline-block text-red-400" /> for the future
            </motion.p>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
              className="text-gray-500 text-sm"
            >
              © {new Date().getFullYear()} AI Human Assistant. All rights reserved.
            </motion.p>
          </motion.div>
        </div>
      </footer>
    </div>
  )
}
