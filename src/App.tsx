import { useEffect } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { ChatWindow } from './components/chat/ChatWindow'
import { AgentStore } from './components/store/AgentStore'
import { useSettingsStore } from './store/useSettingsStore'
import { Sun, Moon, Menu } from 'lucide-react'

function App() {
  const { theme, setTheme, isSidebarOpen, setIsSidebarOpen, activeView } = useSettingsStore()

  // Apply dark mode globally to the HTML document
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground transition-colors duration-300 relative">
      
      {/* Sidebar Toggle Overlay (Top Left) */}
      <div className="absolute top-4 left-4 z-50">
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className={`p-3 backdrop-blur-md rounded-xl shadow-sm hover:shadow-md transition-all duration-200 border ${
            isSidebarOpen 
              ? 'bg-transparent border-transparent text-foreground/50 hover:bg-black/5 dark:hover:bg-white/5 active:scale-95' 
              : 'bg-white/60 dark:bg-black/40 border-black/5 dark:border-white/10 hover:scale-105 active:scale-95'
          }`}
          title={isSidebarOpen ? "Close Sidebar" : "Open Sidebar"}
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Theme Toggle Overlay (Top Right) */}
      <div className="absolute top-4 right-4 z-50">
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-3 bg-white/10 dark:bg-black/20 backdrop-blur-md text-foreground border border-black/5 dark:border-white/10 rounded-full shadow-lg hover:scale-105 active:scale-95 transition-all duration-200"
        >
          {theme === 'dark' ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-slate-800" />}
        </button>
      </div>

      {/* Main Layout Area */}
      <Sidebar />
      <main className="flex-1 flex flex-col h-full bg-background border-l border-border transition-colors duration-300 relative z-0">
        {activeView === 'store' ? <AgentStore /> : <ChatWindow />}
      </main>

    </div>
  )
}

export default App
