import { create } from 'zustand'

export interface Session {
  id: string
  title: string
  created_at?: string
  updated_at?: string
}

export interface Message {
  id?: string
  role: 'user' | 'assistant' | 'system'
  content: string
}

interface SessionState {
  sessions: Session[]
  activeSessionId: string | null
  
  sessionMessages: Record<string, Message[]>
  sessionDrafts: Record<string, string>
  sessionStreaming: Record<string, boolean>
  
  setSessions: (sessions: Session[]) => void
  addSession: (session: Session) => void
  updateSession: (id: string, updates: Partial<Session>) => void
  removeSession: (id: string) => void
  setActiveSessionId: (id: string | null) => void
  
  setSessionMessages: (sessionId: string, messages: Message[]) => void
  addSessionMessage: (sessionId: string, message: Message) => void
  updateLastSessionMessage: (sessionId: string, content: string) => void
  setSessionDraft: (sessionId: string, draft: string) => void
  setSessionStreaming: (sessionId: string, isStreaming: boolean) => void
}

export const useSessionStore = create<SessionState>((set) => ({
  sessions: [],
  activeSessionId: null,
  
  sessionMessages: {},
  sessionDrafts: {},
  sessionStreaming: {},

  setSessions: (sessions) => set({ sessions }),
  addSession: (session) => set((state) => ({ sessions: [session, ...state.sessions] })),
  updateSession: (id, updates) => set((state) => ({
    sessions: state.sessions.map(s => s.id === id ? { ...s, ...updates } : s)
  })),
  removeSession: (id) => set((state) => {
    const updatedSessions = state.sessions.filter(s => s.id !== id)
    
    // Clean up auxiliary state for removed session
    const { [id]: _, ...remainingMessages } = state.sessionMessages
    const { [id]: __, ...remainingDrafts } = state.sessionDrafts
    const { [id]: ___, ...remainingStreaming } = state.sessionStreaming
    
    return {
      sessions: updatedSessions,
      activeSessionId: state.activeSessionId === id ? (updatedSessions[0]?.id || null) : state.activeSessionId,
      sessionMessages: remainingMessages,
      sessionDrafts: remainingDrafts,
      sessionStreaming: remainingStreaming
    }
  }),
  setActiveSessionId: (id) => set({ activeSessionId: id }),
  
  setSessionMessages: (sessionId, messages) => set((state) => ({
    sessionMessages: { ...state.sessionMessages, [sessionId]: messages }
  })),
  addSessionMessage: (sessionId, message) => set((state) => ({
    sessionMessages: { 
      ...state.sessionMessages, 
      [sessionId]: [...(state.sessionMessages[sessionId] || []), message] 
    }
  })),
  updateLastSessionMessage: (sessionId, content) => set((state) => {
    const msgs = state.sessionMessages[sessionId] || []
    if (msgs.length === 0) return state;
    const newMsgs = [...msgs]
    newMsgs[newMsgs.length - 1] = { ...newMsgs[newMsgs.length - 1], content }
    return {
      sessionMessages: { ...state.sessionMessages, [sessionId]: newMsgs }
    }
  }),
  setSessionDraft: (sessionId, draft) => set((state) => ({
    sessionDrafts: { ...state.sessionDrafts, [sessionId]: draft }
  })),
  setSessionStreaming: (sessionId, isStreaming) => set((state) => ({
    sessionStreaming: { ...state.sessionStreaming, [sessionId]: isStreaming }
  }))
}))
