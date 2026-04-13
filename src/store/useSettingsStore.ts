import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsState {
  theme: 'light' | 'dark'
  apiUrl: string
  apiKey: string
  pinnedSessions: string[]
  isSidebarOpen: boolean
  sidebarWidth: number
  activeView: 'chat' | 'store'
  uninstalledPlugins: string[]
  setTheme: (theme: 'light' | 'dark') => void
  setApiUrl: (url: string) => void
  setApiKey: (key: string) => void
  setIsSidebarOpen: (isOpen: boolean) => void
  setSidebarWidth: (width: number) => void
  togglePinSession: (id: string) => void
  setActiveView: (view: 'chat' | 'store') => void
  togglePluginStatus: (name: string) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      apiUrl: '',
      apiKey: 'hermes_gw_dba3a046989783e1fdf98e736404da3e',
      pinnedSessions: [],
      isSidebarOpen: true,
      sidebarWidth: 280,
      activeView: 'chat',
      uninstalledPlugins: ['moa', 'delegation', 'cronjob', 'tts'],
      setTheme: (theme) => set({ theme }),
      setApiUrl: (apiUrl) => set({ apiUrl }),
      setApiKey: (apiKey) => set({ apiKey }),
      setIsSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),
      setSidebarWidth: (sidebarWidth) => set({ sidebarWidth }),
      setActiveView: (activeView) => set({ activeView }),
      togglePluginStatus: (name) => set((state) => {
        const currentUninstalled = state.uninstalledPlugins || []
        return {
          uninstalledPlugins: currentUninstalled.includes(name)
            ? currentUninstalled.filter(p => p !== name)
            : [...currentUninstalled, name]
        }
      }),
      togglePinSession: (rawId) => set((state) => {
        const id = String(rawId)
        const currentPinned = state.pinnedSessions || []
        const isPinned = currentPinned.some(pid => String(pid) === id)
        return {
          pinnedSessions: isPinned 
            ? currentPinned.filter(pid => String(pid) !== id) 
            : [...currentPinned, id]
        }
      })
    }),
    {
      name: 'hermes-lite-settings-v3',
    }
  )
)
