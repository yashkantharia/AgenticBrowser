# Vibe Browser

**Vibe Browser** is a cutting-edge, local-first AI workspace that integrates autonomous agents directly into your desktop environment. It combines a modern Electron/React frontend with a powerful Python backend to deliver a private, offline-capable AI experience powered by local LLMs via Ollama.

<img width="1763" height="1178" alt="Screenshot 2025-12-12 205422" src="https://github.com/user-attachments/assets/f81b22b9-6f56-4e14-b565-8a522cf27157" />
<img width="975" height="785" alt="Screenshot 2025-12-12 230925" src="https://github.com/user-attachments/assets/d8bab3b4-f68d-4a26-a588-e99c44dce63d" />


## 🌟 Key Features

### 🤖 Dual-Agent System
*   **Coder Agent:** An expert software engineer agent capable of generating production-ready React components, full applications, and UI designs on the fly. It writes code directly to your project.
*   **Surfer Agent:** An autonomous browsing agent powered by vision models. It can navigate websites, extract information, and perform tasks using Playwright and computer vision.

### 🧠 System Brain & Model Management
*   **Local Intelligence:** Powered entirely by local models (Ollama), ensuring your data never leaves your device.
*   **Model Manager:** A dedicated UI to manage your local AI models.
    *   **Install/Pull:** Download new models directly from the interface.
    *   **Delete/Clean:** Remove unused models to free up space.
    *   **Dynamic Assignment:** specific models to specific agents (e.g., assign `qwen2.5-coder` to the Coder Agent and `llava` to the Surfer Agent).
*   **Resource Monitoring:** Real-time visualization of CPU, Memory, and Agent activity.

### ⚡ Modern Workspace
*   **Portal:** A centralized dashboard to launch and manage your generated mini-apps.
*   **Live Preview:** Instantly verify generated code with hot-reloading previews.
*   **Glassmorphism UI:** A premium, dark-themed aesthetic built with Tailwind CSS.

---

## 🛠️ Tech Stack

*   **Frontend:** Electron, React, Vite, TypeScript, Tailwind CSS
*   **Backend:** Python, Flask
*   **AI/ML:** Ollama (Local Inference), LangChain, LangGraph
*   **Automation:** Playwright (Browser Automation)

---

## 🚀 Installation & Setup

### Prerequisites
*   **Node.js** (v18 or higher)
*   **Python** (v3.10 or higher)
*   **Ollama**: Must be installed and running. [Download Ollama](https://ollama.com)

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/vibe-browser.git
cd browser
```

### 2. Install Frontend Dependencies
```bash
npm install
```

### 3. Install Backend Dependencies
Navigate to the backend directory and install the required Python packages.
```bash
cd backend
pip install -r requirements.txt
```
*Note: We recommend using a virtual environment (venv).*

**Install Playwright Browsers:**
The Surfer agent requires Playwright browsers to function.
```bash
playwright install
```
Return to the root directory:
```bash
cd ..
```

### 4. Setup Ollama Models
Vibe Browser relies on specific local models. Ensure Ollama is running (`ollama serve`) and pull the recommended models:

```bash
# Recommended for Coder Agent
ollama pull qwen2.5-coder:7b

# Recommended for Surfer Agent (Vision capabilities)
ollama pull llava
```

---

## ▶️ Running the Application

You can start both the backend server and the Electron frontend with a single command:

```bash
npm run dev
```

This command uses `concurrently` to:
1.  Start the Flask backend server on `http://localhost:5000`
2.  Start the Vite development server on `http://localhost:5173`
3.  Launch the Electron application window

---

## 📖 Usage Guide

### 1. The Portal
The landing page where you can see welcome widgets and eventually your saved generated applications.

### 2. The Surfer
*   Enter a URL and a navigation goal.
*   The Surfer agent will launch a controlled browser instance to perform your task.

### 3. The Coder (Vibe)
*   Type a prompt describing the UI or Component you want to build (e.g., "Create a calculator app with a neon theme").
*   The Coder agent will stream the code, and the preview will update instantly.
*   You can edit the code or ask for refinements.

### 4. System Brain
*   Go to the **System** tab.
*   Monitor your standardized system metrics.
*   Click **Manage Models** to open the management modal:
    *   **Pull** new models by name (e.g., `mistral`, `llama3`).
    *   **Assign** different models to the Coder or Surfer agents to test performance.
    *   **Delete** models you no longer need.

---

## 🔒 Privacy & Security

Vibe Browser is designed with a **Local-First** philosophy.
*   No API keys required for external LLM providers.
*   All prompts and code generation happen on your machine via Ollama.
*   Browser automation data stays local.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
