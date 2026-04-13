import { useState, useEffect } from 'react'
import { Store, Search, Zap, Terminal, Download, Trash2, CheckCircle2, Loader2, CloudDownload, PackageOpen } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSettingsStore } from '../../store/useSettingsStore'
import { fetchSkills, fetchRegistrySkills, installSkill, type Skill, type RegistrySkill } from '../../api/hermes'

type DisplaySkill = Skill & { isRemote?: boolean; registryData?: RegistrySkill }

export function AgentStore() {
  const [skills, setSkills] = useState<DisplaySkill[]>([])
  const [registrySkills, setRegistrySkills] = useState<RegistrySkill[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSearchingRegistry, setIsSearchingRegistry] = useState(false)
  const [installingStatus, setInstallingStatus] = useState<Record<string, boolean>>({})
  
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [activeTab, setActiveTab] = useState<'installed' | 'discover'>('installed')
  
  const { uninstalledPlugins, togglePluginStatus } = useSettingsStore()

  const loadLocalSkills = async () => {
    const fetched = await fetchSkills()
    setSkills(fetched)
    setIsLoading(false)
  }

  useEffect(() => {
    loadLocalSkills()
  }, [])

  // Debounced registry search or top 40
  useEffect(() => {
    if (activeTab === 'discover') {
      if (searchQuery.length >= 2) {
        setIsSearchingRegistry(true)
        const timer = setTimeout(async () => {
          const results = await fetchRegistrySkills(searchQuery)
          setRegistrySkills(results)
          setIsSearchingRegistry(false)
        }, 350)
        return () => clearTimeout(timer)
      } else if (searchQuery.length === 0) {
        setIsSearchingRegistry(true)
        fetchRegistrySkills('').then(results => {
          setRegistrySkills(results)
          setIsSearchingRegistry(false)
        })
      } else {
        setRegistrySkills([])
      }
    } else {
      setRegistrySkills([])
      setIsSearchingRegistry(false)
    }
  }, [searchQuery, activeTab])

  const handleInstallRemote = async (regSkill: RegistrySkill) => {
    setInstallingStatus(prev => ({ ...prev, [regSkill.id]: true }))
    const res = await installSkill(regSkill.source || regSkill.id, regSkill.name)
    if (res.success) {
      await loadLocalSkills() // Refresh list so it moves from Remote to Local
    } else {
      alert('Failed to install: ' + res.error)
    }
    setInstallingStatus(prev => ({ ...prev, [regSkill.id]: false }))
  }

  const safeUninstalled = uninstalledPlugins || []
  const localSkillsIncluded = new Set(skills.map(s => s.name.toLowerCase()))
  
  const remoteDisplaySkills: DisplaySkill[] = registrySkills
    .filter(rs => !localSkillsIncluded.has(rs.name.toLowerCase()))
    .map(rs => ({
      name: rs.name,
      description: `Remote skill from ${rs.source || rs.id}. Installs: ${rs.installs}`,
      category: 'registry',
      isTool: false,
      isRemote: true,
      registryData: rs
    }))

  const displaySource = activeTab === 'installed' ? skills : remoteDisplaySkills
  
  const categories = activeTab === 'installed' 
    ? ['all', ...Array.from(new Set(skills.map(s => s.category || 'other')))] 
    : []

  const filteredSkills = displaySource.filter(skill => {
    const matchesSearch = skill.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          skill.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = activeTab === 'installed'
      ? (selectedCategory === 'all' || (skill.category || 'other') === selectedCategory)
      : true
    return matchesSearch && matchesCategory
  })

  // Sort: Local Installed first for 'installed', or by popularity for 'discover'
  const sortedSkills = [...filteredSkills].sort((a, b) => {
    if (activeTab === 'installed') {
      const aInstalled = !a.isRemote && !safeUninstalled.includes(a.name)
      const bInstalled = !b.isRemote && !safeUninstalled.includes(b.name)
      
      // 1. Installed Local skills/tools first
      if (aInstalled && !bInstalled) return -1
      if (!aInstalled && bInstalled) return 1
      
      return a.name.localeCompare(b.name)
    } else {
      return (b.registryData?.installs || 0) - (a.registryData?.installs || 0)
    }
  })

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none" />
      
      <div className="flex-1 overflow-y-auto px-6 md:px-12 pb-24 custom-scrollbar">
        <div className="max-w-6xl mx-auto pt-20">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 mb-3"
              >
                <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/20 text-white">
                  <Store size={24} />
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-foreground">Plugin Store</h1>
              </motion.div>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="text-foreground/50 text-lg max-w-2xl"
              >
                Discover and manage capabilities for your workspace. Install new tools or pull agentic skills from the registry.
              </motion.p>
            </div>
            
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="flex items-center gap-1 bg-secondary/50 p-1 rounded-xl border border-border/50"
            >
              <button
                onClick={() => { setActiveTab('installed'); setSearchQuery(''); setSelectedCategory('all') }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'installed' 
                    ? 'bg-background shadow text-foreground' 
                    : 'text-foreground/60 hover:text-foreground'
                }`}
              >
                Installed
              </button>
              <button
                onClick={() => { setActiveTab('discover'); setSearchQuery('') }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === 'discover' 
                    ? 'bg-background shadow text-foreground' 
                    : 'text-foreground/60 hover:text-foreground'
                }`}
              >
                Discover New
              </button>
            </motion.div>
          </div>

          {/* Filters & Search */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col gap-4 mb-8 sticky top-0 z-20 bg-background/95 backdrop-blur-2xl py-4 -mx-6 px-6 md:-mx-12 md:px-12 border-b border-border/50"
          >
            <div className="relative w-full max-w-3xl">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/40" />
              <input
                type="text"
                placeholder={activeTab === 'installed' ? "Search your installed skills and tools..." : "Search the remote registry for new skills to install..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded-xl py-3 pl-11 pr-11 text-sm outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-foreground/40"
              />
              {isSearchingRegistry && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500 animate-spin">
                  <Loader2 size={18} />
                </div>
              )}
            </div>
            
            {activeTab === 'installed' && (
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium capitalize transition-all duration-200 ${
                      selectedCategory === cat
                        ? 'bg-foreground text-background shadow-md'
                        : 'bg-secondary/50 text-foreground/60 hover:bg-secondary hover:text-foreground border border-border/50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-secondary/30 rounded-3xl h-64 animate-pulse border border-border/50" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              <AnimatePresence>
                {sortedSkills.map((item, idx) => {
                  const isInstalled = !item.isRemote && !safeUninstalled.includes(item.name)
                  const isInstallPending = item.isRemote && item.registryData && installingStatus[item.registryData.id]
                  
                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ delay: idx * 0.02, duration: 0.2 }}
                      key={item.isRemote ? `remote-${item.name}` : `local-${item.name}`}
                      className={`relative flex flex-col p-6 rounded-3xl border transition-all duration-300 overflow-hidden ${
                        isInstalled 
                          ? 'bg-secondary/40 border-border/70 shadow-sm hover:shadow-md' 
                          : 'bg-background border-border/40 hover:border-black/20 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4 relative z-10">
                        <div className={`p-3 rounded-2xl ${
                          item.isRemote
                            ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                            : item.isTool 
                              ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400' 
                              : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        }`}>
                          {item.isRemote ? <CloudDownload size={22} /> : item.isTool ? <Terminal size={22} /> : <Zap size={22} />}
                        </div>
                        
                        {isInstalled && (
                          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                            <CheckCircle2 size={12} /> Installed
                          </div>
                        )}
                        {!isInstalled && item.registryData && (
                           <div className="flex items-center gap-1.5 text-xs font-medium text-foreground/50 bg-secondary px-2.5 py-1 rounded-full">
                             {item.registryData.installs >= 1000 
                               ? (item.registryData.installs / 1000).toFixed(1) + 'k' 
                               : item.registryData.installs} dls
                           </div>
                        )}
                      </div>

                      <div className="mb-2 relative z-10">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-semibold tracking-tight truncate">{item.name}</h3>
                          <span className="text-[10px] uppercase font-mono tracking-wider font-semibold opacity-40 bg-foreground/5 px-2 py-0.5 rounded ml-auto flex-shrink-0">
                            {item.category || 'other'}
                          </span>
                        </div>
                        <p className="text-sm text-foreground/50 leading-relaxed line-clamp-3 min-h-[60px]">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-auto pt-6 relative z-10">
                        {isInstalled ? (
                          <button 
                            onClick={() => togglePluginStatus(item.name)}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium text-destructive/80 hover:text-destructive hover:bg-destructive/10 transition-colors border border-transparent hover:border-destructive/20"
                          >
                            <Trash2 size={16} />
                            Uninstall
                          </button>
                        ) : item.isRemote ? (
                          <button 
                            onClick={() => item.registryData && handleInstallRemote(item.registryData)}
                            disabled={isInstallPending}
                            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
                              isInstallPending 
                              ? 'bg-secondary text-foreground opacity-70 cursor-not-allowed'
                              : 'bg-primary text-primary-foreground shadow-md hover:scale-[1.02] active:scale-95'
                            }`}
                          >
                            {isInstallPending ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
                            {isInstallPending ? 'Installing...' : 'Install Skill'}
                          </button>
                        ) : (
                          <button 
                            onClick={() => togglePluginStatus(item.name)}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium bg-foreground text-background shadow-md hover:scale-[1.02] active:scale-95 transition-all"
                          >
                            <Download size={16} />
                            Install {item.isTool ? 'Tool' : 'Skill'}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )}

          {!isLoading && filteredSkills.length === 0 && (
            <div className="text-center py-24">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary text-foreground/30 mb-6">
                {activeTab === 'discover' && !searchQuery ? <PackageOpen size={24} /> : <Search size={24} />}
              </div>
              <h3 className="text-xl font-medium mb-2">
                {activeTab === 'discover' && !searchQuery 
                  ? "Discover New Skills" 
                  : "No plugins found"}
              </h3>
              <p className="text-foreground/50 max-w-sm mx-auto">
                {activeTab === 'discover' && !searchQuery
                  ? "Type above to search thousands of remote skills in the registry."
                  : "Try adjusting your search or category filters to find what you're looking for."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
