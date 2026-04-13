import { useSettingsStore } from '../store/useSettingsStore'
import type { Session, Message } from '../store/useSessionStore'

/**
 * All requests go through the Vite dev proxy at /api/*
 * The proxy handles routing to the Hermes gateway and injecting the X-API-Key header.
 * No need to send auth headers from the client side.
 */

export async function fetchSessions(): Promise<Session[]> {
  const { apiUrl } = useSettingsStore.getState()
  try {
    const res = await fetch(`${apiUrl}/api/sessions`)
    if (!res.ok) throw new Error('Failed to fetch sessions')
    const data = await res.json()
    return (data.items || []).map((item: any) => ({
      ...item,
      id: item.id || item.session_id
    }))
  } catch (error) {
    console.error(error)
    return []
  }
}

export async function fetchSessionMessages(sessionId: string): Promise<Message[]> {
  const { apiUrl } = useSettingsStore.getState()
  try {
    const res = await fetch(`${apiUrl}/api/sessions/${sessionId}/messages`)
    if (!res.ok) throw new Error('Failed to fetch messages')
    const data = await res.json()
    const msgs = data.items || []
    return msgs.filter((msg: any) => {
      if (msg.role === 'tool') return false
      if (!msg.content) return false
      
      const content = msg.content.trim()
      if ((content.startsWith('{') && content.endsWith('}')) || (content.startsWith('[') && content.endsWith(']'))) {
        try {
          JSON.parse(content)
          return false // hide raw JSON chunks
        } catch {
          return true
        }
      }
      return true
    })
  } catch (error) {
    console.error(error)
    return []
  }
}

export interface Skill {
  name: string
  description: string
  category: string | null
  isTool?: boolean
}

export interface RegistrySkill {
  id: string
  name: string
  installs: number
  source: string
}

export async function fetchRegistrySkills(query: string, limit: number = 40): Promise<RegistrySkill[]> {
  try {
    const actualQuery = query.trim().length >= 2 ? query.trim() : 'ai';
    const res = await fetch(`/api/skills-registry/search?q=${encodeURIComponent(actualQuery)}&limit=${limit}`);
    
    if (!res.ok) return [];
    const data = await res.json()
    return data.skills || []
  } catch {
    return []
  }
}

export async function fetchLocalSkillsCLI(): Promise<Skill[]> {
  try {
    const res = await fetch(`/api/local-skills`)
    if (!res.ok) return []
    const data = await res.json()
    return (data || []).map((s: any) => ({
      name: s.name,
      description: s.description || 'Custom local skill',
      category: 'skill',
      isTool: false
    }))
  } catch {
    return []
  }
}

export async function fetchSkillContent(name: string): Promise<string | null> {
  try {
    const res = await fetch(`/api/local-skills/content?name=${encodeURIComponent(name)}`)
    if (res.ok) return await res.text()
    return null
  } catch {
    return null
  }
}

export async function installSkill(source: string, skill: string = '*'): Promise<{success: boolean, error?: string}> {
  try {
    const res = await fetch(`/api/local-skills/install`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, skill })
    })
    const data = await res.json()
    if (!res.ok || !data.success) throw new Error(data.error || data.stderr || 'Installation failed')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function createLocalSkill(name: string): Promise<{success: boolean, error?: string}> {
  try {
    const res = await fetch(`/api/local-skills/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    })
    const data = await res.json()
    if (!res.ok || !data.success) throw new Error(data.error || data.stderr || 'Init failed')
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export const AVAILABLE_TOOLS: Skill[] = [
  { name: 'browser', description: 'Interact with web pages, navigate, and extract content', category: 'core', isTool: true },
  { name: 'clarify', description: 'Ask the user clarifying questions when lacking information', category: 'core', isTool: true },
  { name: 'code_execution', description: 'Execute Python, Node.js, bash, and other scripts safely', category: 'code', isTool: true },
  { name: 'cronjob', description: 'Schedule recurring background tasks', category: 'system', isTool: true },
  { name: 'delegation', description: 'Delegate complex subtasks to parallel sub-agents', category: 'agents', isTool: true },
  { name: 'file', description: 'Read, write, edit, and search local files', category: 'core', isTool: true },
  { name: 'image_gen', description: 'Generate images using AI models', category: 'media', isTool: true },
  { name: 'memory', description: 'Store and retrieve long-term user preferences and context', category: 'core', isTool: true },
  { name: 'moa', description: 'Mixture of Experts - consult multiple models for best answer', category: 'agents', isTool: true },
  { name: 'session_search', description: 'Search through past conversation history', category: 'core', isTool: true },
  { name: 'terminal', description: 'Execute command line operations in the system shell', category: 'system', isTool: true },
  { name: 'todo', description: 'Manage task lists and project tracking', category: 'productivity', isTool: true },
  { name: 'tts', description: 'Convert text to spoken audio', category: 'media', isTool: true },
  { name: 'vision', description: 'Analyze images and visual content', category: 'media', isTool: true },
  { name: 'web', description: 'Perform internet searches for real-time information', category: 'core', isTool: true }
]

export async function fetchSkills(): Promise<Skill[]> {
  const { apiUrl } = useSettingsStore.getState()
  try {
    let backendSkills: Skill[] = []
    try {
      const res = await fetch(`${apiUrl}/api/skills`)
      if (res.ok) {
        const data = await res.json()
        backendSkills = (data.skills || []).map((s: any) => ({ ...s, isTool: false }))
      }
    } catch (e) {
      console.warn('Hermes /api/skills not available', e)
    }
    
    // Fetch CLI installed skills 
    const cliSkills = await fetchLocalSkillsCLI()
    
    // Merge de-duplicating by name
    const combined = [...backendSkills, ...cliSkills]
    const uniqueSkills = combined.filter((s, index, self) => 
      index === self.findIndex((t) => t.name === s.name)
    )

    return [...uniqueSkills, ...AVAILABLE_TOOLS]
  } catch (error) {
    console.error(error)
    return AVAILABLE_TOOLS
  }
}

export async function createSession(title: string): Promise<Session | null> {
  const { apiUrl } = useSettingsStore.getState()
  try {
    const res = await fetch(`${apiUrl}/api/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, type: 'chat' })
    })
    if (!res.ok) {
      const errorBody = await res.text().catch(() => 'no body')
      throw new Error(`Failed to create session: ${res.status} ${res.statusText} - ${errorBody}`)
    }
    const data = await res.json()
    const sessionData = data.session || data
    return {
      ...sessionData,
      id: sessionData.id || sessionData.session_id
    }
  } catch (error) {
    console.error(error)
    return null
  }
}

export async function renameSession(sessionId: string, title: string): Promise<boolean> {
  const { apiUrl } = useSettingsStore.getState()
  try {
    const res = await fetch(`${apiUrl}/api/sessions/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    })
    return res.ok
  } catch (error) {
    console.error(error)
    return false
  }
}

export async function deleteSessionAPI(sessionId: string): Promise<boolean> {
  const { apiUrl } = useSettingsStore.getState()
  try {
    const res = await fetch(`${apiUrl}/api/sessions/${sessionId}`, {
      method: 'DELETE',
    })
    return res.ok
  } catch (error) {
    console.error(error)
    return false
  }
}

export async function generateAndSetSessionTitle(actualSessionId: string, messages: Message[]): Promise<string | null> {
  const { apiUrl } = useSettingsStore.getState()
  try {
    if (messages.length < 2) return null;

    // 1. Create temporary session
    const tempSession = await createSession('Temp Title Gen');
    if (!tempSession) return null;
    
    // 2. Safely capture the first prompt and reply
    const chatContext = messages.slice(0, 3).map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n\n');
    const systemPrompt = "IMPORTANT: You are a title generation assistant. Your ONLY job is to generate a short 3-5 word title for the conversation provided. Do not include quotes, markdown, prefixes, or conversational text. Return ONLY the title string.";
    
    const response = await fetch(`${apiUrl}/api/sessions/${tempSession.id}/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: chatContext, system_message: systemPrompt })
    });
    
    if (!response.body) {
      await deleteSessionAPI(tempSession.id);
      return null;
    }
    
    // 3. Parse streaming response to extract the title
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let generatedTitle = '';
    let sseBuffer = '';
    let currentEventType = '';
      
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      sseBuffer += decoder.decode(value, { stream: true });
      const lines = sseBuffer.split('\n');
      sseBuffer = lines.pop() || '';
      
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('event:')) {
          currentEventType = trimmed.slice(6).trim();
          continue;
        }
        if (trimmed.startsWith('data:')) {
          const dataStr = trimmed.slice(5).trim();
          if (!dataStr || dataStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(dataStr);
            if ((currentEventType === 'assistant.delta' || parsed.event === 'assistant.delta') && parsed.delta) {
              generatedTitle += parsed.delta;
            }
          } catch (e) {}
        }
        if (trimmed === '') currentEventType = '';
      }
    }
    
    // 4. Cleanup
    await deleteSessionAPI(tempSession.id);
    
    generatedTitle = generatedTitle.trim().replace(/^["']|["']$/g, '').trim();
    if (generatedTitle && generatedTitle.length > 0) {
      const cleanTitle = generatedTitle.length > 40 ? generatedTitle.slice(0, 40) + '...' : generatedTitle;
      await renameSession(actualSessionId, cleanTitle);
      return cleanTitle;
    }
    
    return null;
  } catch (error) {
    console.error('Title generation failed', error);
    return null;
  }
}
