import { useEffect, useState, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Send, Bot, Mic, Zap, Search, X, Terminal, Lightbulb, Paperclip, FileText, Square, Loader2, Copy, Check } from 'lucide-react'
import { useSessionStore } from '../../store/useSessionStore'
import type { Message } from '../../store/useSessionStore'
import { useSettingsStore } from '../../store/useSettingsStore'
import { fetchSessionMessages, fetchSkills, fetchSkillContent, generateAndSetSessionTitle, type Skill } from '../../api/hermes'
import { motion, AnimatePresence } from 'framer-motion'

// Add types for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export interface Attachment {
  file: File;
  name: string;
  type: string;
  content: string;
  size: number;
}

const TableWithCopy = (props: any) => {
  const tableRef = useRef<HTMLTableElement>(null)
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (!tableRef.current) return
    
    const rows = Array.from(tableRef.current.querySelectorAll('tr'))
    let markdownTable = ''
    
    rows.forEach((row, index) => {
      const cells = Array.from(row.querySelectorAll('th, td'))
      const textRow = '| ' + cells.map(cell => cell.textContent?.trim() || '').join(' | ') + ' |'
      markdownTable += textRow + '\n'
      
      // Add standard separator under header row
      if (index === 0 && row.querySelector('th')) {
        const separator = '| ' + cells.map(() => '---').join(' | ') + ' |'
        markdownTable += separator + '\n'
      }
    })

    navigator.clipboard.writeText(markdownTable)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="group w-full my-6 flex flex-col items-end gap-2">
      <div className="h-8 flex items-end">
        <button
          onClick={handleCopy}
          className="opacity-0 group-hover:opacity-100 bg-secondary hover:bg-secondary/80 border border-border/50 text-foreground px-3 py-1.5 rounded-md text-xs font-medium transition-all shadow-sm flex items-center gap-1.5"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5 text-foreground/70" />}
          {copied ? 'Copied!' : 'Copy Table'}
        </button>
      </div>
      <div className="overflow-x-auto w-full rounded-lg border border-border/50 bg-secondary/10 custom-scrollbar">
        <table ref={tableRef} className="min-w-full text-sm text-left m-0 border-collapse" {...props} />
      </div>
    </div>
  )
}

const MessageBubble = ({ msg, isStreaming }: { msg: Message, isStreaming: boolean }) => {
  const [expanded, setExpanded] = useState(false)
  const isUser = msg.role === 'user'
  const needsTruncation = isUser && msg.content && msg.content.length > 200

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-8`}
    >
      <div
        className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 text-[0.95rem] leading-relaxed relative ${
          isUser
            ? 'bg-gradient-to-br from-blue-600 to-blue-500 text-white/95 rounded-br-md shadow-lg shadow-blue-500/10'
            : 'bg-secondary/50 dark:bg-white/5 text-foreground rounded-bl-md border border-border/50'
        }`}
      >
        {msg.role === 'assistant' && !msg.content && isStreaming && (
          <div className="flex items-center gap-3 py-1.5 opacity-80">
            <Loader2 className="w-5 h-5 animate-spin text-blue-500 dark:text-blue-400" />
            <span className="text-sm font-medium animate-pulse text-foreground/80">Agent is functioning...</span>
          </div>
        )}
        
        {msg.content && (
          <>
            <div className={`prose dark:prose-invert max-w-none prose-p:leading-relaxed prose-pre:p-0 prose-pre:bg-transparent ${isUser ? 'prose-p:text-white/95' : ''} ${!expanded && needsTruncation ? 'max-h-[140px] overflow-hidden' : ''}`}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkBreaks]}
                components={{
                  table(props) {
                    return <TableWithCopy {...props} />
                  },
                  th(props) {
                    return <th className="px-4 py-3 bg-secondary/30 font-semibold border-b border-border/50 whitespace-nowrap text-foreground" {...props} />
                  },
                  td(props) {
                    const { children, ...rest } = props as any
                    return (
                      <td className="px-4 py-3 border-b border-border/50 min-w-[120px] max-w-[300px] align-top" {...rest}>
                        <div className="max-h-[150px] overflow-y-auto custom-scrollbar pr-2">
                          {children}
                        </div>
                      </td>
                    )
                  },
                  code(props) {
                    const {children, className, node, ref, ...rest} = props as any
                    const match = /language-(\w+)/.exec(className || '')
                    const isInline = !match && !String(children).includes('\n')
                    return !isInline ? (
                      <div className="group relative mt-4 mb-4 rounded-xl overflow-hidden bg-[#1e1e1e] border border-white/10 shadow-lg">
                        <button 
                          onClick={() => navigator.clipboard.writeText(String(children))}
                          className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 bg-white/10 hover:bg-white/20 text-white px-2 py-1 rounded-md text-xs font-medium backdrop-blur-md transition-all z-10 block"
                        >
                          Copy
                        </button>
                        <SyntaxHighlighter
                          {...rest}
                          PreTag="div"
                          children={String(children).replace(/\n$/, '')}
                          language={match?.[1] || 'text'}
                          style={vscDarkPlus}
                          customStyle={{ margin: 0, padding: '1.25rem', backgroundColor: 'transparent' }}
                        />
                      </div>
                    ) : (
                      <code {...rest} className={`rounded px-1.5 py-0.5 text-sm font-mono ${isUser ? 'bg-black/20 text-blue-50' : 'bg-black/5 dark:bg-white/10 text-pink-600 dark:text-pink-400'}`}>
                        {children}
                      </code>
                    )
                  }
                }}
              >
                {msg.role === 'assistant' && (msg.content.match(/```/g) || []).length % 2 !== 0
                  ? msg.content + '\n```'
                  : msg.content}
              </ReactMarkdown>
            </div>
            
            {!expanded && needsTruncation && (
              <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-blue-600 to-transparent flex items-end justify-center pb-2 rounded-br-md rounded-bl-2xl">
                <button 
                  onClick={() => setExpanded(true)} 
                  className="text-xs font-semibold px-4 py-1.5 bg-black/20 hover:bg-black/30 text-white rounded-full backdrop-blur-md transition-all shadow-sm"
                >
                  Show More
                </button>
              </div>
            )}
            
            {expanded && needsTruncation && (
              <div className="mt-4 flex justify-start border-t border-white/10 pt-3">
                <button 
                  onClick={() => setExpanded(false)} 
                  className="text-xs font-semibold px-4 py-1.5 bg-black/10 hover:bg-black/20 text-white rounded-full transition-all"
                >
                  Show Less
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  )
}

export function ChatWindow() {
  const { 
    activeSessionId,
    sessionMessages,
    sessionDrafts,
    sessionStreaming,
    setSessionMessages,
    addSessionMessage,
    updateLastSessionMessage,
    setSessionDraft,
    setSessionStreaming
  } = useSessionStore()
  const { apiUrl, uninstalledPlugins, setActiveView } = useSettingsStore()
  const [isListening, setIsListening] = useState(false)
  const [useTools, setUseTools] = useState(true)

  const messages = activeSessionId ? (sessionMessages[activeSessionId] || []) : []
  const input = activeSessionId ? (sessionDrafts[activeSessionId] || '') : ''
  const isStreaming = activeSessionId ? (sessionStreaming[activeSessionId] || false) : false
  const abortControllersRef = useRef<Record<string, AbortController>>({})

  const setInput = (val: string | ((prev: string) => string)) => {
    if (!activeSessionId) return
    const newVal = typeof val === 'function' ? val(input) : val
    setSessionDraft(activeSessionId, newVal)
  }

  // Slash command state
  const [availableSkills, setAvailableSkills] = useState<Skill[]>([])
  const [slashMenuOpen, setSlashMenuOpen] = useState(false)
  const [slashQuery, setSlashQuery] = useState('')
  const [slashIndex, setSlashIndex] = useState(0)
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null)
  
  // File attachments state
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const bottomRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  useEffect(() => {
    if (activeSessionId) {
      if (!useSessionStore.getState().sessionMessages[activeSessionId] && !useSessionStore.getState().sessionStreaming[activeSessionId]) {
        fetchSessionMessages(activeSessionId).then(msgs => {
          // Verify it hasn't somehow started streaming while we were fetching
          if (!useSessionStore.getState().sessionStreaming[activeSessionId]) {
            setSessionMessages(activeSessionId, msgs)
          }
        })
      }
    }
  }, [activeSessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    fetchSkills().then(setAvailableSkills)
  }, [])

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      
      let finalTranscriptStr = ''

      recognition.onresult = (event: any) => {
        let interimTranscript = ''
        let newFinal = ''
        
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            newFinal += event.results[i][0].transcript
          } else {
            interimTranscript += event.results[i][0].transcript
          }
        }
        
        if (newFinal) {
          finalTranscriptStr += newFinal
          setInput(() => {
            return finalTranscriptStr + interimTranscript
          })
        } else {
          setInput(finalTranscriptStr + interimTranscript)
        }
      }

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error)
        setIsListening(false)
      }

      recognition.onend = () => {
        setIsListening(false)
        finalTranscriptStr = ''
      }

      recognitionRef.current = recognition
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    } else {
      setInput('')
      recognitionRef.current?.start()
      setIsListening(true)
    }
  }

  const handleStop = () => {
    if (activeSessionId && abortControllersRef.current[activeSessionId]) {
      abortControllersRef.current[activeSessionId].abort()
      delete abortControllersRef.current[activeSessionId]
    }
    if (activeSessionId) {
      setSessionStreaming(activeSessionId, false)
    }
  }

  const handleSend = async () => {
    const targetSessionId = activeSessionId
    if ((!input.trim() && attachments.length === 0) || !targetSessionId || isStreaming) return

    // Stop listening if sending
    if (isListening) {
      toggleListening()
    }

    let finalInput = input
    if (attachments.length > 0) {
      const attachmentText = attachments.map(att => {
        if (att.type.startsWith('image/')) {
          return `\n\n![${att.name}](${att.content})`
        } else {
          return `\n\n**File Attachment: ${att.name}**\n\`\`\`\n${att.content}\n\`\`\`\n`
        }
      }).join('')
      finalInput += attachmentText
    }

    const userMessage: Message = { role: 'user', content: finalInput }
    addSessionMessage(targetSessionId, { role: 'user', content: input + (attachments.length ? `\n\n*[Attached ${attachments.length} file(s)]*` : '') })
    
    setInput('')
    setAttachments([])
    setSessionStreaming(targetSessionId, true)

    // Setup abort controller
    abortControllersRef.current[targetSessionId] = new AbortController()

    try {
      const payload: any = { message: userMessage.content }
      const baseSysMsg = "IMPORTANT: If you save, modify, or create any files using tools, you MUST explicitly state the absolute file path to the user in your response so they know exactly where it is located. If you only know the relative path, use a command like 'pwd' first to determine the absolute path."
      
      if (selectedSkill && useTools) {
        let skillContent = ''
        if (!selectedSkill.isTool) {
          skillContent = await fetchSkillContent(selectedSkill.name) || ''
        }
        
        if (skillContent) {
          payload.system_message = `${baseSysMsg}\n\nThe user has explicitly requested that you utilize the "${selectedSkill.name}" skill. \n\nSKILL DOCUMENTATION:\n---\n${skillContent}\n---\nPrioritize this capability.`
        } else {
          payload.system_message = `${baseSysMsg}\n\nThe user has explicitly requested that you utilize the "${selectedSkill.name}" ${selectedSkill.isTool ? 'tool' : 'skill/tool'} to fulfill their request. Prioritize this capability.`
        }
        setSelectedSkill(null)
      } else if (!useTools) {
        payload.system_message = `${baseSysMsg}\n\nIMPORTANT: For this turn, you MUST answer directly from your internal knowledge. DO NOT invoke any tools. You are functioning in 'Direct Answer' mode. Provide a complete, helpful text response.`
      } else {
        payload.system_message = baseSysMsg
      }

      const response = await fetch(`${apiUrl}/api/sessions/${targetSessionId}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: abortControllersRef.current[targetSessionId].signal
      })

      if (!response.body) throw new Error('No response body')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let assistantMsg = ''
      let sseBuffer = ''
      let currentEventType = ''
      
      addSessionMessage(targetSessionId, { role: 'assistant', content: '' })

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        sseBuffer += decoder.decode(value, { stream: true })
        const lines = sseBuffer.split('\n')
        // Keep the last (potentially incomplete) line in the buffer
        sseBuffer = lines.pop() || ''
        
        for (const line of lines) {
          const trimmed = line.trim()
          
          // Track the SSE event type
          if (trimmed.startsWith('event:')) {
            currentEventType = trimmed.slice(6).trim()
            continue
          }
          
          // Process data lines
          if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.slice(5).trim()
            if (!dataStr || dataStr === '[DONE]') continue
            
            try {
              const parsed = JSON.parse(dataStr)
              // Handle the delta — check both the SSE event type and inline event field
              if ((currentEventType === 'assistant.delta' || parsed.event === 'assistant.delta') && parsed.delta) {
                assistantMsg += parsed.delta
                updateLastSessionMessage(targetSessionId, assistantMsg)
              }
            } catch (e) {
              // incomplete JSON chunk, skip
            }
          }
          
          // Empty line resets event type (SSE spec)
          if (trimmed === '') {
            currentEventType = ''
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted by user')
      } else {
        console.error(err)
      }
    } finally {
      delete abortControllersRef.current[targetSessionId]
      setSessionStreaming(targetSessionId, false)
      // Cleanup empty assistant messages that might have been pushed
      const finalMsgs = useSessionStore.getState().sessionMessages[targetSessionId] || []
      const filtered = finalMsgs.filter(msg => {
        if (msg.role === 'assistant' && !msg.content.trim()) return false
        return true
      });
      useSessionStore.getState().setSessionMessages(targetSessionId, filtered)
      
      // Trigger background title generation if needed (e.g. 1 user prompt + 1 assistant reply)
      const activeSessionObj = useSessionStore.getState().sessions.find(s => s.id === targetSessionId)
      if (filtered.length >= 2 && filtered.length <= 4 && activeSessionObj && activeSessionObj.title.startsWith('New Chat -')) {
        generateAndSetSessionTitle(targetSessionId, filtered).then(newTitle => {
          if (newTitle) {
            useSessionStore.getState().updateSession(targetSessionId, { title: newTitle })
          }
        }).catch(console.error)
      }
    }
  }

  const storeSkill: Skill = { name: 'Plugin Store', description: 'Manage and install tools & skills', category: 'system', isTool: true }
  
  const HERMES_COMMANDS: Skill[] = [
    { name: '/clear', description: 'Clear screen and start a new session', category: 'system_cmd', isTool: true },
    { name: '/compress', description: 'Manually compress conversation context', category: 'system_cmd', isTool: true },
    { name: '/config', description: 'Show current configuration', category: 'system_cmd', isTool: true },
    { name: '/cron', description: 'Manage scheduled tasks', category: 'system_cmd', isTool: true },
    { name: '/branch', description: 'Branch the current session (explore a different path)', category: 'system_cmd', isTool: true },
    { name: '/background', description: 'Run a prompt in the background', category: 'system_cmd', isTool: true },
    { name: '/bg', description: 'Run a prompt in the background (alias for /background)', category: 'system_cmd', isTool: true },
    { name: '/btw', description: 'Ephemeral side question using session context (no tools, not persisted)', category: 'system_cmd', isTool: true },
    { name: '/browser', description: 'Connect browser tools to your live Chrome via CDP', category: 'system_cmd', isTool: true },
    { name: '/exit', description: 'Exit the CLI (alias for /quit)', category: 'system_cmd', isTool: true },
    { name: '/fork', description: 'Branch the current session (alias for /branch)', category: 'system_cmd', isTool: true },
    { name: '/gateway', description: 'Show gateway/messaging platform status (alias for /platforms)', category: 'system_cmd', isTool: true },
    { name: '/history', description: 'Show conversation history', category: 'system_cmd', isTool: true },
    { name: '/help', description: 'Show available commands', category: 'system_cmd', isTool: true },
    { name: '/insights', description: 'Show usage insights and analytics', category: 'system_cmd', isTool: true },
    { name: '/new', description: 'Start a new session (fresh session ID + history)', category: 'system_cmd', isTool: true },
    { name: '/profile', description: 'Show active profile name and home directory', category: 'system_cmd', isTool: true },
    { name: '/provider', description: 'Show available providers and current provider', category: 'system_cmd', isTool: true },
    { name: '/prompt', description: 'View/set custom system prompt', category: 'system_cmd', isTool: true },
    { name: '/personality', description: 'Set a predefined personality', category: 'system_cmd', isTool: true },
    { name: '/plugins', description: 'List installed plugins and their status', category: 'system_cmd', isTool: true },
    { name: '/platforms', description: 'Show gateway/messaging platform status', category: 'system_cmd', isTool: true },
    { name: '/paste', description: 'Check clipboard for an image and attach it', category: 'system_cmd', isTool: true },
    { name: '/queue', description: 'Queue a prompt for the next turn (doesn\'t interrupt)', category: 'system_cmd', isTool: true },
    { name: '/q', description: 'Exit the CLI (alias for /quit)', category: 'system_cmd', isTool: true },
    { name: '/quit', description: 'Exit the CLI', category: 'system_cmd', isTool: true },
    { name: '/reset', description: 'Start a new session (fresh session ID + history)', category: 'system_cmd', isTool: true },
    { name: '/retry', description: 'Retry the last message (resend to agent)', category: 'system_cmd', isTool: true },
    { name: '/rollback', description: 'List or restore filesystem checkpoints', category: 'system_cmd', isTool: true },
    { name: '/resume', description: 'Resume a previously-named session', category: 'system_cmd', isTool: true },
    { name: '/reasoning', description: 'Manage reasoning effort and display', category: 'system_cmd', isTool: true },
    { name: '/reload-mcp', description: 'Reload MCP servers from config', category: 'system_cmd', isTool: true },
    { name: '/reload_mcp', description: 'Reload MCP servers from config (alias for /reload-mcp)', category: 'system_cmd', isTool: true },
    { name: '/save', description: 'Save the current conversation', category: 'system_cmd', isTool: true },
    { name: '/stop', description: 'Kill all running background processes', category: 'system_cmd', isTool: true },
    { name: '/statusbar', description: 'Toggle the context/model status bar', category: 'system_cmd', isTool: true },
    { name: '/sb', description: 'Toggle the context/model status bar (alias for /statusbar)', category: 'system_cmd', isTool: true },
    { name: '/skin', description: 'Show or change the display skin/theme', category: 'system_cmd', isTool: true },
    { name: '/skills', description: 'Search, install, inspect, or manage skills', category: 'system_cmd', isTool: true },
    { name: '/title', description: 'Set a title for the current session', category: 'system_cmd', isTool: true },
    { name: '/tools', description: 'Manage tools', category: 'system_cmd', isTool: true },
    { name: '/undo', description: 'Remove the last user/assistant exchange', category: 'system_cmd', isTool: true },
    { name: '/usage', description: 'Show token usage for the current session', category: 'system_cmd', isTool: true },
    { name: '/verbose', description: 'Cycle tool progress display: off -> new -> all -> verbose', category: 'system_cmd', isTool: true },
    { name: '/voice', description: 'Toggle voice mode', category: 'system_cmd', isTool: true },
    { name: '/yolo', description: 'Toggle YOLO mode (skip all dangerous command approvals)', category: 'system_cmd', isTool: true },
  ]

  const activeSkills = availableSkills.filter(s => !(uninstalledPlugins || []).includes(s.name))
  const allSlashOptions = [...HERMES_COMMANDS, storeSkill, ...activeSkills]

  const filteredSkills = allSlashOptions
    .filter(s => {
      const q = slashQuery.toLowerCase()
      const rawName = s.name.toLowerCase()
      const cleanName = rawName.startsWith('/') ? rawName.slice(1) : rawName
      return cleanName.includes(q) || (s.description && s.description.toLowerCase().includes(q))
    })
    .sort((a, b) => {
      const query = slashQuery.toLowerCase()
      const aNameRaw = a.name.toLowerCase()
      const bNameRaw = b.name.toLowerCase()
      const aName = aNameRaw.startsWith('/') ? aNameRaw.slice(1) : aNameRaw
      const bName = bNameRaw.startsWith('/') ? bNameRaw.slice(1) : bNameRaw
      
      const aIsSys = a.category === 'system_cmd'
      const bIsSys = b.category === 'system_cmd'

      // Exact match
      if (aName === query && bName !== query) return -1
      if (bName === query && aName !== query) return 1
      
      // Starts with
      const aStarts = aName.startsWith(query)
      const bStarts = bName.startsWith(query)
      if (aStarts && !bStarts) return -1
      if (bStarts && !aStarts) return 1
      
      // If tied on 'starts with' or neither starts with, prefer system commands
      if (aIsSys && !bIsSys) return -1
      if (bIsSys && !aIsSys) return 1
      
      // Includes name
      const aIncludesName = aName.includes(query)
      const bIncludesName = bName.includes(query)
      if (aIncludesName && !bIncludesName) return -1
      if (bIncludesName && !aIncludesName) return 1
      
      return aName.localeCompare(bName)
    })

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    
    const maxImageSize = 5 * 1024 * 1024; // 5MB
    const maxTextSize = 1 * 1024 * 1024; // 1MB
    
    const newAttachments: Attachment[] = [];
    
    for (const file of Array.from(e.target.files)) {
      const isImage = file.type.startsWith('image/');
      
      if (isImage && file.size > maxImageSize) {
        alert(`Image ${file.name} is too large. Maximum size is 5MB.`);
        continue;
      }
      if (!isImage && file.size > maxTextSize) {
        alert(`File ${file.name} is too large. Maximum text file size is 1MB.`);
        continue;
      }
      
      try {
        const content = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          if (isImage) {
            reader.readAsDataURL(file);
          } else {
            reader.readAsText(file);
          }
        });
        
        newAttachments.push({
          file,
          name: file.name,
          type: file.type || 'text/plain',
          content,
          size: file.size
        });
      } catch (err) {
        console.error('Failed to read file', file.name, err);
      }
    }
    
    if (newAttachments.length > 0) {
      setAttachments(prev => [...prev, ...newAttachments]);
    }
    
    // reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  const removeAttachment = (indexToRemove: number) => {
    setAttachments(prev => prev.filter((_, index) => index !== indexToRemove));
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setInput(val)

    // Check for slash command at the end of input
    const lastWord = val.split(' ').pop()
    if (lastWord?.startsWith('/')) {
      setSlashMenuOpen(true)
      setSlashQuery(lastWord.slice(1))
      setSlashIndex(0)
    } else {
      setSlashMenuOpen(false)
    }
  }

  const selectSkill = (skill: Skill) => {
    if (skill.name === 'Plugin Store') {
      setActiveView('store')
      setSlashMenuOpen(false)
      setInput('')
      return
    }

    if (skill.category === 'system_cmd') {
      const words = input.split(' ')
      words.pop() // remove the slash command being typed
      const baseInput = words.join(' ') + (words.length > 0 ? ' ' : '')
      setInput(baseInput + skill.name + ' ')
      
      setSlashMenuOpen(false)
      setSlashQuery('')
      setSlashIndex(0)
      setTimeout(() => inputRef.current?.focus(), 10)
      return
    }

    setSelectedSkill(skill)
    setUseTools(true)
    
    // Remove the /slash query from input
    const words = input.split(' ')
    words.pop() // remove the last word which is the slash command
    setInput(words.join(' ') + (words.length > 0 ? ' ' : ''))
    
    setSlashMenuOpen(false)
    setSlashQuery('')
    setSlashIndex(0)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (slashMenuOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSlashIndex(prev => Math.min(prev + 1, filteredSkills.length - 1))
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSlashIndex(prev => Math.max(prev - 1, 0))
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        if (filteredSkills.length > 0) {
          selectSkill(filteredSkills[slashIndex])
        }
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setSlashMenuOpen(false)
        return
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (!activeSessionId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/60 w-full h-full relative overflow-hidden bg-gradient-to-br from-background to-secondary/20">
        <Bot size={64} className="mb-6 opacity-20" />
        <h2 className="text-2xl font-light tracking-tight text-foreground/40 mb-2">Hermes-Dash</h2>
        <p className="text-sm font-medium tracking-wide">Select or create a new session to begin</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full w-full relative">
      {/* Messages Area */}
      <div className="flex-1 overflow-hidden">
        <div className="max-w-4xl mx-auto h-full overflow-y-auto px-4 md:px-8 pt-20 pb-48 custom-scrollbar">
          <AnimatePresence>
            {messages.map((msg, idx) => (
              <MessageBubble 
                key={idx} 
                msg={msg} 
                isStreaming={isStreaming && idx === messages.length - 1} 
              />
            ))}
          </AnimatePresence>
          <div ref={bottomRef} className="h-4" />
        </div>
      </div>
      
      {/* Floating Input Island Area */}
      <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 bg-gradient-to-t from-background via-background/95 to-transparent pointer-events-none">
        
        <div className={`max-w-4xl mx-auto relative flex items-end rounded-2xl pointer-events-auto transition-all duration-300 ${isListening ? 'shadow-[0_0_30px_rgba(239,68,68,0.25)] ring-2 ring-red-500/60 translate-y-[-2px]' : 'shadow-2xl'}`}>
          <div className="absolute inset-0 bg-white/90 dark:bg-[#1a1a1e]/95 backdrop-blur-xl rounded-2xl border border-black/5 dark:border-white/10 -z-10" />
          
          {/* Slash Command Menu */}
          <AnimatePresence>
            {slashMenuOpen && filteredSkills.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute bottom-[100%] left-0 w-full max-h-64 overflow-y-auto mb-4 custom-scrollbar bg-white/90 dark:bg-[#1a1a1e]/95 backdrop-blur-2xl rounded-2xl border border-black/10 dark:border-white/10 shadow-2xl z-30 p-2"
              >
                <div className="text-xs font-semibold text-muted-foreground px-3 py-2 uppercase tracking-widest flex items-center gap-2">
                  <Search size={12} /> Find Skill/Tool
                </div>
                <div className="flex flex-col gap-1">
                  {filteredSkills.map((skill, idx) => (
                    <button
                      key={skill.name}
                      onClick={() => selectSkill(skill)}
                      className={`text-left px-3 py-2.5 rounded-xl transition-all duration-200 flex flex-col gap-1 ${
                        idx === slashIndex 
                          ? (skill.isTool ? 'bg-orange-500/10 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300' : 'bg-blue-500/10 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300')
                          : 'hover:bg-black/5 dark:hover:bg-white/5 text-foreground'
                      }`}
                      onMouseEnter={() => setSlashIndex(idx)}
                    >
                      <span className="font-semibold text-sm flex justify-between items-center w-full">
                        <span className="flex items-center gap-2">
                          {skill.isTool ? <Terminal size={14} className="opacity-70" /> : <Lightbulb size={14} className="opacity-70" />}
                          {skill.name}
                        </span>
                        {skill.category && <span className="text-[10px] uppercase font-bold opacity-40 px-2 py-0.5 rounded-full border border-current">{skill.category}</span>}
                      </span>
                      {skill.description && <span className="text-xs opacity-70 line-clamp-1">{skill.description}</span>}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Listening Indicator OVERLAY Badge */}
          <AnimatePresence>
            {isListening && (
              <motion.div 
                initial={{ opacity: 0, y: 15, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute -top-14 left-1/2 -translate-x-1/2 bg-gradient-to-r from-red-600 to-red-500 text-white px-5 py-2.5 rounded-full text-sm font-semibold flex items-center gap-3 shadow-lg shadow-red-500/30 z-20 border border-white/20"
              >
                <div className="flex items-end gap-1 h-4">
                  <motion.div animate={{ height: ["4px", "16px", "4px"] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-1.5 bg-white rounded-full" />
                  <motion.div animate={{ height: ["8px", "14px", "8px"] }} transition={{ repeat: Infinity, duration: 0.8 }} className="w-1.5 bg-white rounded-full" />
                  <motion.div animate={{ height: ["16px", "6px", "16px"] }} transition={{ repeat: Infinity, duration: 0.7 }} className="w-1.5 bg-white rounded-full" />
                  <motion.div animate={{ height: ["10px", "16px", "10px"] }} transition={{ repeat: Infinity, duration: 0.9 }} className="w-1.5 bg-white rounded-full" />
                </div>
                Listening to you...
              </motion.div>
            )}
          </AnimatePresence>

          <div className="w-full flex flex-col">
            {/* Selected Skill Pill */}
            <AnimatePresence>
              {selectedSkill && (
                <motion.div 
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginBottom: 8 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  className="px-5 pt-4 pb-0 flex"
                >
                  <div className={`inline-flex items-center gap-2 ${
                    selectedSkill.isTool
                      ? 'bg-gradient-to-r from-orange-600/10 to-amber-600/10 dark:from-orange-500/20 dark:to-amber-500/20 text-orange-700 dark:text-orange-400 border-orange-500/20'
                      : 'bg-gradient-to-r from-blue-600/10 to-indigo-600/10 dark:from-blue-500/20 dark:to-indigo-500/20 text-blue-700 dark:text-blue-400 border-blue-500/20'
                  } px-3 py-1.5 rounded-lg border text-sm font-medium`}>
                    {selectedSkill.isTool ? <Terminal size={14} className="opacity-70" /> : <Zap size={14} className="fill-blue-500/50" />}
                    Using {selectedSkill.isTool ? 'Tool' : 'Skill'}: {selectedSkill.name}
                    <button 
                      onClick={() => setSelectedSkill(null)}
                      className="ml-1 p-0.5 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Attachments Preview */}
            <AnimatePresence>
              {attachments.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="px-5 pt-3 pb-0 flex flex-wrap gap-2"
                >
                  {attachments.map((att, idx) => (
                    <div key={idx} className="relative group inline-flex items-center gap-2 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 p-1.5 pr-3 rounded-lg text-sm max-w-[200px]">
                      <div className="w-8 h-8 rounded-md overflow-hidden bg-black/10 dark:bg-white/10 flex items-center justify-center flex-shrink-0">
                        {att.type.startsWith('image/') ? (
                          <img src={att.content} alt={att.name} className="w-full h-full object-cover" />
                        ) : (
                          <FileText size={16} className="text-foreground/50" />
                        )}
                      </div>
                      <span className="truncate flex-1 font-medium text-xs font-mono opacity-80" title={att.name}>{att.name}</span>
                      <button 
                        onClick={() => removeAttachment(idx)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            
            <div className="flex items-end w-full">
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? "Say something..." : "Send a message to Hermes-Dash..."}
                className={`relative z-10 flex-1 w-full resize-none bg-transparent py-5 pl-5 pr-3 outline-none custom-scrollbar text-foreground placeholder:text-foreground/40 min-h-[72px] max-h-[240px] rounded-2xl overflow-y-auto transition-colors duration-300 pointer-events-auto ${isListening ? 'text-red-500 dark:text-red-400 font-medium' : ''}`}
                rows={1}
                disabled={isStreaming}
              />
              <div className="flex items-center gap-1.5 z-20 pb-3 pr-3 pl-1 shrink-0">
                <input 
                  type="file" 
                  multiple 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/png,image/jpeg,image/webp,image/gif,.txt,.md,.json,.csv"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="pointer-events-auto p-3 rounded-xl transition-all duration-300 flex items-center justify-center text-foreground/50 hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground"
                  title="Attach files (Images or Text)"
                >
                  <Paperclip size={18} />
                </button>
                <button
                  onClick={() => setUseTools(!useTools)}
                  className={`pointer-events-auto p-3 rounded-xl transition-all duration-300 flex items-center justify-center ${
                    useTools
                      ? 'bg-orange-500/10 text-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.2)]'
                      : 'text-foreground/50 hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground'
                  }`}
                  title={useTools ? "Tools On: Enables agents and external tools." : "Tools Off: Normal chat with an LLM. Features depend on the LLM used."}
                >
                  <Zap size={18} className={useTools ? 'fill-orange-500/50' : ''} />
                </button>
                <button
                  onClick={toggleListening}
                  className={`pointer-events-auto p-3 rounded-xl transition-all duration-300 flex items-center justify-center ${
                    isListening 
                      ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.6)] scale-110' 
                      : 'text-foreground/50 hover:bg-black/5 dark:hover:bg-white/5 hover:text-foreground'
                  }`}
                  title={isListening ? "Stop listening" : "Start Voice Typing"}
                >
                  <Mic size={18} className={isListening ? 'animate-pulse' : ''} />
                </button>
                <button 
                  onClick={isStreaming ? handleStop : handleSend}
                  disabled={!isStreaming && (!input.trim() && attachments.length === 0)}
                  className={`pointer-events-auto p-3 text-white rounded-xl transition-all duration-200 
                    ${isStreaming 
                      ? 'bg-red-500 hover:bg-red-600 hover:shadow-[0_0_15px_rgba(239,68,68,0.5)] animate-pulse' 
                      : 'bg-gradient-to-tr from-blue-600 to-blue-500 hover:shadow-[0_0_15px_rgba(37,99,235,0.5)] hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 disabled:hover:shadow-none'
                    }`}
                  title={isStreaming ? "Stop generation" : "Send message"}
                >
                  {isStreaming ? (
                    <Square fill="currentColor" size={18} />
                  ) : (
                    <Send size={18} className={!input.trim() && attachments.length === 0 ? 'opacity-50' : ''} />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className={`text-center mt-3 text-xs font-medium transition-colors ${isListening ? 'text-red-500/80' : 'text-foreground/30'}`}>
          {isListening ? "Speak clearly into your microphone" : "Shift+Enter for newline • Enter to send"}
        </div>
      </div>
    </div>
  )
}
