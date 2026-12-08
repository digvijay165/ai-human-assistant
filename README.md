# 🤖 AI Human Assistant

**Talk to AI like a human, and let AI do your computer work.**

An innovative AI Human Assistant that enables natural voice-based interaction with an AI that looks like a human. The AI listens to your problems, understands what you need, and performs real tasks on your computer with your permission.

## 🎯 Project Overview

This project creates a **split-screen interface** where:
- **Left Side**: AI Video Call with a realistic human-like avatar that talks with users, listens, and answers questions through voice
- **Right Side**: Live Workspace where AI performs tasks such as opening websites, filling forms, preparing documents, and completing applications

## ✨ Features

### 🎤 Voice Interaction
- Two-way voice communication (user speaks, AI responds)
- Real-time speech-to-text transcription
- Natural text-to-speech synthesis
- Multiple language support

### 👤 Human-like Avatar
- Realistic AI avatar with various expressions
- Lip-sync animation when speaking
- Eye blinking and head movements
- Emotional expressions (happy, sad, angry, surprised, thinking)

### 🤖 AI Intelligence
- Powered by Ollama with Qwen 2.5 1.5B model
- Context-aware conversation
- Task understanding and analysis
- Natural language processing

### 💻 Task Automation
- Browser automation using Playwright
- Form filling assistance
- Website navigation
- Document preparation
- Multi-step task execution

### 🎨 User Interface
- Modern, responsive design
- Split-screen layout
- Real-time updates
- Conversation history
- Task suggestions

## 📋 Example Use Cases

### 1. Filing a Police Complaint
```
User: "I want to file a police complaint about a stolen phone."

AI: "I can help you with that. Can you tell me when the phone was stolen?"

User: "Yesterday around 3 PM near the market."

AI: *Opens police complaint website on right screen*
    "Okay, I'm opening the police complaint portal. Can you describe what happened?"

User: "Someone snatched my phone from my hand and ran away."

AI: *Starts filling the form*
    "I'm filling in the incident details. The phone was stolen yesterday at 3 PM near the market. 
     What's your name and contact information?"

User: "My name is John Doe, phone number is 9876543210."

AI: *Fills in personal details*
    "Thank you. I've filled in your information. Here's what I've entered so far..."
    *Shows filled form on right screen*
    "Does this look correct?"

User: "Yes, that looks good."

AI: *Submits form*
    "Great! Your complaint has been submitted. The reference number is PC-2024-12345. 
     You'll receive a confirmation email shortly."
```

### 2. Filling Government Forms
- AI guides you through complex forms
- Automatically fills in information based on your voice input
- Validates entries and suggests corrections

### 3. Booking Appointments
- Schedule appointments with doctors, officials, etc.
- AI finds available slots and fills the booking form
- Sends confirmation details

### 4. Drafting Documents
- Create professional letters, applications, etc.
- AI formats and structures the document
- Provides suggestions for improvement

## 🛠️ Technology Stack

### Free & Open-Source Technologies Used

| Component | Technology | Purpose | License |
|-----------|------------|---------|---------|
| **AI Model** | Ollama + Qwen 2.5 1.5B | Brain/Reasoning | Open Source |
| **STT (Speech-to-Text)** | Whisper.cpp | Voice to Text | MIT |
| **TTS (Text-to-Speech)** | Piper TTS | Text to Voice | MIT |
| **Avatar** | Custom SVG + Framer Motion | Visual AI | Open Source |
| **Browser Automation** | Playwright | Task Execution | Apache 2.0 |
| **Backend** | FastAPI + Python | API Server | MIT |
| **Frontend** | React + Vite + Tailwind | User Interface | MIT |
| **State Management** | Zustand | State Management | MIT |
| **Animations** | Framer Motion | UI Animations | MIT |
| **Styling** | Tailwind CSS | CSS Framework | MIT |

### Why These Technologies?

- **Ollama**: Runs LLMs locally, free, easy to use, privacy-focused
- **Qwen 2.5 1.5B**: Lightweight but powerful, good for edge devices, multilingual
- **Whisper**: State-of-the-art speech recognition, supports multiple languages
- **Piper TTS**: High-quality voice synthesis, open-source, multiple voices
- **Playwright**: Cross-browser automation, reliable, supports modern web
- **React**: Modern UI framework, component-based, great for SPAs
- **FastAPI**: Fast, modern Python framework for APIs

## 📦 Project Structure

```
face-ai/
├── frontend/                          # User Interface (React)
│   ├── src/
│   │   ├── components/                # React components
│   │   │   ├── Avatar.jsx            # AI Avatar component
│   │   │   ├── ChatMessage.jsx       # Chat message display
│   │   │   ├── LoadingScreen.jsx     # Loading animation
│   │   │   ├── Navbar.jsx            # Navigation bar
│   │   │   ├── TaskSuggestion.jsx     # Task suggestion cards
│   │   │   └── Workspace.jsx          # Live workspace
│   │   ├── pages/                     # Page components
│   │   │   ├── AssistantPage.jsx     # Main assistant interface
│   │   │   ├── HomePage.jsx          # Landing page
│   │   │   └── SetupPage.jsx         # Configuration page
│   │   ├── store/                     # Zustand stores
│   │   │   └── appStore.js           # Application state
│   │   ├── App.jsx                   # Main app component
│   │   ├── main.jsx                  # Entry point
│   │   └── index.css                 # Global styles
│   ├── package.json                   # Dependencies
│   └── vite.config.js                 # Vite configuration
│
├── backend/                           # Backend Services (FastAPI)
│   ├── api/                           # API routes
│   │   ├── __init__.py
│   │   ├── ai_routes.py              # AI model endpoints
│   │   ├── avatar_routes.py          # Avatar control endpoints
│   │   ├── conversation_routes.py    # Conversation management
│   │   ├── stt_routes.py             # Speech-to-text endpoints
│   │   ├── task_routes.py            # Task execution endpoints
│   │   └── tts_routes.py             # Text-to-speech endpoints
│   ├── main.py                        # FastAPI server
│   ├── requirements.txt               # Python dependencies
│   └── static/                        # Static files (auto-generated)
│
├── avatar/                            # Avatar assets
│   ├── models/
│   ├── textures/
│   └── animations/
│
├── docs/                              # Documentation
│   └── PROJECT_OVERVIEW.md            # Project overview
│
├── .gitignore
├── README.md                          # This file
└── docker-compose.yml                 # Docker configuration (optional)
```

## 🚀 Quick Start

### Prerequisites

Before you begin, ensure you have the following installed:

- **Python 3.10+** (for backend)
- **Node.js 18+** (for frontend)
- **Git** (for version control)
- **Ollama** (for running AI models)

### Installation (Windows quick setup)

Run `setup.bat`, then `start-assistant.bat`. See HOW_TO_USE.md.

### Manual installation

#### 1. Clone the Repository

```bash
git clone https://github.com/Vanshkhandelwal28/face-ai.git
cd face-ai
```

#### 2. Setup Backend

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Install additional dependencies for speech processing
pip install whisper pipertts

# Start Ollama and pull the model
ollama serve
ollama pull qwen2.5:1.5b
```

#### 3. Setup Frontend

```bash
cd ../frontend

# Install dependencies
npm install

# Or with yarn
yarn install
```

### Running the Application

#### Development Mode

Open two terminal windows:

**Terminal 1: Backend Server**
```bash
cd backend
python main.py
```

The backend will be available at `http://localhost:8000`

**Terminal 2: Frontend Server**
```bash
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:3000`

#### Production Mode

```bash
# Build frontend
cd frontend
npm run build

# Run backend (serves frontend from static folder)
cd ../backend
python main.py --prod
```

## 🎯 Usage

### Starting a Conversation

1. Open your browser and navigate to `http://localhost:3000`
2. Click on "Assistant" in the navigation bar
3. Click the microphone button or type your message
4. The AI will respond and perform tasks as requested

### Voice Commands

- **"File a police complaint"** - Opens police complaint portal and guides you through
- **"Fill a form"** - Helps you fill any form on the current page
- **"Open [website]"** - Navigates to the specified website
- **"What's the weather?"** - Searches and provides weather information
- **"Draft a letter"** - Helps you create a formal letter

### Keyboard Shortcuts

- **Enter** - Send message
- **Esc** - Stop listening/clear input
- **Ctrl + N** - New conversation
- **Ctrl + K** - Focus input

## 🔧 Configuration

### AI Model

You can change the AI model in the setup page or by modifying the `aiModel` in the frontend store:

```javascript
// Available models (must be downloaded via Ollama)
- qwen2.5:1.5b (Recommended)
- qwen2.5:3b
- llama3:8b
- mistral:7b
```

### Speech-to-Text

Different STT models are available:
- `tiny` - Fast, low accuracy (~75MB)
- `base` - Balanced (~150MB)
- `small` - Good accuracy (~500MB) - **Recommended**
- `medium` - Better accuracy (~1.5GB)
- `large` - Best accuracy (~3GB)

### Text-to-Speech

Multiple TTS voices are available through Piper:
- `en_US-ljspeech-tacotron` - English (US)
- `en_GB-amy-low` - English (UK)
- `hi_IN-madhavi-medium` - Hindi
- And many more...

## 📊 API Endpoints

### Backend API (http://localhost:8000)

#### Health & Status
- `GET /health` - Health check
- `GET /api/ai/models` - List available AI models
- `GET /api/stt/models` - List available STT models
- `GET /api/tts/voices` - List available TTS voices

#### Speech Processing
- `POST /api/stt/transcribe` - Transcribe audio file
- `POST /api/stt/transcribe-base64` - Transcribe base64 audio
- `POST /api/tts/synthesize` - Synthesize text to speech
- `POST /api/tts/synthesize-base64` - Synthesize and return base64

#### AI Processing
- `POST /api/ai/chat` - Chat with AI
- `GET /api/ai/chat-stream` - Stream chat response
- `POST /api/ai/analyze-task` - Analyze user request for tasks
- `POST /api/ai/load-model` - Load specific AI model

#### Avatar Control
- `POST /api/avatar/speak` - Animate avatar speaking
- `POST /api/avatar/expression` - Set avatar expression
- `GET /api/avatar/state` - Get current avatar state
- `GET /api/avatar/expressions` - List available expressions

#### Task Execution
- `POST /api/tasks/navigate` - Navigate to URL
- `POST /api/tasks/fill-form` - Fill form with data
- `POST /api/tasks/click` - Click element
- `GET /api/tasks/screenshot` - Take screenshot
- `POST /api/tasks/execute` - Execute JavaScript
- `POST /api/tasks/police-complaint` - Fill police complaint form

#### Conversation Management
- `POST /api/conversation/start` - Start new conversation
- `POST /api/conversation/voice-input` - Process voice input
- `POST /api/conversation/text-input` - Process text input
- `POST /api/conversation/execute-task` - Execute task
- `GET /api/conversation/{id}` - Get conversation details
- `GET /api/conversation/conversations` - List all conversations
- `DELETE /api/conversation/{id}` - Delete conversation

#### WebSocket
- `ws://localhost:8000/ws/{client_id}` - Real-time bidirectional communication

## 🤖 AI Model Download

To use different AI models, download them using Ollama:

```bash
# Recommended model
ollama pull qwen2.5:1.5b

# Other options
ollama pull qwen2.5:3b
ollama pull llama3:8b
ollama pull mistral:7b
ollama pull phi3:3.8b
```

## 🎨 Customization

### Changing Avatar

You can customize the avatar by modifying the `Avatar.jsx` component:

1. Edit the SVG paths for different expressions
2. Change colors and styles
3. Add new expressions
4. Implement 3D avatar (experimental)

### UI Themes

The application uses Tailwind CSS for styling. You can customize the theme by:

1. Modifying `tailwind.config.js`
2. Changing color schemes in `index.css`
3. Adding custom CSS classes

### Adding New Tasks

To add support for new tasks:

1. Create a new task handler in `backend/tasks/`
2. Add a new endpoint in `task_routes.py`
3. Update the AI prompt to recognize the new task
4. Add UI elements for the task in the frontend

## 📦 Deployment

### Docker Deployment (Recommended)

Create a `docker-compose.yml` file:

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    volumes:
      - ./backend:/app
    environment:
      - OLLAMA_HOST=http://host.docker.internal:11434
    depends_on:
      - ollama

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    volumes:
      - ./frontend:/app
    depends_on:
      - backend

  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama

volumes:
  ollama_data:
```

Then run:

```bash
docker-compose up -d
```

### Manual Deployment

#### Backend

```bash
# Build and run
cd backend
pip install -r requirements.txt
python main.py --host 0.0.0.0 --port 8000
```

#### Frontend

```bash
cd frontend
npm run build
# Serve the built files with any static server
npx serve -s build -l 3000
```

## 🐛 Troubleshooting

### Common Issues

#### Ollama not running
```bash
# Start Ollama
ollama serve

# Check if running
curl http://localhost:11434/api/tags
```

#### Model not downloaded
```bash
# Download the model
ollama pull qwen2.5:1.5b

# Verify
ollama list
```

#### Microphone not working
- Check browser permissions
- Ensure microphone is connected
- Test with another application

#### Audio not playing
- Check system volume
- Ensure speakers/headphones are connected
- Check browser audio permissions

#### WebSocket connection failed
- Ensure backend is running
- Check CORS settings
- Verify WebSocket URL

## 📚 Learning Resources

### AI/ML
- [Ollama Documentation](https://github.com/jmorganca/ollama)
- [Qwen 2.5 Model](https://huggingface.co/Qwen/Qwen2.5-1.5B)
- [Hugging Face Transformers](https://huggingface.co/docs/transformers/index)

### Speech Processing
- [Whisper Documentation](https://github.com/openai/whisper)
- [Piper TTS Documentation](https://github.com/rhasspy/piper)

### Web Development
- [React Documentation](https://react.dev/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/)

### Browser Automation
- [Playwright Documentation](https://playwright.dev/)

## 🤝 Contributing

Contributions are welcome! Here's how you can contribute:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/your-feature`)
3. **Commit your changes** (`git commit -m 'Add some feature'`)
4. **Push to the branch** (`git push origin feature/your-feature`)
5. **Open a Pull Request**

### Development Guidelines

- Follow the existing code style
- Add comments for complex logic
- Write clear commit messages
- Test your changes before submitting
- Update documentation as needed

## 📜 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Ollama** - For making AI models accessible
- **Qwen Team** - For the excellent Qwen 2.5 model
- **OpenAI** - For Whisper speech recognition
- **Rhasspy** - For Piper TTS
- **Microsoft** - For Playwright browser automation
- **Vercel** - For Vite and React
- **Tailwind Labs** - For Tailwind CSS

## 📞 Support

For questions, issues, or feature requests:

- Open an issue on [GitHub](https://github.com/Vanshkhandelwal28/face-ai)
- Join our [Discord server](https://discord.gg/example) (if available)
- Email: support@example.com (if available)

---

**Built with ❤️ for the future of human-AI interaction**

*Talk to AI like a human, and let AI do your computer work.* 🚀
