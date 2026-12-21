import { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Send, User, Server, LogOut, PanelLeftClose, PanelLeftOpen, Terminal, FileText, Download, MessageSquarePlus, Edit2, Check, X, MessageSquare, Menu, ChevronDown, ChevronUp, FolderOpen, MoreHorizontal, Copy, BookOpen, Scale, Loader2, Database, BrainCircuit, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ProductTour from './ProductTour'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import ThemeToggle from './ThemeToggle'
import ProfileModal from './ProfileModal'
import HankaLogo from './HankaLogo'

const StreamingMessage = ({ content = '', suggestedQuestions, onComplete, t, setInputValue, submitDirectQuery }) => {
    const safeContent = content || '';
    const [displayedContent, setDisplayedContent] = useState('');
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        if (!safeContent) {
            onComplete();
            return;
        }
        
        if (currentIndex < safeContent.length) {
            const timeout = setTimeout(() => {
                // stream 3 characters at a time for smooth but fast effect
                const nextIndex = Math.min(currentIndex + 3, safeContent.length);
                setDisplayedContent(safeContent.substring(0, nextIndex));
                setCurrentIndex(nextIndex);
            }, 10);
            return () => clearTimeout(timeout);
        } else if (currentIndex >= safeContent.length) {
            onComplete();
        }
    }, [currentIndex, safeContent, onComplete]);

    const isComplete = currentIndex >= safeContent.length;

    return (
        <div className="markdown-body" style={{ fontSize: '0.95rem', overflowX: 'auto' }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {displayedContent + (isComplete ? '' : ' ▍')}
            </ReactMarkdown>
            
            {/* SUGGESTED QUESTIONS CHIPS (Only show when streaming is complete) */}
            {isComplete && suggestedQuestions && suggestedQuestions.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1.5rem', animation: 'fadeIn 0.5s ease' }}>
                    <div style={{ fontSize: '0.75rem', color: '#a1a1aa', fontWeight: 600, letterSpacing: '0.5px' }}>{t('chat.suggested_questions')}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {suggestedQuestions.map((sq, i) => (
                            <button 
                                key={i}
                                onClick={() => {
                                    setInputValue(sq)
                                    submitDirectQuery(sq)
                                }}
                                style={{
                                    background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', color: '#60a5fa', borderRadius: '99px', padding: '0.5rem 1rem', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
                                }}
                                onMouseOver={e => { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)'; e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.5)' }}
                                onMouseOut={e => { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)'; e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.3)' }}
                            >
                                {sq}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ChatInterface() {
  const [tenantId, setTenantId] = useState(() => localStorage.getItem('rag_tenant') || '')
  const [threadId, setThreadId] = useState(() => localStorage.getItem('rag_session') || '')
  const { t } = useTranslation()
  const { isLight, c } = useTheme()
  const { showToast } = useToast()
  
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768)
  const [primaryVisible, setPrimaryVisible] = useState(window.innerWidth > 768)
  const [tenantFiles, setTenantFiles] = useState([])
  const [chatThreads, setChatThreads] = useState([])
  
  // New UI states
  const [activeView, setActiveView] = useState('chat') // 'chat' or 'knowledge_base'
  const [primaryExpanded, setPrimaryExpanded] = useState(false)
  const [kbExpanded, setKbExpanded] = useState(true)
  
  // Rename Modal states
  const [renameModalOpen, setRenameModalOpen] = useState(false)
  const [editingThreadId, setEditingThreadId] = useState(null)
  const [editTitle, setEditTitle] = useState("")
  
  // Copy feedback state
  const [copiedId, setCopiedId] = useState(null)

  // Approval Toast State
  const [showApprovalToast, setShowApprovalToast] = useState(false)
  const [approvalTime, setApprovalTime] = useState("")

  useEffect(() => {
    if (localStorage.getItem('rag_show_approved_toast') === 'true') {
      setShowApprovalToast(true)
      setApprovalTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }))
      localStorage.removeItem('rag_show_approved_toast')
      setTimeout(() => setShowApprovalToast(false), 8000)
    }
  }, [])

  // Agentic Loading states
  const loadingSteps = [
      { text: t('chat.init_secure_session'), icon: <Scale size={14} className="spin-slow" /> },
      { text: t('chat.scan_docs'), icon: <Search size={14} className="pulse" /> },
      { text: t('chat.extract_context'), icon: <Database size={14} className="pulse" /> },
      { text: t('chat.synth_response'), icon: <BrainCircuit size={14} className="pulse" /> }
  ]
  const [loadingStepIdx, setLoadingStepIdx] = useState(0)

  useEffect(() => {
      let interval;
      if (isLoading) {
          setLoadingStepIdx(0)
          interval = setInterval(() => {
              setLoadingStepIdx(prev => Math.min(prev + 1, loadingSteps.length - 1))
          }, 1800)
      }
      return () => clearInterval(interval)
  }, [isLoading])

  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!localStorage.getItem('rag_jwt')) {
        navigate('/login')
    }
    fetchFiles()
    fetchThreads()
  }, [navigate])

  const fetchFiles = async () => {
    try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/files`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` }
        })
        if (res.ok) setTenantFiles((await res.json()).files || [])
    } catch (err) { console.error(err) }
  }

  const fetchThreads = async () => {
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/chat/threads`, {
              headers: { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` }
          })
          if (res.ok) {
              const data = await res.json()
              setChatThreads(data.threads || [])
              
              if (!threadId && data.threads && data.threads.length > 0) {
                  const firstThread = data.threads[0].thread_id
                  setThreadId(firstThread)
                  localStorage.setItem('rag_session', firstThread)
              } else if (!threadId) {
                  handleNewChat()
              }
          }
      } catch (err) { console.error(err) }
  }

  const handleNewChat = () => {
      const newThreadId = `session_${tenantId}_${Math.random().toString(36).substr(2, 5)}`
      setThreadId(newThreadId)
      localStorage.setItem('rag_session', newThreadId)
      
      const greeting = t('chat.new_session_greeting').replace('{{tenant}}', tenantId.toUpperCase())
      setMessages([{ role: 'assistant', content: greeting }])
  }

  useEffect(() => {
    if (!threadId) return;
    const fetchHistory = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/history/${threadId}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` }
        })
        if (response.ok) {
          const data = await response.json()
          if (data.messages && data.messages.length > 0) {
            setMessages(data.messages)
          } else {
            const greeting = t('chat.return_session_greeting').replace('{{tenant}}', tenantId.toUpperCase())
            setMessages([{ role: 'assistant', content: greeting }])
          }
        }
      } catch (error) { console.error(error) }
    }
    fetchHistory()
  }, [threadId, tenantId])

  const handleDownload = async (fileId, filename) => {
      try {
          const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/files/download/${fileId}`, {
              headers: { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` }
          })
          if (response.ok) {
              const blob = await response.blob()
              const url = window.URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = filename
              document.body.appendChild(a)
              a.click()
              window.URL.revokeObjectURL(url)
              a.remove()
          } else showToast(t('chat.download_failed'), 'error')
      } catch (err) { console.error(err) }
  }

  const openRenameModal = (thread) => {
      setEditingThreadId(thread.thread_id)
      setEditTitle(thread.title)
      setRenameModalOpen(true)
  }

  const closeRenameModal = () => {
      setRenameModalOpen(false)
      setEditingThreadId(null)
      setEditTitle("")
  }

  const handleRename = async () => {
      if (!editTitle.trim()) {
          closeRenameModal()
          return
      }
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/chat/threads/${editingThreadId}`, {
              method: 'PUT',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}`
              },
              body: JSON.stringify({ title: editTitle })
          })
          if (res.ok) {
              setChatThreads(prev => prev.map(t => t.thread_id === editingThreadId ? { ...t, title: editTitle } : t))
          }
      } catch (err) { console.error(err) }
      closeRenameModal()
  }

  const handleLogout = () => {
    localStorage.removeItem('rag_jwt')
    localStorage.removeItem('rag_tenant')
    localStorage.removeItem('rag_session')
    localStorage.removeItem('rag_role')
    navigate('/login')
  }

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  useEffect(() => { scrollToBottom() }, [messages])

  const handleInput = (e) => {
    setInputValue(e.target.value)
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`
    }
  }
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!inputValue.trim() || isLoading) return

    const userMessage = inputValue.trim()
    setInputValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setIsLoading(true)

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}`
        },
        body: JSON.stringify({ q: userMessage, thread_id: threadId })
      })

      if (response.ok) {
        const data = await response.json()
        setMessages(prev => [...prev, { 
            role: 'assistant', 
            content: data.answer, 
            suggested_questions: data.suggested_questions || [],
            isNew: true
        }])
        if (messages.length <= 1) fetchThreads()
      } else {
        const errData = await response.json().catch(() => ({}))
        if (response.status === 402 && errData.detail) {
          setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ **Kuota Paket Tercapai:** ${errData.detail}` }])
        } else {
          throw new Error(errData.detail || "API request failed")
        }
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: t('chat.api_error') }])
    } finally {
      setIsLoading(false)
    }
  }

  const submitDirectQuery = async (queryText) => {
    if (!queryText.trim() || isLoading) return
    setInputValue('')
    setMessages(prev => [...prev, { role: 'user', content: queryText }])
    setIsLoading(true)

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}`
        },
        body: JSON.stringify({ q: queryText, thread_id: threadId })
      })

      if (response.ok) {
        const data = await response.json()
        setMessages(prev => [...prev, { 
            role: 'assistant', 
            content: data.answer, 
            suggested_questions: data.suggested_questions || [],
            isNew: true
        }])
        if (messages.length <= 1) fetchThreads()
      } else {
        const errData = await response.json().catch(() => ({}))
        if (response.status === 402 && errData.detail) {
          setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ **Kuota Paket Tercapai:** ${errData.detail}` }])
        } else {
          throw new Error(errData.detail || "API request failed")
        }
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ **Error:** Terjadi kesalahan saat menghubungi server.' }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopy = (text, id) => {
      navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
  }

  // Styles
  const primarySidebarWidth = !primaryVisible ? '0px' : (primaryExpanded ? '200px' : '60px')
  const visibleFiles = tenantFiles.slice(0, 5)
  const hasMoreFiles = tenantFiles.length > 5

  return (
    <div style={{ display: 'flex', width: '100%', height: '100vh', backgroundColor: c.bgChat, color: c.textMain, fontFamily: 'Inter, sans-serif', overflow: 'hidden', position: 'relative', transition: 'background-color 0.25s, color 0.25s' }}>
        <style>{`
          @keyframes slideDown {
            from { transform: translate(-50%, -100px); opacity: 0; }
            to { transform: translate(-50%, 0); opacity: 1; }
          }
        `}</style>

        {/* APPROVAL TOAST */}
        {showApprovalToast && (
            <div style={{
                position: 'absolute', top: '2rem', left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
                background: 'rgba(16, 185, 129, 0.95)', backdropFilter: 'blur(10px)',
                padding: '1rem 1.5rem', borderRadius: '0.75rem', color: '#fff',
                boxShadow: '0 10px 25px -5px rgba(16, 185, 129, 0.3)',
                display: 'flex', alignItems: 'center', gap: '1rem',
                animation: 'slideDown 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
            }}>
                <Check size={20} />
                <div>
                    <h4 style={{ margin: '0 0 0.15rem 0', fontSize: '0.95rem', fontWeight: 600 }}>Akses Diberikan!</h4>
                    <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.9 }}>Akun Anda telah disetujui oleh Admin pada pukul {approvalTime}.</p>
                </div>
                <button onClick={() => setShowApprovalToast(false)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', marginLeft: '1rem', opacity: 0.7 }}>
                    <X size={16} />
                </button>
            </div>
        )}
        
        {/* PRIMARY SIDEBAR (Expandable Navigation) */}
        <div className="primary-sidebar" style={{ 
            width: primarySidebarWidth, 
            opacity: primaryVisible ? 1 : 0,
            borderRight: primaryVisible ? `1px solid ${c.border}` : 'none', 
            display: 'flex', 
            flexDirection: 'column', 
            padding: '1rem 0', 
            background: c.bgChatSidebar,
            transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            overflow: 'hidden'
        }}>
            {/* Hamburger Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', padding: '0 1.1rem', marginBottom: '2rem', height: '28px', justifyContent: 'flex-start', overflow: 'hidden' }}>
                <button 
                    onClick={() => setPrimaryExpanded(!primaryExpanded)}
                    style={{ background: 'transparent', border: 'none', color: c.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0, minWidth: '24px' }}
                >
                    <Menu size={24} />
                </button>
                <span style={{ marginLeft: '1rem', color: '#3b82f6', fontWeight: 600, fontSize: '0.9rem', opacity: primaryExpanded ? 1 : 0, transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center' }}><Terminal size={20}/></span>
            </div>
            
            <button 
                onClick={() => {
                    setActiveView('chat');
                    if (window.innerWidth <= 768) {
                        setPrimaryExpanded(false);
                        setPrimaryVisible(false);
                        setSidebarOpen(false);
                    }
                }}
                style={{ 
                    background: activeView === 'chat' ? c.accentSoftBg : 'transparent', 
                    border: 'none', 
                    color: activeView === 'chat' ? c.accentText : c.textMuted, 
                    cursor: 'pointer', 
                    margin: '0 0.5rem 0.5rem', padding: '0.5rem 10px', borderRadius: '0.5rem',
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    justifyContent: 'flex-start',
                    overflow: 'hidden'
                }}
                title="Chat"
            >
                <MessageSquare size={24} style={{ minWidth: '24px' }} />
                <span style={{ whiteSpace: 'nowrap', fontWeight: 500, opacity: primaryExpanded ? 1 : 0, transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>Chat</span>
            </button>
            
            <button 
                onClick={() => {
                    setActiveView('knowledge_base');
                    if (window.innerWidth <= 768) {
                        setPrimaryExpanded(false);
                        setPrimaryVisible(false);
                        setSidebarOpen(false);
                    }
                }}
                className="tour-kb-tab"
                style={{ 
                    background: activeView === 'knowledge_base' ? 'rgba(16, 185, 129, 0.16)' : 'transparent', 
                    border: 'none', 
                    color: activeView === 'knowledge_base' ? '#10b981' : c.textMuted, 
                    cursor: 'pointer', 
                    margin: '0 0.5rem 1.5rem', padding: '0.5rem 10px', borderRadius: '0.5rem',
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    justifyContent: 'flex-start',
                    overflow: 'hidden'
                }}
                title="Knowledge Base"
            >
                <FolderOpen size={24} style={{ minWidth: '24px' }} />
                <span style={{ whiteSpace: 'nowrap', fontWeight: 500, opacity: primaryExpanded ? 1 : 0, transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>Knowledge Base</span>
            </button>
            
            <div style={{ flex: 1 }}></div>
            
            <button 
                onClick={() => navigate('/guide')}
                style={{ 
                    background: 'transparent', border: 'none', color: c.textMuted, cursor: 'pointer', 
                    margin: '0 0.5rem 0.5rem', padding: '0.5rem 10px', borderRadius: '0.5rem',
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    justifyContent: 'flex-start',
                    overflow: 'hidden'
                }}
                title={t('chat.btn_docs')}
            >
                <BookOpen size={24} style={{ minWidth: '24px' }} />
                <span style={{ whiteSpace: 'nowrap', fontWeight: 500, opacity: primaryExpanded ? 1 : 0, transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>{t('chat.btn_docs')}</span>
            </button>
            
            <button 
                onClick={() => setProfileOpen(true)}
                style={{ 
                    background: 'transparent', border: 'none', color: c.textBody, cursor: 'pointer', 
                    margin: '0 0.5rem', padding: '0.5rem 10px', borderRadius: '0.5rem',
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    justifyContent: 'flex-start',
                    overflow: 'hidden'
                }}
                title={t('chat.btn_profile')}
            >
                <User size={24} style={{ minWidth: '24px' }} />
                <span style={{ whiteSpace: 'nowrap', fontWeight: 500, opacity: primaryExpanded ? 1 : 0, transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>{t('chat.btn_profile')}</span>
            </button>

            <button 
                onClick={handleLogout}
                style={{ 
                    background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', 
                    margin: '0 0.5rem', padding: '0.5rem 10px', borderRadius: '0.5rem',
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    justifyContent: 'flex-start',
                    overflow: 'hidden'
                }}
                title={t('chat.btn_logout')}
            >
                <LogOut size={24} style={{ minWidth: '24px' }} />
                <span style={{ whiteSpace: 'nowrap', fontWeight: 500, opacity: primaryExpanded ? 1 : 0, transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>{t('chat.btn_logout')}</span>
            </button>
        </div>
        
        {/* SECONDARY SIDEBAR (Context & History) */}
        <div className="secondary-sidebar" style={{ 
            width: sidebarOpen ? '280px' : '0px', 
            opacity: sidebarOpen ? 1 : 0,
            borderRight: sidebarOpen ? `1px solid ${c.border}` : 'none', 
            display: 'flex', flexDirection: 'column', background: c.bgChatSidebar,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            overflow: 'hidden',
            whiteSpace: 'nowrap'
        }}>
            {sidebarOpen && (
                <>
                    <div style={{ padding: '1.5rem 1rem', borderBottom: `1px solid ${c.border}`, position: 'relative' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontSize: '0.75rem', color: c.textMuted, fontWeight: 600, letterSpacing: '1px', marginBottom: '0.5rem' }}>WORKSPACE</div>
                            <button className="mobile-only-close" onClick={() => { setSidebarOpen(false); setPrimaryVisible(false); }} style={{ background: 'none', border: 'none', color: c.textMuted, cursor: 'pointer', display: 'none' }}>
                                <X size={18} />
                            </button>
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '1rem', textTransform: 'uppercase', color: c.textMain }}>{tenantId}</div>
                        <div style={{ fontSize: '0.7rem', color: c.textFaint, marginTop: '0.25rem', fontFamily: 'monospace' }}>Session: {threadId.substring(0,16)}...</div>
                    </div>
                    
                    <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column' }}>
                        
                        {/* CHAT HISTORY SECTION */}
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.75rem', color: c.textMuted, fontWeight: 600, letterSpacing: '1px', marginBottom: '1rem' }}>{t('chat.chat_history')}</div>
                            
                            {/* NEW CHAT BUTTON */}
                            <button 
                                className="tour-new-chat"
                                onClick={() => {
                                    handleNewChat()
                                    setActiveView('chat')
                                    if (window.innerWidth <= 768) {
                                        setSidebarOpen(false)
                                        setPrimaryVisible(false)
                                    }
                                }}
                                style={{ 
                                    width: '100%',
                                    background: c.accentSoftBg, 
                                    border: '1px dashed rgba(59, 130, 246, 0.4)', 
                                    color: c.accentText, 
                                    cursor: 'pointer', 
                                    padding: '0.75rem', borderRadius: '0.5rem',
                                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                                    marginBottom: '1rem',
                                    transition: 'all 0.2s',
                                    fontWeight: 500
                                }}
                            >
                                <MessageSquarePlus size={18} /> {t('chat.new_chat')}
                            </button>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '2rem' }}>
                            {chatThreads.map(t => (
                                <div 
                                    key={t.thread_id} 
                                    style={{ 
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                                        padding: '0.6rem', borderRadius: '0.5rem', cursor: 'pointer',
                                        background: t.thread_id === threadId ? c.accentSoftBg : 'transparent',
                                        color: t.thread_id === threadId ? c.textMain : c.textMuted
                                    }}
                                    onClick={() => {
                                        setThreadId(t.thread_id)
                                        localStorage.setItem('rag_session', t.thread_id)
                                        setActiveView('chat')
                                        if (window.innerWidth <= 768) {
                                            setSidebarOpen(false)
                                            setPrimaryVisible(false)
                                        }
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                                        <MessageSquare size={14} style={{ minWidth: '14px' }} />
                                        <span style={{ fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {t.title || t('chat.new_chat')}
                                        </span>
                                    </div>
                                    
                                    <Edit2 
                                        size={12} 
                                        style={{ opacity: t.thread_id === threadId ? 1 : 0.35, cursor: 'pointer' }} 
                                        onClick={(e) => { e.stopPropagation(); openRenameModal(t) }}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* KNOWLEDGE BASE SECTION (Accordion) */}
                    <div style={{ marginTop: 'auto', borderTop: `1px solid ${c.border}`, paddingTop: '1rem' }}>
                        <div 
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: kbExpanded ? '1rem' : '0' }}
                            onClick={() => setKbExpanded(!kbExpanded)}
                        >
                            <div style={{ fontSize: '0.75rem', color: c.textMuted, fontWeight: 600, letterSpacing: '1px' }}>{t('chat.knowledge_base').toUpperCase()}</div>
                            {kbExpanded ? <ChevronDown size={14} color={c.textMuted} /> : <ChevronUp size={14} color={c.textMuted} />}
                        </div>
                        
                        {kbExpanded && (
                            <>
                                {tenantFiles.length === 0 ? (
                                    <div style={{ fontSize: '0.8rem', color: c.textFaint, fontStyle: 'italic' }}>{t('chat.files_empty')}</div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        {visibleFiles.map(f => (
                                            <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: c.bgSubtle, padding: '0.6rem', borderRadius: '0.5rem', border: `1px solid ${c.border}` }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                                                    <FileText size={14} color="#10b981" style={{ minWidth: '14px' }} />
                                                    <span style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: c.textMain }} title={f.filename}>
                                                        {f.filename}
                                                    </span>
                                                </div>
                                                <button onClick={() => handleDownload(f.id, f.filename)} style={{ background: 'transparent', border: 'none', color: '#3b82f6', cursor: 'pointer' }}>
                                                    <Download size={14} />
                                                </button>
                                            </div>
                                        ))}
                                        {hasMoreFiles && (
                                            <button 
                                                onClick={() => {
                                                    setActiveView('knowledge_base');
                                                    if (window.innerWidth <= 768) {
                                                        setSidebarOpen(false);
                                                        setPrimaryVisible(false);
                                                    }
                                                }}
                                                style={{ 
                                                    marginTop: '0.5rem', width: '100%', padding: '0.5rem', 
                                                    background: c.bgSubtle, border: `1px solid ${c.border}`, 
                                                    color: c.textMain, borderRadius: '0.5rem', cursor: 'pointer',
                                                    fontSize: '0.8rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem'
                                                }}
                                            >
                                                <MoreHorizontal size={14}/> {t('chat.view_all_files', { count: tenantFiles.length })}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                    </div>
                </>
            )}
        </div>

        {/* MAIN AREA */}
        <div className="chat-main-container" style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', width: '100%', overflow: 'hidden' }}>
            <header style={{ padding: '1rem 1.5rem', borderBottom: `1px solid ${c.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isLight ? '#ffffff' : 'transparent' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={() => { setSidebarOpen(!sidebarOpen); setPrimaryVisible(!primaryVisible); }} style={{ background: 'transparent', border: 'none', color: c.textMuted, cursor: 'pointer' }}>
                        {(sidebarOpen || primaryVisible) ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                    </button>
                    <h1 style={{ fontSize: '1.2rem', margin: 0, fontWeight: 500, color: c.textMain }}>
                        {activeView === 'knowledge_base' ? t('chat.knowledge_base') : 'Hanka Enterprise'}
                    </h1>
                </div>
                <ThemeToggle />
            </header>

            {activeView === 'knowledge_base' ? (
                <main style={{ flex: 1, overflowY: 'auto', padding: '3rem', display: 'flex', flexDirection: 'column', gap: '2rem', alignItems: 'center' }}>
                    <div style={{ maxWidth: '800px', width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem', color: c.textMain }}>
                                    <FolderOpen size={28} color="#10b981" /> Tenant Files
                                </h2>
                                <p style={{ margin: 0, color: c.textMuted, fontSize: '0.95rem' }}>View and download documents uploaded by your Tenant Administrator.</p>
                            </div>
                            <div style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', padding: '0.5rem 1rem', borderRadius: '99px', fontSize: '0.85rem', fontWeight: 600 }}>
                                {tenantFiles.length} Total Files
                            </div>
                        </div>

                        {tenantFiles.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '4rem', background: c.bgCard, borderRadius: '1rem', border: `1px dashed ${c.borderStrong}` }}>
                                <FileText size={48} color={c.textFaint} style={{ margin: '0 auto 1rem' }} />
                                <h3 style={{ color: c.textMain, margin: '0 0 0.5rem' }}>{t('chat.files_empty')}</h3>
                                <p style={{ color: c.textMuted, fontSize: '0.9rem', margin: 0 }}>{t('chat.files_empty_desc')}</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {tenantFiles.map(f => (
                                    <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: c.bgCard, padding: '1.25rem', borderRadius: '0.75rem', border: `1px solid ${c.border}`, boxShadow: c.cardShadow, transition: 'transform 0.2s', cursor: 'default' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', overflow: 'hidden' }}>
                                            <div style={{ width: '40px', height: '40px', background: 'rgba(16, 185, 129, 0.12)', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <FileText size={20} color="#10b981" />
                                            </div>
                                            <span style={{ fontSize: '1rem', color: c.textMain, fontWeight: 500 }}>{f.filename}</span>
                                        </div>
                                        <button onClick={() => handleDownload(f.id, f.filename)} style={{ background: '#3b82f6', border: 'none', color: '#fff', cursor: 'pointer', padding: '0.5rem 1rem', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 500 }}>
                                            <Download size={16} /> Download
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </main>
            ) : (
                <>
                    <main className="chat-main-area" style={{ flex: 1, overflowY: 'auto', padding: '2rem', scrollBehavior: 'smooth' }}>
                        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>
                            {messages.length <= 1 && !isLoading && (
                                <div style={{ textAlign: 'center', marginTop: '10vh', animation: 'fadeIn 0.5s ease' }}>
                                    <div style={{ width: '48px', height: '48px', background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(139, 92, 246, 0.18))', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', border: `1px solid ${c.border}`, boxShadow: c.cardShadow }}>
                                        <HankaLogo size={26} color="#6366f1" />
                                    </div>
                                    <h2 className="chat-welcome-title" style={{ fontSize: '2rem', margin: '0 0 0.5rem 0', fontWeight: 400, letterSpacing: '-0.02em', color: c.textMain }}>{t('chat.welcome_hanka')} <span style={{fontWeight: 600, background: 'linear-gradient(to right, #3b82f6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', color: 'transparent'}}>Hanka</span></h2>
                                    <p className="chat-welcome-subtitle" style={{ color: c.textMuted, fontSize: '0.95rem', maxWidth: '500px', margin: '0 auto 2.5rem', lineHeight: 1.5, padding: '0 1rem' }}>
                                        Halo! Saya adalah asisten AI pintar yang siap membantu Anda mencari informasi, menganalisis dokumen perusahaan, dan menjawab berbagai pertanyaan operasional. Pilih salah satu saran di bawah atau ketik pertanyaan Anda sendiri!
                                    </p>
                                    
                                    <div className="welcome-prompts-grid" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center', maxWidth: '650px', margin: '0 auto' }}>
                                        {['Buatkan ringkasan dari dokumen perusahaan terbaru', 'Apa saja SOP operasional kita?', 'Jelaskan kebijakan cuti dan aturan kerja', 'Bantu saya menyusun email berdasarkan data'].map((prompt, i) => (
                                            <button key={i} onClick={() => { setInputValue(prompt); textareaRef.current?.focus() }} style={{ background: c.bgCard, border: `1px solid ${c.border}`, padding: '0.6rem 1.25rem', borderRadius: '9999px', color: c.textBody, cursor: 'pointer', textAlign: 'center', transition: 'all 0.3s ease', fontSize: '0.85rem' }}>
                                                {prompt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {messages.map((msg, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: '1rem', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                                {msg.role === 'assistant' && (
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: isLight ? '#eef2ff' : '#1e1b4b', border: '1px solid #6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <HankaLogo size={18} color="#6366f1" />
                                    </div>
                                )}
                                <div style={{ 
                                    maxWidth: '85%', 
                                    background: msg.role === 'user' ? (isLight ? '#2563eb' : 'rgba(255,255,255,0.1)') : (isLight ? '#ffffff' : 'rgba(0,0,0,0.3)'), 
                                    color: msg.role === 'user' ? '#ffffff' : c.textMain,
                                    padding: '1rem 1.5rem', 
                                    borderRadius: '1rem',
                                    borderTopRightRadius: msg.role === 'user' ? 0 : '1rem',
                                    borderTopLeftRadius: msg.role === 'assistant' ? 0 : '1rem',
                                    lineHeight: 1.6,
                                    position: 'relative',
                                    border: msg.role === 'assistant' ? `1px solid ${c.border}` : 'none',
                                    boxShadow: msg.role === 'assistant' ? c.cardShadow : 'none'
                                }}>
                                    {msg.role === 'user' ? (
                                        <div style={{ fontSize: '0.95rem' }}>{msg.content}</div>
                                    ) : (
                                        msg.isNew ? (
                                            <StreamingMessage 
                                                content={msg.content} 
                                                suggestedQuestions={msg.suggested_questions}
                                                t={t}
                                                setInputValue={setInputValue}
                                                submitDirectQuery={submitDirectQuery}
                                                onComplete={() => {
                                                    const newMsgs = [...messages];
                                                    if(newMsgs[idx]) {
                                                        newMsgs[idx].isNew = false;
                                                        setMessages(newMsgs);
                                                    }
                                                }}
                                            />
                                        ) : (
                                            <div className="markdown-body" style={{ fontSize: '0.95rem', overflowX: 'auto' }}>
                                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                    {msg.content}
                                                </ReactMarkdown>
                                                
                                                {/* SUGGESTED QUESTIONS CHIPS */}
                                                {msg.suggested_questions && msg.suggested_questions.length > 0 && (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1.5rem' }}>
                                                        <div style={{ fontSize: '0.75rem', color: '#a1a1aa', fontWeight: 600, letterSpacing: '0.5px' }}>{t('chat.suggested_questions')}</div>
                                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                                            {msg.suggested_questions.map((sq, i) => (
                                                                <button 
                                                                    key={i}
                                                                    onClick={() => {
                                                                        setInputValue(sq)
                                                                        submitDirectQuery(sq)
                                                                    }}
                                                                    style={{
                                                                        background: 'rgba(59, 130, 246, 0.1)',
                                                                        border: '1px solid rgba(59, 130, 246, 0.3)',
                                                                        color: '#60a5fa',
                                                                        borderRadius: '99px',
                                                                        padding: '0.5rem 1rem',
                                                                        fontSize: '0.85rem',
                                                                        cursor: 'pointer',
                                                                        transition: 'all 0.2s',
                                                                        textAlign: 'left'
                                                                    }}
                                                                    onMouseOver={e => { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)'; e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.5)' }}
                                                                    onMouseOut={e => { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)'; e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.3)' }}
                                                                >
                                                                    {sq}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.5rem' }}>
                                                    <button onClick={() => handleCopy(msg.content, idx)} style={{ background: 'transparent', border: 'none', color: copiedId === idx ? '#10b981' : '#a1a1aa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', transition: 'all 0.2s' }} onMouseOver={e=>{if(copiedId !== idx) {e.currentTarget.style.background='rgba(255,255,255,0.05)'; e.currentTarget.style.color='#fff'}}} onMouseOut={e=>{if(copiedId !== idx) {e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#a1a1aa'}}}>
                                                        {copiedId === idx ? (
                                                            <><Check size={12} /> Copied!</>
                                                        ) : (
                                                            <><Copy size={12} /> Copy</>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                            ))}
                            {isLoading && (
                            <div style={{ display: 'flex', gap: '1rem', animation: 'fadeIn 0.3s ease' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: isLight ? '#eef2ff' : '#1e1b4b', border: '1px solid #6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Loader2 size={16} color="#6366f1" className="spin" />
                                </div>
                                <div style={{ background: c.bgCard, padding: '0.75rem 1.25rem', borderRadius: '1rem', borderTopLeftRadius: 0, display: 'flex', flexDirection: 'column', gap: '0.25rem', justifyContent: 'center', minWidth: '220px', border: `1px solid ${c.border}` }}>
                                    
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#6366f1', fontSize: '0.85rem', fontWeight: 500 }}>
                                        {loadingSteps[loadingStepIdx].icon}
                                        <span className="fade-text" key={loadingStepIdx}>{loadingSteps[loadingStepIdx].text}</span>
                                    </div>

                                    {/* Progress Bar */}
                                    <div style={{ width: '100%', height: '3px', background: c.border, borderRadius: '3px', overflow: 'hidden', marginTop: '0.25rem' }}>
                                        <div style={{ 
                                            height: '100%', background: '#6366f1', 
                                            width: `${((loadingStepIdx + 1) / loadingSteps.length) * 100}%`,
                                            transition: 'width 0.5s ease-out'
                                        }}></div>
                                    </div>

                                    <style>{`
                                        @keyframes spin { 100% { transform: rotate(360deg); } }
                                        .spin { animation: spin 1s linear infinite; }
                                        .spin-slow { animation: spin 3s linear infinite; }
                                        @keyframes pulse-op { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
                                        .pulse { animation: pulse-op 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
                                        @keyframes fadeText { from { opacity: 0; transform: translateY(2px) } to { opacity: 1; transform: translateY(0) } }
                                        .fade-text { animation: fadeText 0.3s ease-out forwards; }
                                    `}</style>
                                </div>
                            </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </main>

                    <div className="chat-input-container" style={{ width: '100%', boxSizing: 'border-box', padding: '0 2rem 2rem 2rem', background: 'transparent' }}>
                        <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', position: 'relative', boxSizing: 'border-box' }}>
                            <textarea
                                className="chat-input tour-input"
                                ref={textareaRef}
                                value={inputValue}
                                onChange={handleInput}
                                onKeyDown={handleKeyDown}
                                placeholder={t('chat.placeholder_input')}
                                disabled={isLoading}
                                rows={1}
                                style={{
                                    width: '100%', padding: '1.2rem 4.5rem 1.2rem 1.5rem',
                                    background: isLight ? '#ffffff' : 'rgba(255,255,255,0.05)', border: `1px solid ${c.borderStrong}`,
                                    borderRadius: '1.5rem', color: c.textMain, fontSize: '1rem', resize: 'none', outline: 'none',
                                    maxHeight: '150px', overflowY: 'auto', boxSizing: 'border-box', fontFamily: 'inherit',
                                    boxShadow: isLight ? c.cardShadow : 'none'
                                }}
                            />
                            <button 
                                type="submit" 
                                disabled={!inputValue.trim() || isLoading}
                                style={{
                                    position: 'absolute', right: '1.5rem', bottom: '0.6rem',
                                    background: inputValue.trim() ? '#3b82f6' : c.border, 
                                    border: 'none', color: '#fff', width: '36px', height: '36px', borderRadius: '50%',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: inputValue.trim() ? 'pointer' : 'not-allowed',
                                    transition: 'background 0.2s', zIndex: 10
                                }}
                            >
                                <Send size={16} />
                            </button>
                        </form>
                        <div style={{ textAlign: 'center', fontSize: '0.75rem', color: c.textFaint, margin: '0.75rem 0' }}>
                            {t('chat.ai_disclaimer', 'AI can make mistakes. Consider verifying important information.')}
                        </div>
                    </div>
                </>
            )}
        </div>

        {/* MODALS */}
        
        {/* Rename Modal */}
        {renameModalOpen && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: c.bgOverlay, backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
                <div style={{ background: c.bgModalCard, color: c.textMain, padding: '2rem', borderRadius: '1rem', width: '90%', maxWidth: '400px', border: `1px solid ${c.border}`, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>{t('chat.title_rename')}</h3>
                    <input 
                        value={editTitle} 
                        onChange={e => setEditTitle(e.target.value)} 
                        autoFocus
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: c.bgInput, border: '1px solid #3b82f6', color: c.textMain, marginBottom: '1.5rem', outline: 'none' }}
                        onKeyDown={e => { if (e.key === 'Enter') handleRename() }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                        <button onClick={closeRenameModal} style={{ padding: '0.5rem 1rem', background: 'transparent', border: `1px solid ${c.borderStrong}`, color: c.textMain, borderRadius: '0.5rem', cursor: 'pointer' }}>{t('chat.btn_cancel')}</button>
                        <button onClick={handleRename} style={{ padding: '0.5rem 1rem', background: '#3b82f6', border: 'none', color: '#fff', borderRadius: '0.5rem', cursor: 'pointer' }}>{t('chat.btn_save')}</button>
                    </div>
                </div>
            </div>
        )}

        <ProductTour isDemo={tenantId === 'demo_company'} />

        <style>{`
            /* Mobile responsiveness for Chat Interface */
            @media (max-width: 768px) {
                .primary-sidebar {
                    width: ${primaryVisible ? (primaryExpanded ? '200px' : '60px') : '0px'} !important;
                    min-width: ${primaryVisible ? (primaryExpanded ? '200px' : '60px') : '0px'} !important;
                    border-right: none !important;
                }
                .secondary-sidebar {
                    width: ${sidebarOpen ? (primaryExpanded ? 'calc(100vw - 200px)' : 'calc(100vw - 60px)') : '0px'} !important;
                    min-width: ${sidebarOpen ? (primaryExpanded ? 'calc(100vw - 200px)' : 'calc(100vw - 60px)') : '0px'} !important;
                }
                .chat-main-container {
                    display: ${(sidebarOpen || primaryVisible) ? 'none' : 'flex'} !important;
                }
                .chat-welcome-title {
                    font-size: 1.8rem !important;
                }
                .welcome-prompts-grid {
                    grid-template-columns: 1fr !important;
                }
                .mobile-only-close {
                    display: block !important;
                }
                .chat-welcome-subtitle {
                    font-size: 0.95rem !important;
                    margin-bottom: 2rem !important;
                }
                .chat-main-area {
                    padding: 1rem !important;
                }
                .chat-input-container {
                    padding: 0 1rem 1rem 1rem !important;
                }
                .chat-input {
                    padding-right: 3.5rem !important;
                }
            }
        `}</style>
        <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  )
}
