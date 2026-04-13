import { useEffect, useState, useCallback, useRef } from 'react'
import { PlusCircle, MessageSquare, MoreVertical, Pin, Trash2, Store } from 'lucide-react'
import { useSessionStore } from '../../store/useSessionStore'
import { useSettingsStore } from '../../store/useSettingsStore'
import { fetchSessions, createSession, deleteSessionAPI } from '../../api/hermes'
import { motion, AnimatePresence } from 'framer-motion'

export function Sidebar() {
  const { sessions, setSessions, activeSessionId, setActiveSessionId, addSession, removeSession } = useSessionStore()
  const { pinnedSessions, togglePinSession, isSidebarOpen, sidebarWidth, setSidebarWidth, activeView, setActiveView } = useSettingsStore()
  const [isExpanded, setIsExpanded] = useState(false)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  
  // Resizing State
  const isResizingRef = useRef(false)

  useEffect(() => {
    fetchSessions().then(setSessions)
  }, [setSessions])

  // Handle clicking outside of menu
  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null)
    if (openMenuId) {
      window.addEventListener('click', closeMenu)
    }
    return () => window.removeEventListener('click', closeMenu)
  }, [openMenuId])

  const handleNewChat = async () => {
    const session = await createSession(`New Chat - ${new Date().toLocaleString()}`)
    if (session) {
      addSession(session)
      setActiveSessionId(session.id)
      setActiveView('chat')
    }
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setOpenMenuId(null)
    const success = await deleteSessionAPI(id)
    if (success) {
      removeSession(id)
    }
  }

  const handlePin = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setOpenMenuId(null)
    togglePinSession(id)
  }

  // Sort sessions: pinned first, then by whatever the original order is (which is usually newest first)
  const sortedSessions = [...sessions].sort((a, b) => {
    const aPinned = pinnedSessions.includes(String(a.id))
    const bPinned = pinnedSessions.includes(String(b.id))
    if (aPinned && !bPinned) return -1
    if (!aPinned && bPinned) return 1
    return 0
  })

  const displaySessions = isExpanded ? sortedSessions : sortedSessions.slice(0, 8)

  // Drag to Resize Logic
  const startResizing = useCallback(() => {
    isResizingRef.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return
      let newWidth = e.clientX
      // Minimum constraints for UI health
      if (newWidth < 200) newWidth = 200
      if (newWidth > 600) newWidth = 600
      setSidebarWidth(newWidth)
    }

    const handleMouseUp = () => {
      isResizingRef.current = false
      document.body.style.cursor = 'default'
      document.body.style.userSelect = 'auto'
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [setSidebarWidth])

  if (!isSidebarOpen) return null

  return (
    <div 
      style={{ width: sidebarWidth }}
      className="bg-secondary/30 dark:bg-black/40 backdrop-blur-xl flex flex-col h-full border-r border-border transition-colors duration-300 relative shrink-0"
    >
      {/* Resizing Handle */}
      <div 
        onMouseDown={startResizing}
        className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-blue-500/50 active:bg-blue-500 transition-colors z-50" 
      />

      <div className="p-4 pt-16">
        <button 
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium py-3 px-4 rounded-xl shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-95 transition-all duration-200"
        >
          <PlusCircle size={20} />
          New Chat
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1 custom-scrollbar">
        <AnimatePresence>
          {displaySessions.map((session, i) => {
            const isPinned = pinnedSessions.includes(String(session.id))
            return (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05, duration: 0.2 }}
                key={session.id}
                className={`relative group ${openMenuId === session.id ? 'z-50' : 'z-auto'}`}
              >
                <button
                  onClick={() => {
                    setActiveSessionId(session.id)
                    setActiveView('chat')
                  }}
                  className={`w-full text-left flex items-center pr-10 pl-3 py-3 rounded-xl transition-all duration-200 relative ${
                    activeSessionId === session.id && activeView === 'chat'
                      ? 'bg-white/60 dark:bg-white/10 shadow-sm border border-black/5 dark:border-white/5 font-medium' 
                      : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-80 hover:opacity-100'
                  }`}
                >
                  <MessageSquare size={16} className={`shrink-0 mr-3 ${activeSessionId === session.id && activeView === 'chat' ? 'text-blue-500 dark:text-blue-400' : 'text-slate-500'}`} />
                  <span className="truncate flex-1 text-sm tracking-tight">{session.title || 'Untitled Session'}</span>
                  {isPinned && (
                    <Pin 
                      size={13} 
                      className="shrink-0 ml-3 text-blue-600 dark:text-blue-400 opacity-90" 
                      fill="currentColor" 
                    />
                  )}
                </button>
                
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setOpenMenuId(openMenuId === session.id ? null : session.id)
                    }}
                    className={`p-1.5 rounded-lg opacity-30 group-hover:opacity-100 transition-opacity hover:bg-black/10 dark:hover:bg-white/10 ${openMenuId === session.id ? 'opacity-100 bg-black/5 dark:bg-white/5' : ''}`}
                  >
                    <MoreVertical size={14} className="text-foreground/50" />
                  </button>
                  
                  {openMenuId === session.id && (
                    <div className="absolute right-0 top-full mt-1 w-36 bg-popover text-popover-foreground border border-border shadow-2xl rounded-xl z-[999] py-1">
                      <button
                        onClick={(e) => handlePin(e, session.id)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <Pin size={14} />
                        {isPinned ? 'Unpin chat' : 'Pin to top'}
                      </button>
                      <button
                        onClick={(e) => handleDelete(e, session.id)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <Trash2 size={14} />
                        Delete chat
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {!isExpanded && sortedSessions.length > 8 && (
          <button
            onClick={() => setIsExpanded(true)}
            className="w-full py-2.5 mt-2 text-xs font-medium text-foreground/50 hover:text-foreground transition-colors"
          >
            Load more chats
          </button>
        )}
      </div>

      <div className="p-3 border-t border-border mt-auto">
        <button 
          onClick={() => setActiveView('store')}
          className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl transition-all duration-300 font-medium ${
            activeView === 'store' 
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md scale-[1.02]' 
              : 'bg-secondary/40 text-foreground/80 hover:bg-secondary hover:text-foreground border border-transparent hover:border-border/50'
          }`}
        >
          <Store size={18} />
          Plugin Store
        </button>
      </div>
    </div>
  )
}
