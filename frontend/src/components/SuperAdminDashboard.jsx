import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { 
    LogOut, Globe, Shield, Activity, Users, ShieldCheck, User,
    Menu, LayoutDashboard, Building2, CheckCircle, XCircle,
    Plus, Key, Eye, Clock, Database, Scale, FileText, ChevronDown, CreditCard, TrendingUp
} from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { formatIDR } from '../data/pricingPlans'
import { useTheme } from '../context/ThemeContext'
import ThemeToggle from './ThemeToggle'
import ProfileModal from './ProfileModal'
import HankaLogo from './HankaLogo'

export default function SuperAdminDashboard() {
  const { t } = useTranslation()
  const { isLight, c } = useTheme()
  const greenText = isLight ? '#059669' : '#34d399'
  const purpleText = isLight ? '#7c3aed' : '#c084fc'
  const redText = isLight ? '#dc2626' : '#f87171'
  const [activeTab, setActiveTab] = useState('dashboard') // dashboard, tenants, approvals, logs
  const [sidebarExpanded, setSidebarExpanded] = useState(window.innerWidth > 768)
  const [profileOpen, setProfileOpen] = useState(false)
  
  const [insights, setInsights] = useState(null)
  const [tenants, setTenants] = useState([])
  const [pendingUsers, setPendingUsers] = useState([])
  const [logs, setLogs] = useState([])
  const [billingOverview, setBillingOverview] = useState(null)
  
  // New Tenant Form
  const [newTenantId, setNewTenantId] = useState('')
  const [newTenantName, setNewTenantName] = useState('')
  const [isCreatingTenant, setIsCreatingTenant] = useState(false)
  const [createMsg, setCreateMsg] = useState('')

  // Upload Document to Tenant Form
  const [uploadFile, setUploadFile] = useState(null)
  const [uploadTenant, setUploadTenant] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState('')
  
  // Global Logs Filters
  const [logTenantFilter, setLogTenantFilter] = useState('all')
  const [logDateFilter, setLogDateFilter] = useState('all') // all, today, week, month
  const [logUserSearch, setLogUserSearch] = useState('')
  
  // Modal states for logs
  const [selectedLog, setSelectedLog] = useState(null)
  const [expandedSource, setExpandedSource] = useState(null)
  
  // Real data processing for charts
  const processChartData = () => {
      const queryCounts = {};
      const tenantUsers = {};
      
      logs.forEach(log => {
          // Format date as 'MMM DD'
          const dateObj = new Date(log.time);
          const date = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          queryCounts[date] = (queryCounts[date] || 0) + 1;
          
          const tenant = log.tenant_id || 'Unknown';
          if (!tenantUsers[tenant]) tenantUsers[tenant] = new Set();
          if (log.username) tenantUsers[tenant].add(log.username);
      });
      
      // Convert to array and sort chronologically (assuming logs are fetched desc, reverse to asc for chart)
      let queryData = Object.keys(queryCounts).map(date => ({
          name: date,
          queries: queryCounts[date],
          rawDate: new Date(date + ' ' + new Date().getFullYear()) // approximation for sorting
      })).sort((a, b) => a.rawDate - b.rawDate).slice(-14);
      
      if (queryData.length === 0) queryData = [{ name: 'No Data', queries: 0 }];
      
      let tenantData = Object.keys(tenantUsers).map(tenant => ({
          name: tenant.length > 15 ? tenant.substring(0,15)+'...' : tenant,
          users: tenantUsers[tenant].size
      }));
      
      if (tenantData.length === 0) tenantData = [{ name: 'No Tenants', users: 0 }];

      return { queryData, tenantData };
  };
  
  const { queryData, tenantData } = processChartData();
  
  const navigate = useNavigate()

  useEffect(() => {
    fetchData()
    fetchGlobalLogs()
    fetchBillingOverview()
  }, [])

  useEffect(() => {
      if (activeTab === 'dashboard') { fetchData(); fetchBillingOverview(); }
      else if (activeTab === 'tenants') fetchTenants()
      else if (activeTab === 'approvals') fetchPendingUsers()
      else if (activeTab === 'logs') fetchGlobalLogs()
      else if (activeTab === 'billing') fetchBillingOverview()
  }, [activeTab])

  const headers = { 
      'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}`,
      'Content-Type': 'application/json'
  }

  const fetchData = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/insights`, { headers })
      if (response.ok) {
        const data = await response.json()
        setInsights(data)
      }
    } catch (err) { console.error(err) }
  }
  
  const fetchTenants = async () => {
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/super/tenants`, { headers })
          if (res.ok) {
              const data = await res.json()
              setTenants(data.tenants)
          }
      } catch (e) { console.error(e) }
  }
  
  const fetchPendingUsers = async () => {
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/users/pending`, { headers })
          if (res.ok) {
              const data = await res.json()
              setPendingUsers(data.pending_users)
          }
      } catch (e) { console.error(e) }
  }
  
  const fetchGlobalLogs = async () => {
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/super/logs`, { headers })
          if (res.ok) {
              const data = await res.json()
              setLogs(data.logs)
          }
      } catch (e) { console.error(e) }
  }

  const fetchBillingOverview = async () => {
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/billing/super/overview`, { headers })
          if (res.ok) {
              setBillingOverview(await res.json())
          }
      } catch (e) { console.error(e) }
  }

  const handleCreateTenant = async (e) => {
      e.preventDefault()
      setIsCreatingTenant(true)
      setCreateMsg('')
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/super/tenants`, {
              method: 'POST',
              headers,
              body: JSON.stringify({ tenant_id: newTenantId, name: newTenantName })
          })
          const data = await res.json()
          if (res.ok) {
              setCreateMsg(`${t("superAdmin.alert_success_key")}${data.api_key}`)
              setNewTenantId('')
              setNewTenantName('')
              fetchTenants()
          } else {
              setCreateMsg(`${t("superAdmin.alert_error")}${data.detail}`)
          }
      } catch (err) {
          setCreateMsg(t("superAdmin.alert_conn_error"))
      } finally {
          setIsCreatingTenant(false)
      }
  }

  const handleUploadToTenant = async (e) => {
      e.preventDefault()
      if (!uploadFile || !uploadTenant) {
          setUploadMsg(t("superAdmin.alert_select_tenant"));
          return;
      }
      setIsUploading(true)
      setUploadMsg('')
      
      const formData = new FormData()
      formData.append('file', uploadFile)
      formData.append('target_tenant', uploadTenant)
      
      try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/files/upload`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${localStorage.getItem('rag_jwt')}`
                  // No Content-Type for FormData
              },
              body: formData
          })
          const data = await res.json()
          if (res.ok) {
              setUploadMsg(`${t("superAdmin.alert_upload_success")}${data.message}`)
              setUploadFile(null)
          } else {
              setUploadMsg(`${t("superAdmin.alert_error")}${data.detail}`)
          }
      } catch (err) {
          setUploadMsg(t("superAdmin.alert_conn_error"))
      } finally {
          setIsUploading(false)
      }
  }

  const handleUpdateStatus = async (username, status) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/admin/users/status`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ username, status })
      })
      if (response.ok) {
        fetchPendingUsers()
      }
    } catch (err) { console.error(err) }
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
                  width: '100%', padding: '1rem 1.5rem', 
                  background: isActive ? 'rgba(168, 85, 247, 0.14)' : 'transparent', 
                  border: 'none', 
                  borderRight: isActive ? '3px solid #a855f7' : '3px solid transparent',
                  color: isActive ? purpleText : c.textMuted, 
                  cursor: 'pointer', fontSize: '0.95rem', fontWeight: isActive ? 600 : 500,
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

    return (
    <div style={{ display: 'flex', width: '100%', height: '100vh', backgroundColor: c.bgAdmin, color: c.textMain, fontFamily: 'Inter, sans-serif', overflow: 'hidden', position: 'relative' }}>
        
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
                            <HankaLogo size={24} color={purpleText} />
                            Hanka Admin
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
                        Role: <strong style={{ color: c.textMain }}>SUPER_ADMIN</strong>
                    </div>
                )}
            </div>
            
            <div style={{ flex: 1, padding: '1.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <SidebarItem id="dashboard" icon={LayoutDashboard} label={t("superAdmin.sb_metrics")} />
                <SidebarItem id="tenants" icon={Building2} label={t("superAdmin.sb_tenants")} />
                <SidebarItem id="approvals" icon={ShieldCheck} label={t("superAdmin.sb_requests")} />
                <SidebarItem id="logs" icon={Activity} label={t("superAdmin.sb_logs")} />
                <SidebarItem id="billing" icon={CreditCard} label={t("superAdmin.sb_billing")} />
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
                    title={t("superAdmin.sb_logout")}
                >
                    <LogOut size={16} style={{ minWidth: '16px' }} /> 
                    {sidebarExpanded && <span>{t("superAdmin.sb_logout")}</span>}
                </button>
            </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="admin-main" style={{ flex: 1, overflowY: 'auto', padding: '1.75rem 2rem', scrollBehavior: 'smooth', position: 'relative', zIndex: 10 }}>
            <div style={{ maxWidth: '1280px', width: '100%', margin: '0 auto' }}>
                
                {/* 1. DASHBOARD TAB */}
                {activeTab === 'dashboard' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.65rem', margin: '0 0 0.25rem 0', fontWeight: 400, letterSpacing: '-0.3px', color: c.textMain }}>{t("superAdmin.dash_title_1")} <span style={{fontWeight: 700}}>{t("superAdmin.dash_title_2")}</span></h2>
                                <p style={{ color: c.textMuted, margin: 0, fontSize: '0.9rem' }}>{t("superAdmin.dash_desc")}</p>
                            </div>
                        </div>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.25rem 1.4rem', borderRadius: '0.9rem', boxShadow: c.cardShadow, position: 'relative', overflow: 'hidden' }}>
                                <div style={{ position: 'absolute', top: '-6px', right: '-6px', opacity: isLight ? 0.08 : 0.05, color: c.textMain }}><Building2 size={76} /></div>
                                <h3 style={{ margin: 0, color: c.textMuted, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                                    <Building2 size={16} /> {t("superAdmin.dash_metric_tenants")}
                                </h3>
                                <p style={{ fontSize: '2rem', margin: '0.65rem 0 0 0', fontWeight: 600, color: c.textMain, letterSpacing: '-0.5px' }}>{insights?.total_tenants || 0}</p>
                            </div>
                            
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.25rem 1.4rem', borderRadius: '0.9rem', boxShadow: c.cardShadow, position: 'relative', overflow: 'hidden' }}>
                                <div style={{ position: 'absolute', top: '-6px', right: '-6px', opacity: isLight ? 0.08 : 0.05, color: c.textMain }}><Users size={76} /></div>
                                <h3 style={{ margin: 0, color: c.textMuted, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                                    <Users size={16} /> {t("superAdmin.dash_metric_users")}
                                </h3>
                                <p style={{ fontSize: '2rem', margin: '0.65rem 0 0 0', fontWeight: 600, color: c.textMain, letterSpacing: '-0.5px' }}>{insights?.total_users || 0}</p>
                            </div>
                            
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.25rem 1.4rem', borderRadius: '0.9rem', boxShadow: c.cardShadow, position: 'relative', overflow: 'hidden' }}>
                                <div style={{ position: 'absolute', top: '-6px', right: '-6px', opacity: isLight ? 0.08 : 0.05, color: c.textMain }}><Activity size={76} /></div>
                                <h3 style={{ margin: 0, color: c.textMuted, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                                    <Activity size={16} /> {t("superAdmin.dash_metric_queries")}
                                </h3>
                                <p style={{ fontSize: '2rem', margin: '0.65rem 0 0 0', fontWeight: 600, color: c.textMain, letterSpacing: '-0.5px' }}>{insights?.total_queries || 0}</p>
                            </div>

                            <div style={{ background: isLight ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, #ffffff 100%)' : 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(255, 255, 255, 0.03) 100%)', backdropFilter: 'blur(20px)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1.25rem 1.4rem', borderRadius: '0.9rem', boxShadow: c.cardShadow, position: 'relative', overflow: 'hidden' }}>
                                <div style={{ position: 'absolute', top: '-6px', right: '-6px', opacity: isLight ? 0.12 : 0.08 }}><TrendingUp size={76} color="#10b981" /></div>
                                <h3 style={{ margin: 0, color: greenText, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                                    <CreditCard size={16} /> {t('superAdmin.dash_mrr_label', { count: billingOverview?.paid_tenants || 0 })}
                                </h3>
                                <p style={{ fontSize: '1.75rem', margin: '0.65rem 0 0 0', fontWeight: 700, color: c.textMain, letterSpacing: '-0.5px' }}>{formatIDR(billingOverview?.estimated_mrr || 0)}</p>
                            </div>
                        </div>

                        {/* Charts Section */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, padding: '1.35rem 1.5rem', borderRadius: '0.9rem', boxShadow: c.cardShadow }}>
                                <h3 style={{ margin: '0 0 1rem 0', color: c.textMain, fontSize: '0.95rem', fontWeight: 600 }}>{t("superAdmin.dash_chart_time")}</h3>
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
                                <h3 style={{ margin: '0 0 1rem 0', color: c.textMain, fontSize: '0.95rem', fontWeight: 600 }}>{t("superAdmin.dash_chart_users")}</h3>
                                <div style={{ width: '100%', height: '240px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={tenantData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={c.chartGrid} vertical={false} />
                                            <XAxis dataKey="name" stroke={c.chartAxis} fontSize={12} tickLine={false} axisLine={false} />
                                            <YAxis stroke={c.chartAxis} fontSize={12} tickLine={false} axisLine={false} />
                                            <Tooltip contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.border}`, borderRadius: '8px', color: c.textMain }} cursor={{ fill: c.bgSubtle }} />
                                            <Bar dataKey="users" fill="#a855f7" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. TENANTS TAB */}
                {activeTab === 'tenants' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                            <div>
                                <h2 style={{ fontSize: '2.2rem', margin: '0 0 0.5rem 0', fontWeight: 300, letterSpacing: '-0.5px', color: c.textMain }}>{t("superAdmin.ten_title_1")} <span style={{fontWeight: 700}}>{t("superAdmin.ten_title_2")}</span></h2>
                                <p style={{ color: c.textMuted, margin: 0 }}>{t("superAdmin.ten_desc")}</p>
                            </div>
                        </div>

                        <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem' }}>
                            {/* Tenant List */}
                            <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, borderRadius: '1rem', overflow: 'hidden', boxShadow: c.cardShadow }}>
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ borderBottom: `1px solid ${c.border}`, background: c.bgSubtle }}>
                                                <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{t("superAdmin.ten_th_id")}</th>
                                                <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{t("superAdmin.ten_th_name")}</th>
                                                <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{t("superAdmin.ten_th_plan")}</th>
                                                <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{t("superAdmin.ten_th_key")}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {tenants.map(t => (
                                                <tr key={t.id} style={{ borderBottom: `1px solid ${c.border}`, transition: 'background 0.2s' }} onMouseOver={e=>e.currentTarget.style.background=c.bgCardHover} onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                                                    <td style={{ padding: '1.25rem 1.5rem', fontWeight: 500, color: c.textMain }}>{t.id}</td>
                                                    <td style={{ padding: '1.25rem 1.5rem', color: c.textBody }}>{t.name}</td>
                                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                                        <span style={{
                                                            padding: '0.25rem 0.65rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase',
                                                            background: t.plan_id === 'enterprise' ? 'rgba(168, 85, 247, 0.18)' : (t.plan_id === 'business' ? c.accentSoftBg : c.bgSubtle),
                                                            color: t.plan_id === 'enterprise' ? purpleText : (t.plan_id === 'business' ? c.accentText : c.textBody)
                                                        }}>
                                                            {t.plan_id || 'starter'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '1.25rem 1.5rem' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: c.bgCode, padding: '0.4rem 0.75rem', borderRadius: '0.5rem', width: 'fit-content', border: `1px solid ${c.border}` }}>
                                                            <Key size={14} color={c.textMuted} />
                                                            <code style={{ fontSize: '0.85rem', color: purpleText }}>{t.api_key.substring(0, 12)}...</code>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {tenants.length === 0 && (
                                                <tr><td colSpan="4" style={{ padding: '3rem', textAlign: 'center', color: c.textMuted }}>{t("superAdmin.ten_empty")}</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            
                            {/* Forms Column */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                                {/* Create Tenant Form */}
                                <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, borderRadius: '1rem', padding: '1.5rem', height: 'fit-content', boxShadow: c.cardShadow }}>
                                    <h3 style={{ margin: '0 0 1.5rem 0', color: c.textMain, display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem' }}>
                                        <Plus size={18} /> New Instance
                                    </h3>
                                    
                                    {createMsg && (
                                        <div style={{ padding: '1rem', background: createMsg.includes('Success') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: createMsg.includes('Success') ? greenText : redText, borderRadius: '0.5rem', marginBottom: '1.5rem', fontSize: '0.9rem', border: `1px solid ${createMsg.includes('Success') ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}` }}>
                                            {createMsg}
                                        </div>
                                    )}
                                    
                                    <form onSubmit={handleCreateTenant} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.85rem', color: c.textMuted, marginBottom: '0.5rem' }}>{t("superAdmin.ten_new_id")}</label>
                                            <input 
                                                type="text" 
                                                value={newTenantId}
                                                onChange={(e) => setNewTenantId(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                                                required
                                                style={{ width: '100%', padding: '0.75rem', background: c.bgInput, border: `1px solid ${c.borderStrong}`, borderRadius: '0.5rem', color: c.textMain, outline: 'none' }}
                                            />
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.85rem', color: c.textMuted, marginBottom: '0.5rem' }}>{t("superAdmin.ten_new_name")}</label>
                                            <input 
                                                type="text" 
                                                value={newTenantName}
                                                onChange={(e) => setNewTenantName(e.target.value)}
                                                required
                                                style={{ width: '100%', padding: '0.75rem', background: c.bgInput, border: `1px solid ${c.borderStrong}`, borderRadius: '0.5rem', color: c.textMain, outline: 'none' }}
                                            />
                                        </div>
                                        <button 
                                            type="submit" 
                                            disabled={isCreatingTenant}
                                            style={{ width: '100%', padding: '0.85rem', background: '#a855f7', color: '#fff', border: 'none', borderRadius: '0.5rem', fontWeight: 600, cursor: isCreatingTenant ? 'not-allowed' : 'pointer', marginTop: '0.5rem', transition: 'background 0.2s' }}
                                            onMouseOver={e=> { if(!isCreatingTenant) e.currentTarget.style.background = '#9333ea' }}
                                            onMouseOut={e=> { if(!isCreatingTenant) e.currentTarget.style.background = '#a855f7' }}
                                        >
                                            {isCreatingTenant ? 'Provisioning...' : 'Provision Tenant'}
                                        </button>
                                    </form>
                                </div>

                                {/* Upload to Tenant Form */}
                                <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, borderRadius: '1rem', padding: '1.5rem', height: 'fit-content', boxShadow: c.cardShadow }}>
                                    <h3 style={{ margin: '0 0 1.5rem 0', color: c.textMain, display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem' }}>
                                        <Database size={18} /> Seed Knowledge Base
                                    </h3>
                                    
                                    {uploadMsg && (
                                        <div style={{ padding: '1rem', background: uploadMsg.includes('Success') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: uploadMsg.includes('Success') ? greenText : redText, borderRadius: '0.5rem', marginBottom: '1.5rem', fontSize: '0.9rem', border: `1px solid ${uploadMsg.includes('Success') ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}` }}>
                                            {uploadMsg}
                                        </div>
                                    )}
                                    
                                    <form onSubmit={handleUploadToTenant} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.85rem', color: c.textMuted, marginBottom: '0.5rem' }}>Select Target Tenant</label>
                                            <select 
                                                value={uploadTenant}
                                                onChange={(e) => setUploadTenant(e.target.value)}
                                                required
                                                style={{ width: '100%', padding: '0.75rem', background: c.bgInput, border: `1px solid ${c.borderStrong}`, borderRadius: '0.5rem', color: c.textMain, outline: 'none', cursor: 'pointer' }}
                                            >
                                                <option value="" disabled style={{ background: c.selectOptionBg, color: c.textMain }}>-- Select Tenant --</option>
                                                {tenants.map(t => (
                                                    <option key={t.id} value={t.id} style={{ background: c.selectOptionBg, color: c.textMain }}>{t.id} - {t.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.85rem', color: c.textMuted, marginBottom: '0.5rem' }}>Document File (PDF, TXT, DOCX)</label>
                                            <input 
                                                type="file"
                                                accept=".pdf,.txt,.docx"
                                                onChange={(e) => setUploadFile(e.target.files[0])}
                                                required
                                                style={{ width: '100%', padding: '0.65rem', background: c.bgInput, border: `1px dashed ${c.borderStrong}`, borderRadius: '0.5rem', color: c.textMain, outline: 'none', fontSize: '0.9rem' }}
                                            />
                                        </div>
                                        <button 
                                            type="submit" 
                                            disabled={isUploading}
                                            style={{ width: '100%', padding: '0.85rem', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '0.5rem', fontWeight: 600, cursor: isUploading ? 'not-allowed' : 'pointer', marginTop: '0.5rem', transition: 'background 0.2s' }}
                                            onMouseOver={e=> { if(!isUploading) e.currentTarget.style.background = '#2563eb' }}
                                            onMouseOut={e=> { if(!isUploading) e.currentTarget.style.background = '#3b82f6' }}
                                        >
                                            {isUploading ? 'Uploading & Processing...' : 'Upload File'}
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. APPROVALS TAB */}
                {activeTab === 'approvals' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ marginBottom: '2rem' }}>
                            <h2 style={{ fontSize: '2.2rem', margin: '0 0 0.5rem 0', fontWeight: 300, letterSpacing: '-0.5px', color: c.textMain }}>Global Access <span style={{fontWeight: 700}}>Requests</span></h2>
                            <p style={{ color: c.textMuted, margin: 0 }}>Review and approve initial Tenant Admins and cross-tenant users.</p>
                        </div>
                        
                        <div style={{ background: c.bgCard, backdropFilter: 'blur(20px)', border: `1px solid ${c.border}`, borderRadius: '1rem', overflow: 'hidden', boxShadow: c.cardShadow }}>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr style={{ borderBottom: `1px solid ${c.border}`, background: c.bgSubtle }}>
                                            <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{t("superAdmin.req_th_user")}</th>
                                            <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Target Tenant</th>
                                            <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Role Requested</th>
                                            <th style={{ padding: '1rem 1.5rem', color: c.textMuted, fontWeight: 500, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', textAlign: 'right' }}>{t("superAdmin.req_th_actions")}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pendingUsers.map(user => (
                                            <tr key={user.username} style={{ borderBottom: `1px solid ${c.border}`, transition: 'background 0.2s' }} onMouseOver={e=>e.currentTarget.style.background=c.bgCardHover} onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                                                <td style={{ padding: '1.25rem 1.5rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.75rem', color: c.textMain }}>
                                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #a855f7)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
                                                        {user.username.charAt(0).toUpperCase()}
                                                    </div>
                                                    {user.username}
                                                </td>
                                                <td style={{ padding: '1.25rem 1.5rem' }}>
                                                    <span style={{ background: c.bgSubtle, color: c.textBody, padding: '0.35rem 0.75rem', borderRadius: '1rem', fontSize: '0.85rem', border: `1px solid ${c.border}` }}>
                                                        {user.tenant_id}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '1.25rem 1.5rem' }}>
                                                    <span style={{ 
                                                        color: user.role === 'tenant_admin' ? purpleText : c.accentText, 
                                                        background: user.role === 'tenant_admin' ? 'rgba(168, 85, 247, 0.12)' : c.accentSoftBg,
                                                        padding: '0.35rem 0.75rem', borderRadius: '1rem', fontSize: '0.85rem', fontWeight: 600
                                                    }}>
                                                        {user.role}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                                                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                                        <button 
                                                            onClick={() => handleUpdateStatus(user.username, 'approved')}
                                                            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(16, 185, 129, 0.12)', color: greenText, border: '1px solid rgba(16, 185, 129, 0.25)', padding: '0.5rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, transition: 'background 0.2s' }}
                                                            onMouseOver={e=>e.currentTarget.style.background='rgba(16, 185, 129, 0.2)'}
                                                            onMouseOut={e=>e.currentTarget.style.background='rgba(16, 185, 129, 0.12)'}
                                                        >
                                                            <CheckCircle size={16} /> Approve
                                                        </button>
                                                        <button 
                                                            onClick={() => handleUpdateStatus(user.username, 'rejected')}
                                                            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(239, 68, 68, 0.12)', color: redText, border: '1px solid rgba(239, 68, 68, 0.25)', padding: '0.5rem 1rem', borderRadius: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, transition: 'background 0.2s' }}
                                                            onMouseOver={e=>e.currentTarget.style.background='rgba(239, 68, 68, 0.2)'}
                                                            onMouseOut={e=>e.currentTarget.style.background='rgba(239, 68, 68, 0.12)'}
                                                        >
                                                            <XCircle size={16} /> Reject
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {pendingUsers.length === 0 && (
                                            <tr>
                                                <td colSpan="4" style={{ padding: '3rem', textAlign: 'center', color: c.textMuted }}>
                                                    <ShieldCheck size={48} style={{ opacity: 0.25, marginBottom: '1rem' }} />
                                                    <div>All caught up. No pending requests.</div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* 4. GLOBAL LOGS TAB */}
                {activeTab === 'logs' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
                            <div>
                                <h2 style={{ fontSize: '2.2rem', margin: '0 0 0.5rem 0', fontWeight: 300, letterSpacing: '-0.5px', color: c.textMain }}>Global Agentic <span style={{fontWeight: 700}}>Logs</span></h2>
                                <p style={{ color: c.textMuted, margin: 0 }}>System-wide monitoring of all RAG interactions.</p>
                            </div>
                            
                            {/* Filters */}
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                {/* Username Search */}
                                <input 
                                    type="text"
                                    placeholder="Search username..."
                                    value={logUserSearch}
                                    onChange={(e) => setLogUserSearch(e.target.value)}
                                    style={{ padding: '0.65rem 1rem', background: c.bgInput, border: `1px solid ${c.borderStrong}`, borderRadius: '0.5rem', color: c.textMain, fontSize: '0.85rem', outline: 'none', minWidth: '150px' }}
                                />
                                
                                {/* Tenant Filter */}
                                <select 
                                    value={logTenantFilter}
                                    onChange={(e) => setLogTenantFilter(e.target.value)}
                                    style={{ padding: '0.65rem 1rem', background: c.bgInput, border: `1px solid ${c.borderStrong}`, borderRadius: '0.5rem', color: c.textMain, fontSize: '0.85rem', outline: 'none', cursor: 'pointer' }}
                                >
                                    <option value="all" style={{ background: c.selectOptionBg, color: c.textMain }}>All Tenants</option>
                                    {[...new Set(logs.map(l => l.tenant_id))].map(tId => (
                                        <option key={tId} value={tId} style={{ background: c.selectOptionBg, color: c.textMain }}>Tenant: {tId}</option>
                                    ))}
                                </select>

                                {/* Date Filter */}
                                <select 
                                    value={logDateFilter}
                                    onChange={(e) => setLogDateFilter(e.target.value)}
                                    style={{ padding: '0.65rem 1rem', background: c.bgInput, border: `1px solid ${c.borderStrong}`, borderRadius: '0.5rem', color: c.textMain, fontSize: '0.85rem', outline: 'none', cursor: 'pointer' }}
                                >
                                    <option value="all" style={{ background: c.selectOptionBg, color: c.textMain }}>{t("superAdmin.log_filter_all")}</option>
                                    <option value="today" style={{ background: c.selectOptionBg, color: c.textMain }}>{t("superAdmin.log_filter_today")}</option>
                                    <option value="week" style={{ background: c.selectOptionBg, color: c.textMain }}>{t("superAdmin.log_filter_week")}</option>
                                    <option value="month" style={{ background: c.selectOptionBg, color: c.textMain }}>{t("superAdmin.log_filter_month")}</option>
                                </select>
                            </div>
                        </div>
                        
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            {(() => {
                                const filteredLogs = logs.filter(log => {
                                    // Tenant filter
                                    if (logTenantFilter !== 'all' && log.tenant_id !== logTenantFilter) return false;
                                    
                                    // Username search
                                    if (logUserSearch && !log.username.toLowerCase().includes(logUserSearch.toLowerCase())) return false;
                                    
                                    // Date filter
                                    if (logDateFilter !== 'all') {
                                        const logDate = new Date(log.time);
                                        const now = new Date();
                                        const diffDays = (now - logDate) / (1000 * 60 * 60 * 24);
                                        if (logDateFilter === 'today' && logDate.toDateString() !== now.toDateString()) return false;
                                        if (logDateFilter === 'week' && diffDays > 7) return false;
                                        if (logDateFilter === 'month' && diffDays > 30) return false;
                                    }
                                    return true;
                                });

                                if (filteredLogs.length === 0) {
                                    return (
                                        <div style={{ padding: '4rem', textAlign: 'center', color: c.textMuted, background: c.bgCard, backdropFilter: 'blur(20px)', borderRadius: '1rem', border: `1px dashed ${c.borderStrong}` }}>
                                            <Activity size={48} style={{ opacity: 0.25, marginBottom: '1rem' }} />
                                            <div>No activity matches your filters.</div>
                                        </div>
                                    );
                                }

                                return filteredLogs.map((log, i) => (
                                    <div key={i} onClick={() => setSelectedLog(log)} style={{ 
                                        background: c.bgCard, backdropFilter: 'blur(20px)', padding: '1.5rem', borderRadius: '1rem', 
                                        border: `1px solid ${c.border}`, display: 'grid', gridTemplateColumns: '200px 1fr', gap: '2rem',
                                        transition: 'background 0.2s', cursor: 'pointer', boxShadow: c.cardShadow
                                    }} onMouseOver={e=>e.currentTarget.style.background=c.bgCardHover} onMouseOut={e=>e.currentTarget.style.background=c.bgCard}>
                                        
                                        <div style={{ borderRight: `1px solid ${c.border}`, paddingRight: '1rem' }}>
                                            <div style={{ fontSize: '0.8rem', color: c.textMuted, display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.5rem' }}>
                                                <Clock size={14} /> {new Date(log.time).toLocaleString()}
                                            </div>
                                            <div style={{ fontWeight: 600, color: c.textMain, marginBottom: '0.5rem' }}>{log.username}</div>
                                            <div style={{ display: 'inline-block', background: 'rgba(168, 85, 247, 0.12)', color: purpleText, padding: '0.25rem 0.6rem', borderRadius: '0.5rem', fontSize: '0.75rem', border: '1px solid rgba(168, 85, 247, 0.25)' }}>
                                                {log.tenant_id}
                                            </div>
                                        </div>
                                        
                                        <div>
                                            <div style={{ color: c.textMain, fontSize: '1.05rem', marginBottom: '1rem', lineHeight: 1.5 }}>
                                                <strong style={{ color: c.accentText }}>Q:</strong> {log.query}
                                            </div>
                                            <div style={{ color: c.textMuted, fontSize: '0.95rem', lineHeight: 1.6, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                <strong style={{ color: greenText }}>A:</strong> {log.answer}
                                            </div>
                                        </div>
                                    </div>
                                ));
                            })()}
                        </div>
                    </div>
                )}

                {/* 5. BILLING & REVENUE TAB */}
                {activeTab === 'billing' && (
                    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <h2 style={{ fontSize: '1.65rem', margin: '0 0 0.25rem 0', fontWeight: 400, letterSpacing: '-0.3px', color: c.textMain }}>
                                {t('superAdmin.bill_title_1')} <span style={{fontWeight: 700}}>{t('superAdmin.bill_title_2')}</span>
                            </h2>
                            <p style={{ color: c.textMuted, margin: 0, fontSize: '0.9rem' }}>{t('superAdmin.bill_desc')}</p>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                            <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.28)', borderRadius: '0.9rem', padding: '1.25rem 1.4rem' }}>
                                <div style={{ fontSize: '0.82rem', color: greenText, fontWeight: 600 }}>{t('superAdmin.bill_total_revenue')}</div>
                                <div style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: '0.45rem', color: c.textMain }}>{formatIDR(billingOverview?.total_revenue || 0)}</div>
                            </div>
                            <div style={{ background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.28)', borderRadius: '0.9rem', padding: '1.25rem 1.4rem' }}>
                                <div style={{ fontSize: '0.82rem', color: c.accentText, fontWeight: 600 }}>{t('superAdmin.bill_estimated_mrr')}</div>
                                <div style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: '0.45rem', color: c.textMain }}>{formatIDR(billingOverview?.estimated_mrr || 0)}</div>
                            </div>
                            <div style={{ background: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.28)', borderRadius: '0.9rem', padding: '1.25rem 1.4rem' }}>
                                <div style={{ fontSize: '0.82rem', color: purpleText, fontWeight: 600 }}>{t('superAdmin.bill_paid_tenants')}</div>
                                <div style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: '0.45rem', color: c.textMain }}>{billingOverview?.paid_tenants || 0} {t('superAdmin.bill_tenant_unit')}</div>
                            </div>
                            <div style={{ background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '0.9rem', padding: '1.25rem 1.4rem', boxShadow: c.cardShadow }}>
                                <div style={{ fontSize: '0.82rem', color: c.textBody, fontWeight: 600 }}>{t('superAdmin.bill_total_tx')}</div>
                                <div style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: '0.45rem', color: c.textMain }}>{billingOverview?.total_transactions || 0}</div>
                            </div>
                        </div>

                        <div style={{ background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '1rem', overflow: 'hidden', boxShadow: c.cardShadow }}>
                            <div style={{ padding: '1.25rem 1.5rem', borderBottom: `1px solid ${c.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: c.bgSubtle }}>
                                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: c.textMain }}>{t('superAdmin.bill_tx_log_title')}</h3>
                                <span style={{ fontSize: '0.8rem', color: c.textMuted }}>{t('superAdmin.bill_tx_entries', { count: billingOverview?.transactions?.length || 0 })}</span>
                            </div>
                            {(!billingOverview?.transactions || billingOverview.transactions.length === 0) ? (
                                <div style={{ padding: '3rem', textAlign: 'center', color: c.textMuted }}>
                                    {t('superAdmin.bill_tx_empty')}
                                </div>
                            ) : (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                                        <thead>
                                            <tr style={{ background: c.bgSubtle, borderBottom: `1px solid ${c.border}` }}>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('superAdmin.bill_th_invoice')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('superAdmin.bill_th_company')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('superAdmin.bill_th_plan')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('superAdmin.bill_th_method')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('superAdmin.bill_th_amount')}</th>
                                                <th style={{ padding: '1rem 1.25rem', color: c.textMuted }}>{t('superAdmin.bill_th_status')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {billingOverview.transactions.map(tx => (
                                                <tr key={tx.invoice_id} style={{ borderBottom: `1px solid ${c.border}` }}>
                                                    <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: c.accentText }}>{tx.invoice_id}</td>
                                                    <td style={{ padding: '1rem 1.25rem' }}>
                                                        <div style={{ fontWeight: 600, color: c.textMain }}>{tx.company_name}</div>
                                                        <div style={{ fontSize: '0.78rem', color: c.textMuted }}>{tx.tenant_id} • {tx.email}</div>
                                                    </td>
                                                    <td style={{ padding: '1rem 1.25rem', color: c.textMain }}>{tx.plan_name} ({tx.billing_cycle})</td>
                                                    <td style={{ padding: '1rem 1.25rem', color: c.textBody }}>{tx.payment_method}</td>
                                                    <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: c.textMain }}>{formatIDR(tx.amount)}</td>
                                                    <td style={{ padding: '1rem 1.25rem' }}><span style={{ background: 'rgba(16, 185, 129, 0.15)', color: greenText, padding: '0.2rem 0.6rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 700 }}>{tx.status}</span></td>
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
                            <Activity size={20} color={purpleText}/> Activity Insights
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
                                <div style={{ fontSize: '0.75rem', color: c.textMuted, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.25rem' }}>{t("superAdmin.req_th_status")}</div>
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
                            <div className="markdown-body custom-markdown" style={{ background: 'rgba(168, 85, 247, 0.05)', border: '1px solid rgba(168, 85, 247, 0.18)', padding: '1.5rem', borderRadius: '0.75rem', color: c.textBody, fontSize: '1rem', lineHeight: 1.8 }}>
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
                    padding: 1.5rem 1rem !important;
                    display: ${sidebarExpanded ? 'none' : 'block'} !important;
                    margin-left: 70px !important;
                    width: calc(100% - 70px) !important;
                }
                .responsive-grid {
                    grid-template-columns: 1fr !important;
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
