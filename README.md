# Hermes-Dash

Hermes-Dash is a modern, lightweight React frontend designed to interface with the **Hermes Agentic Gateway**. It provides a sleek, responsive workspace for managing AI-driven workflows, executing parallel sub-agents, handling local file generation, and installing external skills via the `skills.sh` registry.

## ✨ Features

- **Multi-Session Management**: Run and monitor multiple concurrent AI sessions seamlessly without UI locking.
- **Agent Skill Store**: Browse, search, and dynamically install plugins and agent tools directly from the plugin marketplace.
- **Robust Markdown Rendering**: Includes syntax highlighting, styled blocks, and vertically scalable data tables equipped with one-click raw Markdown copy capabilities.
- **Smart Tool Interception**: Automatically enforces absolute path tracking when the AI agent saves local files, preventing lost outputs.
- **Voice Input**: Integrated speech-to-text allowing hands-free command generation.
- **Clean Architecture**: State management handled cleanly via `Zustand` with persistent local storage caching.
- **Premium UI**: Built with `Tailwind v4`, `lucide-react` icons, and standard `prose` typography for high-quality visual aesthetics.

## 🚀 Installation & Setup

Before running Hermes-Dash, ensure your Hermes backend gateway is running locally (default: `localhost:8642`).

### 1. Requirements
Ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- `npm`

### 2. Clone the Repository
```bash
git clone https://github.com/eddythedog2020/hermes-dash.git
cd hermes-dash
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Background Gateway
By default, the Vite configuration will automatically proxy any `/api` requests directly to `http://localhost:8642`. 
It also securely injects the required `X-API-Key` headers for the Hermes framework during dev proxying, so no client-side keys are exposed.
If your Hermes Gateway runs on a different port, modify the `vite.config.ts` proxy targets accordingly!

### 5. Start Development Server
```bash
npm run dev
```

Your browser should automatically bind and open `http://localhost:5173/`, providing an active line to your underlying AI agents.

## 🤖 AI Agent Automated Installation

To automate the entire installation and dependency configuration process on your local environment, you can point any capable LLM Agent (like Claude Code, Antigravity, or Roo) to the built-in configuration skill:
```bash
# Example agent prompt:
"Execute the skill located at https://github.com/eddythedog2020/hermes-dash/tree/main/skills/install-hermes-dash to set up my workspace!"
```

## 🛠️ Build for Production
To package the frontend into a static production bundle:
```bash
npm run build
```
The resulting optimized static assets will be located in the `/dist` directory.

## 📦 Project Structure
- `src/components/chat/` - Core interaction loops, message generation, input tracking, and formatting.
- `src/components/store/` - Plugin/skill search marketplace, installation hooks, and configurations.
- `src/api/hermes.ts` - Direct fetch integrations proxying to the Hermes application.
- `src/store/` - Zustand global stores handling concurrent workspaces and UI themes seamlessly.

## 📄 License
This project is open-sourced under standard MIT protections. Feel free to fork, expand, and attach it to your own custom agentic frameworks.
