# 🚀 AI Human Assistant - Setup Guide

This guide will walk you through setting up the AI Human Assistant project on your local machine or server.

## 📋 Table of Contents

1. [Prerequisites](#-prerequisites)
2. [Quick Start](#-quick-start)
3. [Detailed Installation](#-detailed-installation)
4. [Configuration](#-configuration)
5. [Running the Application](#-running-the-application)
6. [Troubleshooting](#-troubleshooting)
7. [Deployment](#-deployment)
8. [Customization](#-customization)

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your system:

### Required Software

| Software | Version | Purpose | Download Link |
|----------|---------|---------|---------------|
| **Git** | Latest | Version Control | [git-scm.com](https://git-scm.com/) |
| **Python** | 3.10+ | Backend | [python.org](https://www.python.org/) |
| **Node.js** | 18+ | Frontend | [nodejs.org](https://nodejs.org/) |
| **Ollama** | Latest | AI Models | [ollama.ai](https://ollama.ai/) |

### Hardware Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| **CPU** | 4 cores | 8+ cores |
| **RAM** | 8 GB | 16+ GB |
| **Storage** | 10 GB | 20+ GB SSD |
| **GPU** | Optional | NVIDIA GPU (for better performance) |

### Operating System

- **Windows 10/11** (64-bit)
- **macOS 11+** (Big Sur or later)
- **Linux** (Ubuntu 20.04+, CentOS 8+, etc.)

---

## 🌟 Quick Start

For those who want to get started quickly:

### 1. Clone the Repository

```bash
git clone https://github.com/Vanshkhandelwal28/face-ai.git
cd face-ai
```

### 2. Install Ollama and Download Model

**On macOS:**
```bash
brew install ollama
ollama serve
ollama pull qwen2.5:1.5b
```

**On Linux:**
```bash
curl -fsSL https://ollama.ai/install.sh | sh
ollama serve
ollama pull qwen2.5:1.5b
```

**On Windows:**
```powershell
winget install ollama
ollama serve
ollama pull qwen2.5:1.5b
```

### 3. Setup Backend

```bash
cd backend
pip install -r requirements.txt
```

### 4. Setup Frontend

```bash
cd ../frontend
npm install
```

### 5. Run the Application

**Terminal 1: Backend**
```bash
cd backend
python main.py
```

**Terminal 2: Frontend**
```bash
cd frontend
npm run dev
```

### 6. Open in Browser

Open your browser and navigate to: [http://localhost:3000](http://localhost:3000)

---

## 🔧 Detailed Installation

### Step 1: Install System Dependencies

#### On Ubuntu/Debian

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install required packages
sudo apt install -y git python3 python3-pip python3-venv nodejs npm curl wget

# Install build tools
sudo apt install -y build-essential
```

#### On CentOS/RHEL

```bash
# Update system
sudo yum update -y

# Install required packages
sudo yum install -y git python3 python3-pip python3-devel nodejs npm curl wget
sudo yum groupinstall -y "Development Tools"
```

#### On macOS

```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install required packages
brew install git python node ollama
```

#### On Windows

1. Install [Git for Windows](https://git-scm.com/download/win)
2. Install [Python 3.11+](https://www.python.org/downloads/windows/)
3. Install [Node.js 18+](https://nodejs.org/en/download/)
4. Install [Ollama for Windows](https://ollama.ai/)

### Step 2: Clone the Repository

```bash
git clone https://github.com/Vanshkhandelwal28/face-ai.git
cd face-ai
```

### Step 3: Setup Python Virtual Environment

```bash
cd backend
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

### Step 4: Install Python Dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### Step 5: Install Additional Dependencies

```bash
# For speech processing
pip install whisper pipertts

# For browser automation
playwright install chromium
```

### Step 6: Setup Frontend Dependencies

```bash
cd ../frontend
npm install
```

### Step 7: Install Ollama and Download Model

**Start Ollama:**
```bash
ollama serve
```

**Download AI Model:**
```bash
ollama pull qwen2.5:1.5b
```

**Verify Installation:**
```bash
ollama list
```

### Step 8: Test the Setup

```bash
# Test backend
cd backend
python -c "from api.ai_routes import get_ai_processor; print('Backend OK')"

# Test frontend
cd ../frontend
npm run build
```

---

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```bash
cd backend
touch .env
```

Add the following configuration:

```ini
# Server configuration
HOST=0.0.0.0
PORT=8000
DEBUG=True

# AI Model
AI_MODEL=qwen2.5:1.5b

# STT Model
STT_MODEL=small

# TTS Voice
TTS_VOICE=en_US-ljspeech-tacotron

# Ollama configuration
OLLAMA_HOST=http://localhost:11434

# CORS origins (comma-separated)
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### Frontend Configuration

Edit `frontend/src/store/appStore.js` to set default values:

```javascript
// Default configuration
aiModel: 'qwen2.5:1.5b',
sttModel: 'small',
ttsVoice: 'en_US-ljspeech-tacotron'
```

---

## ▶️ Running the Application

### Development Mode

**Start Backend:**
```bash
cd backend
python main.py
```

**Start Frontend:**
```bash
cd frontend
npm run dev
```

**Access Application:**
- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend API: [http://localhost:8000](http://localhost:8000)
- API Documentation: [http://localhost:8000/docs](http://localhost:8000/docs)

### Production Mode

**Build Frontend:**
```bash
cd frontend
npm run build
```

**Run Backend (serves frontend):**
```bash
cd backend
python main.py --prod
```

**Access Application:**
- [http://localhost:8000](http://localhost:8000)

### Using Docker

**Start all services:**
```bash
docker-compose up -d
```

**Access Application:**
- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend: [http://localhost:8000](http://localhost:8000)

**View logs:**
```bash
docker-compose logs -f
```

**Stop services:**
```bash
docker-compose down
```

---

## 🐛 Troubleshooting

### Common Issues and Solutions

#### 1. Ollama not running

**Error:** `Ollama is not running`

**Solution:**
```bash
# Start Ollama
ollama serve

# Check status
curl http://localhost:11434/api/tags
```

#### 2. Model not downloaded

**Error:** `Model not found`

**Solution:**
```bash
# Download the model
ollama pull qwen2.5:1.5b

# Verify
ollama list
```

#### 3. Port already in use

**Error:** `Port 8000 already in use`

**Solution:**
```bash
# Find and kill the process
lsof -i :8000
kill -9 <PID>

# Or use a different port
python main.py --port 8001
```

#### 4. Python dependencies not installing

**Error:** `Failed to install dependencies`

**Solution:**
```bash
# Upgrade pip
pip install --upgrade pip

# Install one by one
pip install fastapi
pip install uvicorn
pip install ollama
pip install whisper
pip install pipertts
```

#### 5. Node.js dependencies not installing

**Error:** `npm ERR!`

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

#### 6. Microphone not working

**Error:** `Microphone access denied`

**Solution:**
- Check browser permissions
- Ensure microphone is connected
- Test with another application
- Use HTTPS for microphone access (required by most browsers)

#### 7. Audio not playing

**Error:** `Audio playback failed`

**Solution:**
- Check system volume
- Ensure speakers/headphones are connected
- Check browser audio permissions
- Test with another audio application

#### 8. WebSocket connection failed

**Error:** `WebSocket connection failed`

**Solution:**
- Ensure backend is running
- Check CORS settings
- Verify WebSocket URL
- Use `ws://` for development, `wss://` for production

#### 9. Playwright browser not installing

**Error:** `Playwright browsers not installed`

**Solution:**
```bash
cd backend
playwright install chromium
```

#### 10. CUDA not available (for GPU acceleration)

**Error:** `CUDA not available`

**Solution:**
- Install NVIDIA drivers
- Install CUDA toolkit
- Or use CPU mode (slower but works)

### Debug Mode

Run the backend with debug logging:

```bash
cd backend
python main.py --debug
```

This will show detailed logs for troubleshooting.

---

## 🚀 Deployment

### Option 1: Docker (Recommended)

**1. Build and start containers:**
```bash
docker-compose up -d --build
```

**2. Check status:**
```bash
docker-compose ps
```

**3. View logs:**
```bash
docker-compose logs -f
```

**4. Access application:**
- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend: [http://localhost:8000](http://localhost:8000)

### Option 2: Manual Deployment

**1. Build frontend:**
```bash
cd frontend
npm run build
```

**2. Copy frontend files to backend:**
```bash
cp -r build/* ../backend/static/
```

**3. Run backend:**
```bash
cd backend
python main.py --prod
```

**4. Use Nginx (optional):**
```bash
# Copy nginx configuration
cp nginx.conf /etc/nginx/nginx.conf

# Start Nginx
nginx -t && nginx
```

### Option 3: Cloud Deployment

#### AWS EC2

1. Launch an EC2 instance (Ubuntu 22.04 LTS)
2. SSH into the instance
3. Follow the installation steps above
4. Run the application with `--host 0.0.0.0`
5. Configure security groups to allow ports 80, 443, 3000, 8000

#### Google Cloud Run

1. Build Docker images
2. Push to Google Container Registry
3. Deploy to Cloud Run
4. Configure custom domain

#### Heroku

1. Create Heroku app
2. Add Python and Node.js buildpacks
3. Push code to Heroku
4. Configure environment variables

### SSL/TLS Configuration

For production, use HTTPS:

**Using Let's Encrypt:**
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d your-domain.com

# Auto-renew
sudo certbot renew --dry-run
```

---

## 🎨 Customization

### Changing AI Model

1. Download the desired model:
```bash
ollama pull llama3:8b
```

2. Update the model in frontend:
```javascript
// In frontend/src/store/appStore.js
aiModel: 'llama3:8b'
```

3. Or change via API:
```bash
curl -X POST http://localhost:8000/api/ai/load-model -H "Content-Type: application/json" -d '{"model_name": "llama3:8b"}'
```

### Changing STT Model

```javascript
// In frontend/src/store/appStore.js
sttModel: 'medium'  // Options: tiny, base, small, medium, large
```

### Changing TTS Voice

```javascript
// In frontend/src/store/appStore.js
ttsVoice: 'en_GB-amy-low'  // Check available voices
```

### Adding New Tasks

1. Create a new task handler in `backend/tasks/`
2. Add a new endpoint in `backend/api/task_routes.py`
3. Update the AI prompt to recognize the new task
4. Add UI elements for the task in the frontend

### Customizing Avatar

Edit `frontend/src/components/Avatar.jsx`:

1. Modify SVG paths for different expressions
2. Change colors and styles
3. Add new expressions
4. Implement 3D avatar (experimental)

### Changing UI Theme

Edit `frontend/src/index.css`:

```css
/* Change gradient colors */
@layer base {
  body {
    @apply bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900;
  }
}
```

---

## 📚 Additional Resources

### API Documentation

- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Redoc:** [http://localhost:8000/redoc](http://localhost:8000/redoc)

### Useful Commands

**Backend:**
```bash
# Run with reload
python main.py --reload

# Run with specific host and port
python main.py --host 0.0.0.0 --port 8000

# Run in production mode
python main.py --prod
```

**Frontend:**
```bash
# Development mode
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

**Ollama:**
```bash
# List downloaded models
ollama list

# Pull a model
ollama pull qwen2.5:1.5b

# Remove a model
ollama rm qwen2.5:1.5b

# Start server
ollama serve

# Stop server
pkill ollama
```

---

## 🎯 Next Steps

Now that you have the AI Human Assistant running, here are some things you can try:

1. **Start a conversation** - Navigate to [http://localhost:3000/assistant](http://localhost:3000/assistant)
2. **Try voice input** - Click the microphone button and speak
3. **Ask for help** - Try "File a police complaint" or "Open a website"
4. **Explore settings** - Go to [http://localhost:3000/setup](http://localhost:3000/setup)
5. **Customize** - Change AI model, voice, and other settings
6. **Deploy** - Share your AI assistant with others

---

## 🤝 Support

If you encounter any issues or have questions:

1. **Check this guide** - Most common issues are covered above
2. **Check the logs** - Look for error messages
3. **Search online** - Someone else might have had the same issue
4. **Open an issue** - Report bugs on [GitHub](https://github.com/Vanshkhandelwal28/face-ai)
5. **Ask for help** - Join our community (if available)

---

**Happy coding!** 🚀

*Talk to AI like a human, and let AI do your computer work.*
