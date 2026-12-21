import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { 
    LogOut, Users, User, MessageSquare, CheckCircle, XCircle, Trash2,
    FileText, Upload, Download, LayoutDashboard, Activity, 
    Settings, ShieldCheck, Menu, Search, Clock, Database, ChevronRight, Filter, ChevronDown, Scale, CreditCard, Copy, Check, Sparkles
} from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { PRICING_PLANS, formatIDR } from '../data/pricingPlans'
import DummyCheckoutModal from './DummyCheckoutModal'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import ThemeToggle from './ThemeToggle'
import ProfileModal from './ProfileModal'
import HankaLogo from './HankaLogo'

export default function TenantAdminDashboard() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language?.startsWith('en') ? 'en' : 'id'
  const dateLocale = lang === 'en' ? 'en-US' : 'id-ID'
  const { isLight, c } = useTheme()
  const { showToast, confirmDialog } = useToast()
  const greenText = isLight ? '#059669' : '#34d399'
  const purpleText = isLight ? '#7c3aed' : '#c084fc'
  const amberText = isLight ? '#d97706' : '#f59e0b'
  const [activeTab, setActiveTab] = useState('dashboard') // dashboard, activity, knowledge, settings
  const [sidebarExpanded, setSidebarExpanded] = useState(window.innerWidth > 768)
  
  const [pendingUsers, setPendingUsers] = useState([])
  const [insights, setInsights] = useState(null)
  const [usersList, setUsersList] = useState([])
  const [historyUser, setHistoryUser] = useState('')
  const [userHistory, setUserHistory] = useState(null)
  const [tenantLogs, setTenantLogs] = useState([])
  const [dateFilter, setDateFilter] = useState('all') // 'all', 'today', 'week', 'month'
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadFile, setUploadFile] = useState(null)
  const [logSearch, setLogSearch] = useState('')
  const [selectedLog, setSelectedLog] = useState(null)
  const [expandedSource, setExpandedSource] = useState(null)
  const [subscription, setSubscription] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const [upgradePlan, setUpgradePlan] = useState(null)
  const [upgradeCycle, setUpgradeCycle] = useState('monthly')
  const [copiedId, setCopiedId] = useState(false)
  const [copiedKey, setCopiedKey] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  
  // Real data processing for charts
  const processChartData = () => {
      const queryCounts = {};
      const userActivity = {};
      
      tenantLogs.forEach(log => {
          // Format date as 'MMM DD'
          const dateObj = new Date(log.time);
          const date = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          queryCounts[date] = (queryCounts[date] || 0) + 1;
          
          const user = log.username || 'Unknown';
          userActivity[user] = (userActivity[user] || 0) + 1;
      });
      
      // Convert to array and sort chronologically
      let queryData = Object.keys(queryCounts).map(date => ({
          name: date,
          queries: queryCounts[date],
          rawDate: new Date(date + ' ' + new Date().getFullYear())
      })).sort((a, b) => a.rawDate - b.rawDate).slice(-14);
      
      if (queryData.length === 0) queryData = [{ name: 'No Data', queries: 0 }];
      
      let userActivityData = Object.keys(userActivity).map(user => ({
          name: user.length > 15 ? user.substring(0,15)+'...' : user,
          queries: userActivity[user]
      }));
      
      if (userActivityData.length === 0) userActivityData = [{ name: 'No Users', queries: 0 }];

      return { queryData, userActivityData };
  };
  
  const { queryData, userActivityData } = processChartData();
  
  const navigate = useNavigate()
  const tenantId = localStorage.getItem('rag_tenant') || ''

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` }
      const apiBase = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)
      const [usersRes, insightsRes, allUsersRes, filesRes, logsRes, subRes] = await Promise.all([
        fetch(`${apiBase}/admin/users/pending`, { headers }),
        fetch(`${apiBase}/admin/insights`, { headers }),
        fetch(`${apiBase}/admin/users/all`, { headers }),
        fetch(`${apiBase}/files`, { headers }),
        fetch(`${apiBase}/admin/tenant/logs`, { headers }),
        fetch(`${apiBase}/billing/subscription`, { headers })
      ])
      
      if (usersRes.ok) setPendingUsers((await usersRes.json()).pending_users)
      if (insightsRes.ok) setInsights(await insightsRes.json())
      if (allUsersRes.ok) setUsersList((await allUsersRes.json()).users)
      if (filesRes.ok) setFiles((await filesRes.json()).files)
      if (logsRes.ok) setTenantLogs((await logsRes.json()).logs)
      if (subRes.ok) {
        const subData = await subRes.json()
        setSubscription(subData.subscription)
        setTransactions(subData.transactions || [])
      }
    } catch (err) { console.error(err) }
  }

  const handleStatusUpdate = async (username, status) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/users/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}`
        },
        body: JSON.stringify({ username, status })
      })
      if (response.ok) {
        fetchData()
      } else {
        const err = await response.json().catch(() => ({}))
        showToast(err.detail || 'Gagal mengubah status user', 'error')
      }
    } catch (err) { console.error(err) }
  }

  const fetchHistory = async (username) => {
    if (!username) {
        setUserHistory(null)
        return
    }
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/history/${username}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` }
      })
      if (response.ok) {
        const data = await response.json()
        setUserHistory(data.history || [])
      } else {
        setUserHistory([])
      }
    } catch (err) { console.error(err) }
  }

  const handleUserSelect = (e) => {
    const selected = e.target.value
    setHistoryUser(selected)
    fetchHistory(selected)
  }
  
  const handleFileUpload = async (e) => {
      e.preventDefault()
      if (!uploadFile) return
      
      setUploading(true)
      const formData = new FormData()
      formData.append('file', uploadFile)
      
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/files/upload`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` },
            body: formData
        })
        if (response.ok) {
            showToast(t("tenantAdmin.alert_upload_success"), 'success')
            setUploadFile(null)
            fetchData() 
        } else {
            const err = await response.json().catch(() => ({}))
            showToast(err.detail || t("tenantAdmin.alert_upload_failed"), 'error')
        }
      } catch (error) { console.error(error) } 
      finally { setUploading(false) }
  }
  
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
          } else showToast(t("tenantAdmin.alert_download_failed"), 'error')
      } catch (err) { console.error(err) }
  }

  const handleDeleteFile = async (fileId, filename) => {
      const confirmed = await confirmDialog({
          title: t("tenantAdmin.kb_btn_delete"),
          message: t("tenantAdmin.kb_delete_confirm", { filename }),
          confirmLabel: t("tenantAdmin.kb_btn_delete"),
          cancelLabel: t("chat.btn_cancel"),
          danger: true,
      })
      if (!confirmed) return
      try {
          const apiBase = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)
          const response = await fetch(`${apiBase}/files/${fileId}`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}` }
          })
          if (response.ok) {
              showToast(t("tenantAdmin.alert_delete_success"), 'success')
              fetchData()
          } else {
              const err = await response.json().catch(() => ({}))
              showToast(err.detail || t("tenantAdmin.alert_delete_failed"), 'error')
          }
      } catch (err) {
          console.error(err)
          showToast(t("tenantAdmin.alert_delete_failed"), 'error')
      }
  }

  const handleLogout = () => {
    localStorage.clear()
    navigate('/login')
  }

  const SidebarItem = ({ id, icon: Icon, label }) => {
      const isActive = activeTab === id
      return (
          <button 
              onClick={() => setActiveTab(id)}
              style={{
                  display: 'flex', alignItems: 'center', gap: '1rem',
                  width: '100%', padding: sidebarExpanded ? '0.85rem 1rem' : '0.85rem 0',
                  background: isActive ? c.accentSoftBg : 'transparent',
                  color: isActive ? c.accentText : c.textMuted,
                  border: 'none', borderLeft: isActive ? '3px solid #3b82f6' : '3px solid transparent',
                  cursor: 'pointer', textAlign: 'left',
                  fontSize: '0.95rem', fontWeight: isActive ? 600 : 400,
                  transition: 'all 0.2s',
                  justifyContent: sidebarExpanded ? 'flex-start' : 'center'
              }}
              onMouseOver={e => { if(!isActive) { e.currentTarget.style.background = c.bgSubtle; e.currentTarget.style.color = c.textMain } }}
              onMouseOut={e => { if(!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = c.textMuted } }}
              title={label}
          >
              <Icon size={20} style={{ minWidth: '20px' }} />
              {sidebarExpanded && <span style={{ whiteSpace: 'nowrap' }}>{label}</span>}
          </button>
      )
  }

  const filteredHistory = userHistory?.filter(log => {
      if (dateFilter === 'all') return true
      const logDate = new Date(log.time)
      const now = new Date()
      const diffDays = (now - logDate) / (1000 * 60 * 60 * 24)
      if (dateFilter === 'today') return logDate.toDateString() === now.toDateString()
      if (dateFilter === 'week') return diffDays <= 7
      if (dateFilter === 'month') return diffDays <= 30
      return true
  })

    return (
    <div style={{ display: 'flex', width: '100%', height: '100vh', backgroundColor: c.bgAdmin, color: c.textMain, fontFamily: 'Inter, sans-serif', overflow: 'hidden', position: 'relative' }}>
        <style>{`
          @keyframes slideUp {
            from { transform: translateY(100px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}</style>
        
        {/* IN-APP ADMIN NOTIFICATION */}
        {pendingUsers.length > 0 && (
            <div style={{
                position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 1000,
                background: c.bgModal, backdropFilter: 'blur(10px)',
                border: '1px solid rgba(245, 158, 11, 0.35)', borderLeft: '4px solid #f59e0b',
                padding: '1.25rem', borderRadius: '0.75rem', color: c.textMain,
                boxShadow: c.cardShadow,
                display: 'flex', alignItems: 'center', gap: '1rem',
                animation: 'slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
            }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Users size={20} color={amberText} />
                </div>
                <div>
                    <h4 style={{ margin: '0 0 0.25rem 0', color: amberText, fontSize: '1rem', fontWeight: 600 }}>{t('tenantAdmin.notif_pending_title', { count: pendingUsers.length })}</h4>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: c.textMuted }}>{t('tenantAdmin.notif_pending_desc')}</p>
                </div>
                <button 
                    onClick={() => setActiveTab('settings')}
                    style={{ marginLeft: '1rem', background: '#f59e0b', border: 'none', color: '#fff', padding: '0.5rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
                >
                    {t('tenantAdmin.notif_btn_view')}
                </button>
            </div>
        )}
        
        {/* COLLAPSIBLE SIDEBAR */}
        <div className="admin-sidebar" style={{ 
            width: sidebarExpanded ? '260px' : '70px', 
            borderRight: `1px solid ${c.border}`, 
            display: 'flex', 
            flexDirection: 'column', 
            background: c.bgSidebar,
            backdropFilter: 'blur(30px)',
            WebkitBackdropFilter: 'blur(30px)',
            zIndex: 10,
            transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            overflow: 'hidden'
        }}>
            <div style={{ padding: sidebarExpanded ? '1.5rem' : '1.5rem 0', borderBottom: `1px solid ${c.border}`, display: 'flex', flexDirection: 'column', alignItems: sidebarExpanded ? 'flex-start' : 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: sidebarExpanded ? 'space-between' : 'center', width: '100%', marginBottom: sidebarExpanded ? '1rem' : '0' }}>
                    {sidebarExpanded && (
                        <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', letterSpacing: '0.5px', color: c.textMain }}>
                            <HankaLogo size={24} color={c.accentText} />
                            Hanka Tenant
                        </h1>
                    )}
                    <button 
                        onClick={() => setSidebarExpanded(!sidebarExpanded)} 
                        style={{ background: 'transparent', border: 'none', color: c.textMuted, cursor: 'pointer', padding: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                        <Menu size={24} />
                    </button>
                </div>
                {sidebarExpanded && (
                    <div style={{ fontSize: '0.75rem', color: c.textMuted, background: c.bgSubtle, border: `1px solid ${c.border}`, padding: '0.35rem 0.6rem', borderRadius: '0.25rem', width: '100%' }}>
                        {t("tenantAdmin.sb_tenant")} <strong style={{ color: c.textMain }}>{tenantId.toUpperCase()}</strong>
                    </div>
                )}
            </div>
            
            <div style={{ flex: 1, padding: '1.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <SidebarItem id="dashboard" icon={LayoutDashboard} label={t("tenantAdmin.sb_dashboard")} />
                <SidebarItem id="activity" icon={Activity} label={t("tenantAdmin.sb_activity")} />
                <SidebarItem id="knowledge" icon={Database} label={t("tenantAdmin.sb_knowledge")} />
                <SidebarItem id="settings" icon={Users} label={t("tenantAdmin.sb_users")} />
                <SidebarItem id="billing" icon={CreditCard} label={t("tenantAdmin.sb_billing", "Billing & Paket")} />
            </div>
            
            <div style={{ padding: sidebarExpanded ? '1.25rem 1.5rem' : '1.25rem 0.75rem', borderTop: `1px solid ${c.border}`, display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
                <ThemeToggle compact={!sidebarExpanded} style={{ width: sidebarExpanded ? '100%' : 'auto' }} />
                <button
                    onClick={() => setProfileOpen(true)}
                    style={{
                        width: '100%', padding: '0.65rem', background: c.bgSubtle, color: c.textMain,
                        border: `1px solid ${c.border}`, borderRadius: '0.5rem', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 500
                    }}
                    title={t("tenantAdmin.sb_profile")}
                >
                    <User size={16} style={{ minWidth: '16px' }} />
                    {sidebarExpanded && <span>{t("tenantAdmin.sb_profile")}</span>}
                </button>
                <button 
                    onClick={handleLogout}
                    style={{ 
                        width: '100%', padding: '0.75rem', 
                        background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', 
                        border: '1px dashed rgba(239, 68, 68, 0.3)', borderRadius: '0.5rem', 
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                        transition: 'all 0.2s', fontWeight: 500
                    }}
                    onMouseOver={e => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'; e.currentTarget.style.borderStyle = 'solid' }}
                    onMouseOut={e => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.borderStyle = 'dashed' }}
                    title={t("tenantAdmin.sb_logout")}
                >
                    <LogOut size={16} style={{ minWidth: '16px' }} /> 
                    {sidebarExpanded && <span>{t("tenantAdmin.sb_logout")}</span>}
                </button>
            </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="admin-main" style={{ flex: 1, overflowY: 'auto', padding: '1.75rem 2rem', scrollBehavior: 'smooth', position: 'relative', zIndex: 10 }}>
            <div style={{ maxWidth: '1280px', width: '100%', margin: '0 auto' }}>
                
                {/* 1. DASHBOARD TAB */}
                {activeTab === 'dashboard' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.65rem', margin: '0 0 0.25rem 0', fontWeight: 400, letterSpacing: '-0.3px', color: c.textMain }}>{t("tenantAdmin.dash_welcome")} <span style={{fontWeight: 700}}>{t("tenantAdmin.dash_admin")}</span></h2>
                                <p style={{ color: c.textMuted, margin: 0, fontSize: '0.9rem' }}>{t("tenantAdmin.dash_desc")}</p>
                            </div>
                        </div>

                        {/* Workspace Code & Active Plan Quick Bar */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center', background: isLight ? 'rgba(37, 99, 235, 0.06)' : 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.28)', borderRadius: '0.9rem', padding: '0.9rem 1.25rem', marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                                <div>
                                    <div style={{ fontSize: '0.75rem', color: c.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t('tenantAdmin.ws_code_label')}</div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                                        <code style={{ fontSize: '1rem', fontWeight: 700, color: c.accentText }}>{tenantId}</code>
                                        <button onClick={() => { navigator.clipboard.writeText(tenantId); setCopiedId(true); setTimeout(() => setCopiedId(false), 1800) }} style={{ background: c.bgSubtle, border: `1px solid ${c.border}`, color: c.textBody, padding: '0.25rem 0.55rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                            {copiedId ? <><Check size={12} color="#10b981" /> {t('tenantAdmin.btn_copied')}</> : <><Copy size={12} /> {t('tenantAdmin.btn_copy')}</>}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.75rem', color: c.textMuted }}>{t('tenantAdmin.active_plan_label')}</div>
                                    <div style={{ fontWeight: 700, color: greenText, fontSize: '1rem' }}>
                                        {subscription?.plan_name || 'Starter'} ({subscription?.usage?.queries || 0}/{subscription?.limits?.max_queries === -1 ? '∞' : (subscription?.limits?.max_queries || 100)} {t('tenantAdmin.query_unit')})
                                    </div>
                                </div>
                                <button onClick={() => setActiveTab('billing')} style={{ background: '#2563eb', border: 'none', color: '#fff', padding: '0.6rem 1rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <CreditCard size={15} /> {t('tenantAdmin.btn_manage_plan')}
                                </button>
                            </div>
                        </div>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.25rem 1.4rem', borderRadius: '0.9rem', boxShadow: c.cardShadow, position: 'relative', overflow: 'hidden' }}>
                                <div style={{ position: 'absolute', top: '-6px', right: '-6px', opacity: isLight ? 0.08 : 0.05, color: c.textMain }}><Users size={76} /></div>
                                <h3 style={{ margin: 0, color: c.textMuted, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                                    <Users size={16} /> {t("tenantAdmin.dash_metric_users")}
                                </h3>
                                <p style={{ fontSize: '2rem', fontWeight: 600, margin: '0.65rem 0 0 0', color: c.textMain, letterSpacing: '-0.5px' }}>{insights?.total_users || 0}</p>
                            </div>
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.25rem 1.4rem', borderRadius: '0.9rem', boxShadow: c.cardShadow, position: 'relative', overflow: 'hidden' }}>
                                <div style={{ position: 'absolute', top: '-6px', right: '-6px', opacity: isLight ? 0.08 : 0.05, color: c.textMain }}><MessageSquare size={76} /></div>
                                <h3 style={{ margin: 0, color: c.textMuted, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                                    <MessageSquare size={16} /> {t("tenantAdmin.dash_metric_queries")}
                                </h3>
                                <p style={{ fontSize: '2rem', fontWeight: 600, margin: '0.65rem 0 0 0', color: c.textMain, letterSpacing: '-0.5px' }}>{insights?.total_queries || 0}</p>
                            </div>
                        </div>

                        {/* Charts Section */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.35rem 1.5rem', borderRadius: '0.9rem', boxShadow: c.cardShadow }}>
                                <h3 style={{ margin: '0 0 1rem 0', color: c.textMain, fontSize: '0.95rem', fontWeight: 600 }}>{t("tenantAdmin.dash_chart_time")}</h3>
                                <div style={{ width: '100%', height: '240px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={queryData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={c.chartGrid} vertical={false} />
                                            <XAxis dataKey="name" stroke={c.chartAxis} fontSize={12} tickLine={false} axisLine={false} />
                                            <YAxis stroke={c.chartAxis} fontSize={12} tickLine={false} axisLine={false} />
                                            <Tooltip contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.border}`, borderRadius: '8px', color: c.textMain }} />
                                            <Line type="monotone" dataKey="queries" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.35rem 1.5rem', borderRadius: '0.9rem', boxShadow: c.cardShadow }}>
                                <h3 style={{ margin: '0 0 1rem 0', color: c.textMain, fontSize: '0.95rem', fontWeight: 600 }}>{t("tenantAdmin.dash_chart_users")}</h3>
                                <div style={{ width: '100%', height: '240px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={userActivityData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={c.chartGrid} vertical={false} />
                                            <XAxis dataKey="name" stroke={c.chartAxis} fontSize={12} tickLine={false} axisLine={false} />
                                            <YAxis stroke={c.chartAxis} fontSize={12} tickLine={false} axisLine={false} />
                                            <Tooltip contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.border}`, borderRadius: '8px', color: c.textMain }} cursor={{ fill: c.bgSubtle }} />
                                            <Bar dataKey="queries" fill="#10b981" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        <h3 style={{ fontSize: '1.3rem', margin: '0 0 1.5rem 0', fontWeight: 600, color: c.textMain }}>{t("tenantAdmin.dash_quick_actions")}</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                            <div onClick={() => setActiveTab('settings')} style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.75rem', borderRadius: '1rem', boxShadow: c.cardShadow, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', gap: '1rem' }} onMouseOver={e=>{e.currentTarget.style.background=c.bgCardHover; e.currentTarget.style.transform='translateY(-4px)'}} onMouseOut={e=>{e.currentTarget.style.background=c.bgCard; e.currentTarget.style.transform='none'}}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: c.accentSoftBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Users size={24} color={c.accentText} />
                                </div>
                                <div>
                                    <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem', color: c.textMain }}>{t("tenantAdmin.dash_qa_users_title")}</h4>
                                    <p style={{ margin: 0, color: c.textMuted, fontSize: '0.9rem' }}>{t("tenantAdmin.dash_qa_users_desc", { count: pendingUsers.length })}</p>
                                </div>
                            </div>
                            <div onClick={() => setActiveTab('knowledge')} style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.75rem', borderRadius: '1rem', boxShadow: c.cardShadow, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', gap: '1rem' }} onMouseOver={e=>{e.currentTarget.style.background=c.bgCardHover; e.currentTarget.style.transform='translateY(-4px)'}} onMouseOut={e=>{e.currentTarget.style.background=c.bgCard; e.currentTarget.style.transform='none'}}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Database size={24} color={purpleText} />
                                </div>
                                <div>
                                    <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem', color: c.textMain }}>Knowledge Base</h4>
                                    <p style={{ margin: 0, color: c.textMuted, fontSize: '0.9rem' }}>{t("tenantAdmin.dash_qa_kb_desc")}</p>
                                </div>
                            </div>
                            <div onClick={() => setActiveTab('activity')} style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.75rem', borderRadius: '1rem', boxShadow: c.cardShadow, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', gap: '1rem' }} onMouseOver={e=>{e.currentTarget.style.background=c.bgCardHover; e.currentTarget.style.transform='translateY(-4px)'}} onMouseOut={e=>{e.currentTarget.style.background=c.bgCard; e.currentTarget.style.transform='none'}}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Activity size={24} color={greenText} />
                                </div>
                                <div>
                                    <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem', color: c.textMain }}>Activity Logs</h4>
                                    <p style={{ margin: 0, color: c.textMuted, fontSize: '0.9rem' }}>{t("tenantAdmin.dash_qa_activity_desc")}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. ACTIVITY LOGS TAB */}
                {activeTab === 'activity' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ marginBottom: '3rem' }}>
                            <h2 style={{ fontSize: '2.2rem', margin: '0 0 0.5rem 0', fontWeight: 300, letterSpacing: '-0.5px', color: c.textMain }}>
                                {t("tenantAdmin.act_title_1")} <span style={{fontWeight: 700}}>{t("tenantAdmin.act_title_2")}</span>
                            </h2>
                            <p style={{ margin: 0, color: c.textMuted, fontSize: '1.05rem' }}>{t("tenantAdmin.act_desc")}</p>
                        </div>
                        
                        <div className="responsive-flex" style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
                            {/* User Selector */}
                            <div style={{ width: '300px', background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, borderRadius: '1rem', padding: '1.5rem', position: 'sticky', top: '0', boxShadow: c.cardShadow }}>
                                <div style={{ fontSize: '0.85rem', color: c.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Search size={14}/> {t("tenantAdmin.act_select_user")}
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {usersList.length === 0 && <div style={{ color: c.textFaint, fontSize: '0.9rem' }}>{t("tenantAdmin.act_no_users")}</div>}
                                    {usersList.map(u => (
                                        <button 
                                            key={u.username}
                                            onClick={() => { setHistoryUser(u.username); fetchHistory(u.username); }}
                                            style={{
                                                width: '100%', padding: '1rem',
                                                background: historyUser === u.username ? c.accentSoftBg : c.bgSubtle,
                                                border: '1px solid', borderColor: historyUser === u.username ? 'rgba(59, 130, 246, 0.35)' : 'transparent',
                                                color: historyUser === u.username ? c.accentText : c.textMuted,
                                                borderRadius: '0.75rem', cursor: 'pointer', textAlign: 'left',
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseOver={e => { if(historyUser !== u.username) e.currentTarget.style.background = c.bgCardHover }}
                                            onMouseOut={e => { if(historyUser !== u.username) e.currentTarget.style.background = c.bgSubtle }}
                                        >
                                            <span style={{ fontWeight: 500 }}>{u.username}</span>
                                            <ChevronRight size={16} opacity={historyUser === u.username ? 1 : 0.3} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Log Timeline */}
                            <div style={{ flex: 1 }}>
                                {!historyUser ? (
                                    <div style={{ padding: '4rem', textAlign: 'center', background: c.bgCard, border: `1px dashed ${c.borderStrong}`, borderRadius: '1rem', color: c.textFaint }}>
                                        <Activity size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                                        <h3 style={{ margin: '0 0 0.5rem 0', color: c.textMuted }}>{t("tenantAdmin.act_empty_title")}</h3>
                                        <p style={{ margin: 0 }}>{t("tenantAdmin.act_empty_desc")}</p>
                                    </div>
                                ) : (
                                    <>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem', color: c.textMain }}>
                                                <Clock size={18} color="#3b82f6"/> {t("tenantAdmin.act_timeline_for")} <span style={{ color: c.textMain }}>{historyUser}</span>
                                            </h3>
                                            
                                            {/* Date Filter Custom Dropdown */}
                                            <div style={{ position: 'relative' }}>
                                                <button 
                                                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                                                    style={{ 
                                                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                                                        background: c.bgCard, border: `1px solid ${c.border}`, 
                                                        color: c.textMain, padding: '0.5rem 1rem', borderRadius: '0.5rem',
                                                        cursor: 'pointer', outline: 'none', fontSize: '0.85rem'
                                                    }}
                                                >
                                                    <Filter size={14} color={c.textMuted} />
                                                    {dateFilter === 'all' ? t('tenantAdmin.act_filter_all') : dateFilter === 'today' ? t('tenantAdmin.act_filter_today') : dateFilter === 'week' ? t('tenantAdmin.act_filter_week') : t('tenantAdmin.act_filter_month')}
                                                    <ChevronDown size={14} color={c.textMuted} />
                                                </button>
                                                
                                                {isFilterOpen && (
                                                    <div style={{ 
                                                        position: 'absolute', top: '100%', right: 0, marginTop: '0.5rem',
                                                        background: c.bgModalCard, border: `1px solid ${c.border}`, 
                                                        borderRadius: '0.5rem', overflow: 'hidden', zIndex: 50,
                                                        width: '150px', boxShadow: c.cardShadow
                                                    }}>
                                                        {['all', 'today', 'week', 'month'].map(opt => (
                                                            <div 
                                                                key={opt}
                                                                onClick={() => { setDateFilter(opt); setIsFilterOpen(false); }}
                                                                style={{ 
                                                                    padding: '0.75rem 1rem', fontSize: '0.85rem', cursor: 'pointer',
                                                                    background: dateFilter === opt ? c.accentSoftBg : 'transparent',
                                                                    color: dateFilter === opt ? c.accentText : c.textMain,
                                                                    transition: 'background 0.2s'
                                                                }}
                                                                onMouseOver={e => { if(dateFilter !== opt) e.currentTarget.style.background = c.bgSubtle }}
                                                                onMouseOut={e => { if(dateFilter !== opt) e.currentTarget.style.background = 'transparent' }}
                                                            >
                                                                {opt === 'all' ? 'All Time' : opt === 'today' ? 'Today' : opt === 'week' ? 'Past 7 Days' : 'Past 30 Days'}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        
                                        {filteredHistory?.length === 0 ? (
                                            <div style={{ padding: '2rem', textAlign: 'center', color: c.textMuted, background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '1rem' }}>No activity matches this filter.</div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {filteredHistory?.map((log, idx) => (
                                                    <div 
                                                        key={idx} 
                                                        onClick={() => setSelectedLog(log)}
                                                        style={{ 
                                                            background: c.bgCard, border: `1px solid ${c.border}`,
                                                            padding: '1.5rem', borderRadius: '1rem', cursor: 'pointer',
                                                            transition: 'all 0.2s ease', position: 'relative', overflow: 'hidden',
                                                            boxShadow: c.cardShadow
                                                        }}
                                                        onMouseOver={e => { e.currentTarget.style.background = c.bgCardHover; e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.35)' }}
                                                        onMouseOut={e => { e.currentTarget.style.background = c.bgCard; e.currentTarget.style.borderColor = c.border }}
                                                    >
                                                        <div style={{ width: '4px', background: '#3b82f6', position: 'absolute', left: 0, top: 0, bottom: 0 }}></div>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                                                            <div style={{ fontSize: '0.85rem', color: c.textMuted, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                                <Clock size={14}/> {new Date(log.time).toLocaleString()}
                                                            </div>
                                                            <div style={{ fontSize: '0.75rem', background: 'rgba(16, 185, 129, 0.12)', color: greenText, padding: '0.25rem 0.75rem', borderRadius: '99px', fontWeight: 600 }}>
                                                                {log.sources?.length || 0} Sources
                                                            </div>
                                                        </div>
                                                        <div style={{ fontSize: '1.05rem', color: c.textMain, fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                            "{log.query}"
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. KNOWLEDGE BASE TAB */}
                {activeTab === 'knowledge' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ marginBottom: '3rem' }}>
                            <h2 style={{ fontSize: '2.2rem', margin: '0 0 0.5rem 0', fontWeight: 300, letterSpacing: '-0.5px', color: c.textMain }}>
                                Tenant Knowledge <span style={{fontWeight: 700}}>Base</span>
                            </h2>
                            <p style={{ margin: 0, color: c.textMuted, fontSize: '1.05rem' }}>Manage the proprietary documents that fuel your AI agent.</p>
                        </div>
                        
                        <div style={{ background: isLight ? 'linear-gradient(135deg, rgba(168, 85, 247, 0.06) 0%, #ffffff 100%)' : 'linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, rgba(24, 24, 27, 0.5) 100%)', border: '1px dashed rgba(168, 85, 247, 0.35)', padding: '3rem', borderRadius: '1.25rem', marginBottom: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', boxShadow: c.cardShadow }}>
                            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(168, 85, 247, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                                <Upload size={32} color={purpleText} />
                            </div>
                            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', color: c.textMain }}>{t("tenantAdmin.kb_upload_title")}</h3>
                            <p style={{ margin: '0 0 2rem 0', color: c.textMuted, fontSize: '0.95rem' }}>Supports PDF, TXT, HTML, DOCX, and PPTX.</p>
                            
                            <form onSubmit={handleFileUpload} style={{ display: 'flex', gap: '1rem', alignItems: 'center', width: '100%', maxWidth: '500px' }}>
                                <input 
                                    type="file" 
                                    id="kb-upload"
                                    onChange={(e) => setUploadFile(e.target.files[0])}
                                    style={{ display: 'none' }}
                                    accept=".pdf,.txt,.html,.htm,.docx,.pptx"
                                />
                                <label 
                                    htmlFor="kb-upload" 
                                    style={{ 
                                        flex: 1, padding: '0.75rem 1rem', background: c.bgInput, 
                                        border: `1px solid ${c.borderStrong}`, borderRadius: '0.75rem', 
                                        color: uploadFile ? c.textMain : c.textMuted, fontSize: '0.9rem', cursor: 'pointer',
                                        display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseOver={e=>e.currentTarget.style.borderColor='rgba(168, 85, 247, 0.5)'}
                                    onMouseOut={e=>e.currentTarget.style.borderColor=c.borderStrong}
                                >
                                    {uploadFile ? uploadFile.name : "Select a document to upload..."}
                                </label>
                                <button 
                                    type="submit" 
                                    disabled={!uploadFile || uploading}
                                    style={{ 
                                        padding: '0.75rem 1.5rem', 
                                        background: uploading || !uploadFile ? c.bgSubtle : '#a855f7', 
                                        color: uploading || !uploadFile ? c.textMuted : '#fff', 
                                        border: 'none', borderRadius: '0.75rem', 
                                        cursor: uploading || !uploadFile ? 'not-allowed' : 'pointer',
                                        display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, transition: 'all 0.2s'
                                    }}
                                >
                                    {uploading ? <div style={{width:'16px', height:'16px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin 1s linear infinite'}}/> : <Database size={16} />}
                                    {uploading ? 'Ingesting...' : 'Ingest Data'}
                                </button>
                            </form>
                        </div>

                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 600, color: c.textMain }}>Indexed Files</h3>
                                <div style={{ fontSize: '0.85rem', background: c.bgSubtle, border: `1px solid ${c.border}`, color: c.textBody, padding: '0.35rem 0.75rem', borderRadius: '99px' }}>{files.length} Total</div>
                            </div>
                            
                            {files.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '4rem', background: c.bgCard, backdropFilter: 'blur(20px)', borderRadius: '1rem', border: `1px dashed ${c.borderStrong}` }}>
                                    <FileText size={48} color={c.textFaint} style={{ margin: '0 auto 1rem' }} />
                                    <p style={{ color: c.textMuted, fontSize: '1.05rem', margin: 0 }}>No documents have been indexed yet.</p>
                                </div>
                            ) : (
                                <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, borderRadius: '1rem', overflowX: 'auto', boxShadow: c.cardShadow }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                                        <thead>
                                            <tr style={{ background: c.bgSubtle, borderBottom: `1px solid ${c.border}` }}>
                                                <th style={{ textAlign: 'left', padding: '1.25rem 1.5rem', fontWeight: 600, color: c.textMuted }}>Document Name</th>
                                                <th style={{ textAlign: 'left', padding: '1.25rem 1.5rem', fontWeight: 600, color: c.textMuted }}>Uploader</th>
                                                <th style={{ textAlign: 'left', padding: '1.25rem 1.5rem', fontWeight: 600, color: c.textMuted }}>Date Indexed</th>
                                                <th style={{ textAlign: 'right', padding: '1.25rem 1.5rem', fontWeight: 600, color: c.textMuted }}>Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {files.map(f => (
                                                <tr key={f.id} style={{ borderBottom: `1px solid ${c.border}`, transition: 'background 0.2s' }} onMouseOver={e=>e.currentTarget.style.background=c.bgCardHover} onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                            <div style={{ width: '36px', height: '36px', background: 'rgba(168, 85, 247, 0.12)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                                <FileText size={18} color={purpleText} />
                                                            </div>
                                                            <span style={{ fontWeight: 500, color: c.textMain }}>{f.filename}</span>
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '1.25rem 1.5rem', color: c.textMuted }}>{f.uploaded_by}</td>
                                                    <td style={{ padding: '1.25rem 1.5rem', color: c.textMuted }}>{new Date(f.created_at).toLocaleDateString()}</td>
                                                    <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                                                        <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
                                                            <button 
                                                                onClick={() => handleDownload(f.id, f.filename)}
                                                                style={{ 
                                                                    background: 'transparent', border: `1px solid ${c.borderStrong}`, 
                                                                    padding: '0.5rem 0.9rem', borderRadius: '0.5rem', color: c.textMain, 
                                                                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', transition: 'all 0.2s'
                                                                }}
                                                                onMouseOver={e => e.currentTarget.style.background = c.bgSubtle}
                                                                onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                                                            >
                                                                <Download size={14} /> {t("tenantAdmin.kb_btn_download")}
                                                            </button>
                                                            <button 
                                                                onClick={() => handleDeleteFile(f.id, f.filename)}
                                                                style={{ 
                                                                    background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', 
                                                                    padding: '0.5rem 0.9rem', borderRadius: '0.5rem', color: '#ef4444', 
                                                                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', transition: 'all 0.2s'
                                                                }}
                                                                onMouseOver={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'}
                                                                onMouseOut={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                                                            >
                                                                <Trash2 size={14} /> {t("tenantAdmin.kb_btn_delete")}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 4. SETTINGS & USERS TAB */}
                {activeTab === 'settings' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ marginBottom: '3rem' }}>
                            <h2 style={{ fontSize: '2.2rem', margin: '0 0 0.5rem 0', fontWeight: 300, letterSpacing: '-0.5px', color: c.textMain }}>
                                User <span style={{fontWeight: 700}}>Management</span>
                            </h2>
                            <p style={{ margin: 0, color: c.textMuted, fontSize: '1.05rem' }}>Control who has access to your workspace and agent.</p>
                        </div>

                        {pendingUsers.length > 0 && (
                            <div style={{ background: isLight ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, #ffffff 100%)' : 'linear-gradient(135deg, rgba(245, 158, 11, 0.05) 0%, rgba(24, 24, 27, 0.5) 100%)', border: '1px solid rgba(245, 158, 11, 0.25)', padding: '2rem', borderRadius: '1.25rem', marginBottom: '3rem' }}>
                                <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.2rem', color: amberText, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <ShieldCheck size={20} /> Action Required: Pending Approvals
                                </h3>
                                <div style={{ display: 'grid', gap: '1rem' }}>
                                    {pendingUsers.map(u => (
                                        <div key={u.username} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem', background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '0.75rem', borderLeft: '4px solid #f59e0b' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: c.bgSubtle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <Users size={20} color={c.textMuted} />
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 600, fontSize: '1.1rem', color: c.textMain }}>{u.username}</div>
                                                    <div style={{ fontSize: '0.85rem', color: c.textMuted, textTransform: 'capitalize' }}>Requested Role: {u.role.replace('_', ' ')}</div>
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                                                <button onClick={() => handleStatusUpdate(u.username, 'approved')} style={{ background: '#10b981', border: 'none', padding: '0.6rem 1.25rem', borderRadius: '0.5rem', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, boxShadow: '0 4px 12px rgba(16,185,129,0.3)' }}><CheckCircle size={16}/> Approve</button>
                                                <button onClick={() => handleStatusUpdate(u.username, 'rejected')} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '0.6rem 1.25rem', borderRadius: '0.5rem', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}><XCircle size={16}/> Reject</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, borderRadius: '1.25rem', overflow: 'hidden', boxShadow: c.cardShadow }}>
                            <div style={{ padding: '1.5rem 2rem', borderBottom: `1px solid ${c.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: c.bgSubtle }}>
                                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600, color: c.textMain }}>Active Members</h3>
                                <div style={{ fontSize: '0.85rem', background: c.bgCard, border: `1px solid ${c.border}`, color: c.textBody, padding: '0.35rem 0.75rem', borderRadius: '99px' }}>{usersList.length} Approved</div>
                            </div>
                            
                            {usersList.length === 0 ? (
                                <p style={{ color: c.textFaint, margin: 0, padding: '4rem', textAlign: 'center' }}>No users found.</p>
                            ) : (
                                <div style={{ padding: '1rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                                        {usersList.map(u => (
                                            <div key={u.username} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem', background: c.bgSubtle, borderRadius: '0.75rem', border: `1px solid ${c.border}` }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: c.accentSoftBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <Users size={18} color={c.accentText} />
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: 600, color: c.textMain }}>{u.username}</div>
                                                        <div style={{ fontSize: '0.8rem', color: c.accentText, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '0.2rem', fontWeight: 500 }}>
                                                            {u.role.replace('_', ' ')}
                                                        </div>
                                                    </div>
                                                </div>
                                                <ShieldCheck size={20} color="#10b981" opacity={0.75} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 5. BILLING & SUBSCRIPTION TAB */}
                {activeTab === 'billing' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <h2 style={{ fontSize: '1.65rem', margin: '0 0 0.25rem 0', fontWeight: 400, letterSpacing: '-0.3px', color: c.textMain }}>
                                {t('tenantAdmin.bill_title_1')} <span style={{fontWeight: 700}}>{t('tenantAdmin.bill_title_2')}</span>
                            </h2>
                            <p style={{ margin: 0, color: c.textMuted, fontSize: '0.9rem' }}>{t('tenantAdmin.bill_desc')}</p>
                        </div>

                        {/* Active Plan Banner */}
                        <div style={{ background: isLight ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.08) 0%, rgba(16, 185, 129, 0.06) 100%)' : 'linear-gradient(135deg, rgba(37, 99, 235, 0.16) 0%, rgba(16, 185, 129, 0.08) 100%)', border: '1px solid rgba(59, 130, 246, 0.35)', borderRadius: '1.25rem', padding: '2rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
                            <div>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(16, 185, 129, 0.16)', color: greenText, padding: '0.25rem 0.75rem', borderRadius: '99px', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.65rem' }}>
                                    <Sparkles size={13} /> {t('tenantAdmin.bill_active_badge')} {(subscription?.plan_name || 'Starter').toUpperCase()}
                                </div>
                                <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.6rem', color: c.textMain }}>
                                    {subscription?.tenant_name || tenantId}
                                </h3>
                                <p style={{ margin: 0, color: c.textBody, fontSize: '0.9rem' }}>
                                    {t('tenantAdmin.bill_cycle_label')} <strong>{subscription?.billing_cycle === 'yearly' ? t('tenantAdmin.bill_cycle_yearly') : t('tenantAdmin.bill_cycle_monthly')}</strong> • {t('tenantAdmin.bill_status_label')} <strong style={{ color: greenText }}>{(subscription?.subscription_status || 'active').toUpperCase()}</strong>
                                    {subscription?.plan_expires_at ? ` • ${t('tenantAdmin.bill_active_until')} ${new Date(subscription.plan_expires_at).toLocaleDateString(dateLocale)}` : ''}
                                </p>
                            </div>

                            {subscription?.api_key && (
                                <div style={{ background: c.bgCode, border: `1px solid ${c.border}`, borderRadius: '0.75rem', padding: '0.85rem 1.1rem' }}>
                                    <div style={{ fontSize: '0.72rem', color: c.textMuted, textTransform: 'uppercase', marginBottom: '0.3rem' }}>{t('tenantAdmin.bill_api_key_label')}</div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <code style={{ color: purpleText, fontSize: '0.85rem' }}>{subscription.api_key}</code>
                                        <button onClick={() => { navigator.clipboard.writeText(subscription.api_key); setCopiedKey(true); setTimeout(() => setCopiedKey(false), 1800) }} style={{ background: c.bgSubtle, border: `1px solid ${c.border}`, color: c.textMain, padding: '0.3rem 0.6rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem' }}>
                                            {copiedKey ? t('tenantAdmin.btn_copied') : t('tenantAdmin.btn_copy')}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Quota Progress Bars */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                            {[
                                { label: t('tenantAdmin.bill_quota_users'), used: subscription?.usage?.users || 0, max: subscription?.limits?.max_users ?? 3, color: '#3b82f6' },
                                { label: t('tenantAdmin.bill_quota_docs'), used: subscription?.usage?.documents || 0, max: subscription?.limits?.max_documents ?? 5, color: '#a855f7' },
                                { label: t('tenantAdmin.bill_quota_queries'), used: subscription?.usage?.queries || 0, max: subscription?.limits?.max_queries ?? 100, color: '#10b981' }
                            ].map((q, idx) => {
                                const isUnlimited = q.max === -1
                                const pct = isUnlimited ? 15 : Math.min(100, Math.round((q.used / Math.max(q.max, 1)) * 100))
                                const barColor = !isUnlimited && pct >= 90 ? '#ef4444' : (!isUnlimited && pct >= 75 ? '#f59e0b' : q.color)
                                return (
                                    <div key={idx} style={{ background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '1rem', padding: '1.5rem', boxShadow: c.cardShadow }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                            <span style={{ color: c.textBody, fontSize: '0.9rem', fontWeight: 500 }}>{q.label}</span>
                                            <span style={{ color: c.textMain, fontWeight: 700, fontSize: '1rem' }}>
                                                {q.used} / {isUnlimited ? '∞' : q.max}
                                            </span>
                                        </div>
                                        <div style={{ width: '100%', height: '8px', background: c.bgSubtle, borderRadius: '99px', overflow: 'hidden' }}>
                                            <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: '99px', transition: 'width 0.4s ease' }} />
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: c.textMuted, marginTop: '0.5rem' }}>
                                            {isUnlimited ? t('tenantAdmin.bill_quota_unlimited') : t('tenantAdmin.bill_quota_pct', { pct })}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        {/* Upgrade Options */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                            <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 600, color: c.textMain }}>{t('tenantAdmin.bill_upgrade_title')}</h3>
                            <div style={{ display: 'inline-flex', background: c.bgSubtle, padding: '0.25rem', borderRadius: '99px', border: `1px solid ${c.border}` }}>
                                <button onClick={() => setUpgradeCycle('monthly')} style={{ padding: '0.4rem 1rem', borderRadius: '99px', border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, background: upgradeCycle === 'monthly' ? '#2563eb' : 'transparent', color: upgradeCycle === 'monthly' ? '#fff' : c.textMuted }}>{t('tenantAdmin.bill_cycle_monthly')}</button>
                                <button onClick={() => setUpgradeCycle('yearly')} style={{ padding: '0.4rem 1rem', borderRadius: '99px', border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, background: upgradeCycle === 'yearly' ? '#2563eb' : 'transparent', color: upgradeCycle === 'yearly' ? '#fff' : c.textMuted }}>{t('tenantAdmin.bill_cycle_yearly_save')}</button>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '3rem' }}>
                            {PRICING_PLANS.map(plan => {
                                const isCurrent = (subscription?.plan_id || 'starter') === plan.id
                                const price = upgradeCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice
                                return (
                                    <div key={plan.id} style={{ background: isCurrent ? c.accentSoftBg : c.bgCard, border: isCurrent ? '1px solid #3b82f6' : `1px solid ${c.border}`, borderRadius: '1rem', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.9rem', boxShadow: c.cardShadow }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <strong style={{ fontSize: '1.15rem', color: c.textMain }}>{plan.name}</strong>
                                            {isCurrent && <span style={{ fontSize: '0.72rem', background: '#2563eb', color: '#fff', padding: '0.2rem 0.6rem', borderRadius: '99px', fontWeight: 700 }}>{t('tenantAdmin.bill_badge_active')}</span>}
                                        </div>
                                        <div style={{ fontSize: '1.6rem', fontWeight: 700, color: c.textMain }}>
                                            {formatIDR(price)} <span style={{ fontSize: '0.8rem', fontWeight: 400, color: c.textMuted }}>{t('tenantAdmin.bill_per_month')}</span>
                                        </div>
                                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.84rem', color: c.textBody, display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
                                            {(plan.features[lang] || plan.features.id).slice(0, 4).map((f, i) => (
                                                <li key={i}>• {f}</li>
                                            ))}
                                        </ul>
                                        <button
                                            disabled={isCurrent}
                                            onClick={() => { setUpgradePlan(plan); setUpgradeModalOpen(true) }}
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: 'none', fontWeight: 600, cursor: isCurrent ? 'default' : 'pointer', background: isCurrent ? c.bgSubtle : '#2563eb', color: isCurrent ? c.textMuted : '#fff' }}
                                        >
                                            {isCurrent ? t('tenantAdmin.bill_btn_current') : t('tenantAdmin.bill_btn_upgrade', { plan: plan.name })}
                                        </button>
                                    </div>
                                )
                            })}
                        </div>

                        {/* Transaction History */}
                        <div style={{ background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '1rem', overflow: 'hidden', boxShadow: c.cardShadow }}>
                            <div style={{ padding: '1.25rem 1.5rem', borderBottom: `1px solid ${c.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: c.bgSubtle }}>
                                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: c.textMain }}>{t('tenantAdmin.bill_tx_title')}</h3>
                                <span style={{ fontSize: '0.8rem', color: c.textMuted }}>{t('tenantAdmin.bill_tx_count', { count: transactions.length })}</span>
                            </div>
                            {transactions.length === 0 ? (
                                <div style={{ padding: '2.5rem', textAlign: 'center', color: c.textMuted, fontSize: '0.9rem' }}>
                                    {t('tenantAdmin.bill_tx_empty')}
                                </div>
                            ) : (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                                        <thead>
                                            <tr style={{ background: c.bgSubtle, borderBottom: `1px solid ${c.border}` }}>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('tenantAdmin.bill_th_invoice')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('tenantAdmin.bill_th_plan')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('tenantAdmin.bill_th_method')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('tenantAdmin.bill_th_amount')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('tenantAdmin.bill_th_status')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('tenantAdmin.bill_th_date')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {transactions.map(tx => (
                                                <tr key={tx.invoice_id} style={{ borderBottom: `1px solid ${c.border}` }}>
                                                    <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: c.accentText }}>{tx.invoice_id}</td>
                                                    <td style={{ padding: '1rem 1.25rem', color: c.textMain }}>{tx.plan_name} ({tx.billing_cycle})</td>
                                                    <td style={{ padding: '1rem 1.25rem', color: c.textBody }}>{tx.payment_method}</td>
                                                    <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: c.textMain }}>{formatIDR(tx.amount)}</td>
                                                    <td style={{ padding: '1rem 1.25rem' }}><span style={{ background: 'rgba(16, 185, 129, 0.15)', color: greenText, padding: '0.2rem 0.6rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 700 }}>{tx.status}</span></td>
                                                    <td style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{new Date(tx.created_at).toLocaleString(dateLocale)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>

        <DummyCheckoutModal
            isOpen={upgradeModalOpen}
            onClose={() => setUpgradeModalOpen(false)}
            plan={upgradePlan}
            billingCycle={upgradeCycle}
            defaultCompanyName={subscription?.tenant_name || tenantId}
            defaultTenantId={tenantId}
            isAuthenticatedUpgrade={true}
            onPaymentSuccess={() => fetchData()}
        />
      
        {/* LOG DETAIL MODAL */}
        {selectedLog && (
            <div style={{
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                background: c.bgOverlay, backdropFilter: 'blur(10px)',
                display: 'flex', justifyContent: 'center', alignItems: 'center',
                zIndex: 1000, padding: '2rem'
            }}>
                <div style={{
                    background: c.bgModal, backdropFilter: 'blur(30px)', border: `1px solid ${c.border}`,
                    borderRadius: '1.25rem', width: '100%', maxWidth: '800px', maxHeight: '90vh',
                    overflowY: 'auto', boxShadow: c.cardShadow
                }}>
                    <div style={{ padding: '1.5rem 2rem', borderBottom: `1px solid ${c.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: c.bgModal, backdropFilter: 'blur(20px)', zIndex: 10 }}>
                        <h2 style={{ margin: 0, fontSize: '1.25rem', color: c.textMain, fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Activity size={20} color={c.accentText}/> Activity Insights
                        </h2>
                        <button onClick={() => { setSelectedLog(null); setExpandedSource(null); }} style={{ background: 'transparent', border: 'none', color: c.textMuted, cursor: 'pointer', padding: '0.5rem', transition: 'color 0.2s' }} onMouseOver={e=>e.currentTarget.style.color=c.textMain} onMouseOut={e=>e.currentTarget.style.color=c.textMuted}>
                            <XCircle size={28} />
                        </button>
                    </div>
                    
                    <div style={{ padding: '2.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2.5rem', background: c.bgSubtle, padding: '1.25rem 1.5rem', borderRadius: '0.75rem', border: `1px solid ${c.border}` }}>
                            <div>
                                <div style={{ fontSize: '0.75rem', color: c.textMuted, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.25rem' }}>Execution Time</div>
                                <div style={{ color: c.textMain, fontWeight: 500, fontSize: '1.1rem' }}>{new Date(selectedLog.time).toLocaleString()}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '0.75rem', color: c.textMuted, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.25rem' }}>Status</div>
                                <div style={{ color: greenText, fontWeight: 600, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}><CheckCircle size={16}/> Success</div>
                            </div>
                        </div>
                        
                        <div style={{ marginBottom: '3rem' }}>
                            <div style={{ fontSize: '0.85rem', color: c.accentText, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Users size={16} /> User Query
                            </div>
                            <div style={{ background: isLight ? 'rgba(37, 99, 235, 0.06)' : 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.18)', padding: '1.5rem', borderRadius: '0.75rem', color: c.textMain, fontSize: '1.15rem', lineHeight: 1.6 }}>
                                {selectedLog.query}
                            </div>
                        </div>
                        
                        <div style={{ marginBottom: '3rem' }}>
                            <div style={{ fontSize: '0.85rem', color: purpleText, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Database size={16} /> Agent Response
                            </div>
                            <div className="markdown-body custom-markdown" style={{ background: isLight ? 'rgba(168, 85, 247, 0.05)' : 'rgba(168, 85, 247, 0.05)', border: '1px solid rgba(168, 85, 247, 0.18)', padding: '1.5rem', borderRadius: '0.75rem', color: c.textBody, fontSize: '1rem', lineHeight: 1.8 }}>
                                {selectedLog.answer ? (
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {selectedLog.answer}
                                    </ReactMarkdown>
                                ) : (
                                    <span style={{ fontStyle: 'italic', color: c.textMuted }}>No answer recorded in state.</span>
                                )}
                            </div>
                        </div>
                        
                        <div>
                            <div style={{ fontSize: '0.85rem', color: greenText, marginBottom: '1rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <FileText size={16} /> Documents Context Retrieved ({selectedLog.sources?.length || 0})
                            </div>
                            
                            {(!selectedLog.sources || selectedLog.sources.length === 0) ? (
                                <div style={{ color: c.textFaint, fontSize: '0.9rem', padding: '2rem', background: c.bgSubtle, borderRadius: '0.75rem', textAlign: 'center', border: `1px dashed ${c.border}` }}>The agent did not fetch any documents for this query.</div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {selectedLog.sources.map((src, i) => {
                                        const isExpanded = expandedSource === i;
                                        return (
                                            <div 
                                                key={i} 
                                                onClick={() => setExpandedSource(isExpanded ? null : i)}
                                                style={{ 
                                                    background: c.bgSubtle, padding: '1.5rem', borderRadius: '0.75rem', 
                                                    borderLeft: '4px solid #10b981', borderTop: `1px solid ${c.border}`, 
                                                    borderRight: `1px solid ${c.border}`, borderBottom: `1px solid ${c.border}`,
                                                    cursor: 'pointer', transition: 'background 0.2s'
                                                }}
                                                onMouseOver={e=>e.currentTarget.style.background=c.bgCardHover}
                                                onMouseOut={e=>e.currentTarget.style.background=c.bgSubtle}
                                            >
                                                <div style={{ fontSize: '0.9rem', color: greenText, marginBottom: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                                                        <FileText size={16} style={{ minWidth: '16px' }}/> {typeof src === 'string' ? src : (src.metadata?.source || src.metadata?.filename || 'System Chunk')}
                                                    </div>
                                                    <ChevronDown size={16} style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s' }} />
                                                </div>
                                                {(src.page_content || typeof src === 'string') && (
                                                    <div style={{ 
                                                        fontSize: '0.9rem', color: c.textMuted, lineHeight: 1.7, 
                                                        display: isExpanded ? 'block' : '-webkit-box', 
                                                        WebkitLineClamp: isExpanded ? 'unset' : 3, 
                                                        WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                                        transition: 'all 0.3s ease'
                                                    }}>
                                                        {typeof src === 'string' ? src.replace('CONTENT: ', '') : src.page_content}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )}
        
        <style>{`
            @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
            @keyframes spin { 100% { transform: rotate(360deg); } }
            
            /* Custom Scrollbar for Modal and App */
            ::-webkit-scrollbar {
                width: 8px;
                height: 8px;
            }
            ::-webkit-scrollbar-track {
                background: ${c.bgSubtle}; 
                border-radius: 4px;
            }
            ::-webkit-scrollbar-thumb {
                background: ${c.borderStrong}; 
                border-radius: 4px;
            }
            ::-webkit-scrollbar-thumb:hover {
                background: ${c.textMuted}; 
            }

            /* Fix Markdown Styling Spacing */
            .custom-markdown p { margin-top: 0; margin-bottom: 1rem; }
            .custom-markdown p:last-child { margin-bottom: 0; }
            .custom-markdown ul, .custom-markdown ol { margin-top: 0; padding-left: 1.5rem; margin-bottom: 1rem; }
            .custom-markdown li { margin-bottom: 0.5rem; }
            .custom-markdown h1, .custom-markdown h2, .custom-markdown h3 { margin-top: 1.5rem; margin-bottom: 0.75rem; color: ${c.textMain}; }

            /* Mobile Responsiveness */
            @media (max-width: 768px) {
                .admin-sidebar {
                    position: absolute !important;
                    height: 100vh !important;
                    width: ${sidebarExpanded ? '100%' : '70px'} !important;
                }
                .admin-main {
                    padding: 1rem !important;
                    display: ${sidebarExpanded ? 'none' : 'block'} !important;
                    margin-left: 70px !important;
                }
                .responsive-grid {
                    grid-template-columns: 1fr !important;
                }
                .responsive-flex {
                    flex-direction: column !important;
                }
            }
            /* Mobile Responsiveness */
            @media (max-width: 768px) {
                .admin-sidebar {
                    position: absolute !important;
                    height: 100vh !important;
                    width: ${sidebarExpanded ? '100%' : '70px'} !important;
                }
                .admin-main {
                    padding: 1.5rem 1rem !important;
                    display: ${sidebarExpanded ? 'none' : 'block'} !important;
                    margin-left: 70px !important;
                    width: calc(100% - 70px) !important;
                }
                .responsive-flex {
                    flex-direction: column !important;
                }
                .user-selector {
                    width: 100% !important;
                    position: static !important;
                }
            }
        `}</style>
        <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  )
}
