import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Scale, Check, ArrowLeft } from 'lucide-react'
import { useGoogleLogin } from '@react-oauth/google'

export default function LoginRegister() {
  const [isLogin, setIsLogin] = useState(true)
  const [isNewTenant, setIsNewTenant] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [tenantName, setTenantName] = useState('')
  const [tenantId, setTenantId] = useState('')
  const [providedTenantId, setProvidedTenantId] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  
  const [showGoogleOnboarding, setShowGoogleOnboarding] = useState(false)
  const [googleOnboardingStep, setGoogleOnboardingStep] = useState('select') 
  
  const navigate = useNavigate()
  const { t } = useTranslation()

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        setIsLoading(true);
        // Fetch user info from Google
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
        });
        const userInfo = await res.json();
        
        // Use the email as the username for consistency
        const googleEmail = userInfo.email;
        setEmail(googleEmail);
        setUsername(googleEmail);

        // Try to log them in directly
        const loginRes = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: googleEmail, password: 'google_oauth_dummy' })
        });

        if (loginRes.ok) {
          // User already exists and is approved!
          const data = await loginRes.json();
          localStorage.setItem('rag_jwt', data.access_token);
          localStorage.setItem('rag_role', data.role);
          localStorage.setItem('rag_tenant', data.tenant_id);
          localStorage.removeItem('rag_has_seen_onboarding');
          
          if (data.role === 'super_admin') navigate('/admin/super');
          else if (data.role === 'tenant_admin') navigate('/admin/tenant');
          else {
            if (localStorage.getItem('rag_was_pending') === 'true') {
              localStorage.setItem('rag_show_approved_toast', 'true');
              localStorage.removeItem('rag_was_pending');
            }
            navigate('/chat');
          }
        } else if (loginRes.status === 403) {
          // Account exists but pending or rejected
          const errData = await loginRes.json();
          if (errData.detail && errData.detail.toLowerCase().includes("menunggu")) {
             localStorage.setItem('rag_was_pending', 'true');
             navigate('/waiting-approval');
          } else {
             setErrorMsg(errData.detail || "Akses akun Google Anda ditolak.");
          }
        } else {
          // User does not exist (401), show onboarding!
          setShowGoogleOnboarding(true);
        }
      } catch (err) {
         setErrorMsg("Gagal memverifikasi akun Google.");
      } finally {
         setIsLoading(false);
      }
    },
    onError: () => setErrorMsg('Google Login dibatalkan atau gagal.')
  });

  const handleGoogleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    try {
      const endpoint = '/auth/register';
      const payload = isNewTenant 
          ? { email: email, username: email, password: 'google_oauth_dummy', tenant_id: tenantId, tenant_name: tenantName, role: 'tenant_admin' }
          : { email: email, username: email, password: 'google_oauth_dummy', tenant_id: tenantId, role: 'regular_user' }

      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        if (!isNewTenant) {
          navigate('/waiting-approval')
        } else {
          const loginRes = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: email, password: 'google_oauth_dummy' })
          })
          if (loginRes.ok) {
            const data = await loginRes.json()
            localStorage.setItem('rag_jwt', data.access_token)
            localStorage.setItem('rag_role', data.role)
            localStorage.setItem('rag_tenant', data.tenant_id)
            navigate('/admin/tenant')
          } else {
            const loginErr = await loginRes.json();
            setErrorMsg(loginErr.detail || "Auto-login gagal. Silakan coba login manual.");
          }
        }
      } else {
        const errorData = await response.json()
        setErrorMsg(errorData.detail || 'Terjadi kesalahan pada server.')
      }
    } catch (error) {
      console.error(error)
      setErrorMsg('Gagal terhubung ke server. Periksa koneksi internet Anda.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg('')
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('rag_jwt', data.access_token)
        localStorage.setItem('rag_role', data.role)
        localStorage.setItem('rag_tenant', data.tenant_id)
        localStorage.removeItem('rag_has_seen_onboarding')
        
        if (data.role === 'super_admin') navigate('/admin/super')
        else if (data.role === 'tenant_admin') navigate('/admin/tenant')
        else {
          if (localStorage.getItem('rag_was_pending') === 'true') {
            localStorage.setItem('rag_show_approved_toast', 'true');
            localStorage.removeItem('rag_was_pending');
          }
          navigate('/chat')
        }
      } else if (response.status === 403) {
        const errorData = await response.json();
        if (errorData.detail && errorData.detail.toLowerCase().includes("menunggu")) {
          localStorage.setItem('rag_was_pending', 'true');
          navigate('/waiting-approval');
        } else {
          setErrorMsg(errorData.detail || 'Akses ditolak');
        }
      } else {
        const err = await response.json()
        setErrorMsg(err.detail || 'Login failed')
      }
    } catch (err) {
      setErrorMsg('Error connecting to server')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg('')
    try {
      let payload = { username, password, email }
      if (isNewTenant) {
        const tenantId = tenantName.toLowerCase().replace(/[^a-z0-9]/g, '_')
        payload.tenant_id = tenantId
        payload.tenant_name = tenantName
        payload.role = "tenant_admin"
      } else {
        payload.tenant_id = providedTenantId
        payload.role = "regular_user"
      }
      
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (response.ok) {
        alert('Registration successful! Please wait for admin approval.')
        setIsLogin(true)
      } else {
        const err = await response.json()
        const errMsg = Array.isArray(err.detail) ? err.detail[0].msg : err.detail
        setErrorMsg(errMsg || 'Registration failed')
      }
    } catch (err) {
      setErrorMsg('Error connecting to server')
    } finally {
      setIsLoading(false)
    }
  }

  const inputStyle = {
    width: '100%', 
    padding: '0.85rem 1rem', 
    borderRadius: '4px', 
    background: '#fff', 
    border: '1px solid #d1d5db', 
    color: '#111827', 
    outline: 'none', 
    fontSize: '0.95rem',
    transition: 'border 0.2s'
  }

  if (showGoogleOnboarding) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', background: '#05070f', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '2rem', justifyContent: 'center', alignItems: 'center' }}>
          <header style={{ width: '100%', maxWidth: '400px', marginBottom: '2rem' }}>
            <button onClick={() => setShowGoogleOnboarding(false)} style={{ background: 'transparent', border: 'none', color: '#a1a1aa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', transition: 'color 0.2s', padding: 0 }}>
              <ArrowLeft size={16} /> Batal / Kembali Login
            </button>
          </header>
          <main style={{ maxWidth: '400px', width: '100%', animation: 'fadeIn 0.3s ease-out' }}>
            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
              <Scale size={48} color="#3b82f6" style={{ marginBottom: '1rem' }} />
              <h1 style={{ fontSize: '1.75rem', fontWeight: 600, color: '#f8fafc', marginBottom: '0.5rem' }}>Selamat Datang!</h1>
              <p style={{ color: '#94a3b8', fontSize: '0.95rem', lineHeight: 1.6 }}>
                Akun Google Anda berhasil diautentikasi. Karena ini pertama kalinya Anda masuk, silakan pilih ruang kerja (workspace) perusahaan Anda.
              </p>
            </div>
            {googleOnboardingStep === 'select' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <button 
                  onClick={() => { setGoogleOnboardingStep('join'); setIsNewTenant(false); }}
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', padding: '1.5rem', borderRadius: '12px', color: '#fff', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
                >
                  <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem' }}>Gabung Perusahaan</h3>
                  <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>Saya memiliki ID Perusahaan (Tenant ID) dari Administrator saya.</p>
                </button>
                <button 
                  onClick={() => { setGoogleOnboardingStep('create'); setIsNewTenant(true); }}
                  style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.2)', padding: '1.5rem', borderRadius: '12px', color: '#fff', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
                >
                  <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: '#60a5fa' }}>Buat Perusahaan Baru</h3>
                  <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>Saya adalah Administrator dan ingin membuat ruang kerja baru.</p>
                </button>
              </div>
            )}
            {(googleOnboardingStep === 'join' || googleOnboardingStep === 'create') && (
              <form onSubmit={handleGoogleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.3s ease-out' }}>
                {errorMsg && (
                  <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', padding: '1rem', borderRadius: '8px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    ⚠️ {errorMsg}
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>{t('login.tenant_label')}</label>
                  <input type="text" value={tenantId} onChange={e => setTenantId(e.target.value)} required placeholder={t('login.tenant_placeholder')} style={{ width: '100%', padding: '0.85rem', borderRadius: '4px', background: '#0f172a', border: '1px solid #1e293b', color: '#f8fafc', fontSize: '0.95rem' }} />
                </div>
                {googleOnboardingStep === 'create' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>Nama Tampilan Perusahaan</label>
                    <input type="text" value={tenantName} onChange={e => setTenantName(e.target.value)} required placeholder="Misal: Apple Inc." style={{ width: '100%', padding: '0.85rem', borderRadius: '4px', background: '#0f172a', border: '1px solid #1e293b', color: '#f8fafc', fontSize: '0.95rem' }} />
                  </div>
                )}
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  <button type="button" onClick={() => setGoogleOnboardingStep('select')} style={{ flex: 1, background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '0.85rem', borderRadius: '4px', cursor: 'pointer' }}>Kembali</button>
                  <button type="submit" disabled={isLoading} style={{ flex: 2, background: '#3b82f6', border: 'none', color: '#fff', padding: '0.85rem', borderRadius: '4px', cursor: isLoading ? 'wait' : 'pointer', fontWeight: 600 }}>{isLoading ? 'Memproses...' : 'Selesai & Masuk'}</button>
                </div>
              </form>
            )}
          </main>
        </div>
        <div className="hide-mobile" style={{ 
          flex: '0 0 45%', 
          position: 'relative',
          backgroundImage: 'url(/hero_bg.png)', 
          backgroundSize: 'cover', 
          backgroundPosition: 'center',
          padding: '3rem 4rem',
          color: '#fff',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Soft dark overlay to make text pop against the background */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.3) 100%)' }}></div>
          
          <div style={{ position: 'relative', zIndex: 10, marginTop: 'auto', marginBottom: 'auto' }}>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 300, marginBottom: '3rem', lineHeight: 1.4 }}>
              Unlock the power of <span style={{ fontWeight: 600 }}>Enterprise AI</span><br/>
              with absolute privacy.
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <Check size={20} color="#38bdf8" style={{ marginTop: '0.2rem', flexShrink: 0 }} />
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.35rem' }}>Absolute Data Isolation</h3>
                  <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.5, maxWidth: '90%' }}>
                    Multi-tenant Qdrant collections ensure your proprietary data never leaks across organizational boundaries.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <Check size={20} color="#38bdf8" style={{ marginTop: '0.2rem', flexShrink: 0 }} />
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.35rem' }}>Semantic Caching</h3>
                  <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.5, maxWidth: '90%' }}>
                    Reduces API costs and query latency by caching similar responses across your tenant's workspace.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "'Inter', sans-serif", background: '#000', color: '#fff', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
      {/* Background Gradient Mesh */}
      <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '50%', height: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0) 70%)', zIndex: 0 }}></div>
      <div style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '60%', height: '60%', background: 'radial-gradient(circle, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0) 70%)', zIndex: 0 }}></div>

      <div style={{ position: 'relative', zIndex: 10, width: '100%', maxWidth: '420px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', textDecoration: 'none', marginBottom: '2rem' }}>
          <Scale size={24} />
        </Link>

        <h2 style={{ fontSize: '1.75rem', fontWeight: 600, color: '#fff', textAlign: 'center', margin: '0 0 0.5rem 0', letterSpacing: '-0.02em' }}>
          {isLogin ? 'Log in to Hanka' : 'Create an account'}
        </h2>
        
        <div style={{ fontSize: '0.95rem', color: '#a1a1aa', textAlign: 'center', marginBottom: '2rem' }}>
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button 
            onClick={() => setIsLogin(!isLogin)}
            style={{ background: 'none', border: 'none', color: '#fff', fontWeight: 600, cursor: 'pointer', padding: 0 }}
          >
            {isLogin ? 'Sign up' : 'Log in'}.
          </button>
        </div>

        {/* OAuth Buttons */}
        <div style={{ display: 'flex', gap: '1rem', width: '100%', marginBottom: '1.5rem' }}>
          <button 
            type="button"
            onClick={() => googleLogin()}
            style={{ 
              flex: 1, padding: '0.75rem', borderRadius: '8px', 
              background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', 
              fontWeight: 500, fontSize: '0.95rem', cursor: 'pointer',
              display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem',
              transition: 'background 0.2s', position: 'relative'
            }}
            onMouseOver={e=>e.currentTarget.style.background='rgba(255,255,255,0.08)'}
            onMouseOut={e=>e.currentTarget.style.background='rgba(255,255,255,0.05)'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#fff"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#fff"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#fff"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#fff"/><path d="M1 1h22v22H1z" fill="none"/></svg>
            Google
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', width: '100%', marginBottom: '1.5rem' }}>
          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)' }} />
          <span style={{ padding: '0 1rem', color: '#71717a', fontSize: '0.85rem' }}>or</span>
          <hr style={{ flex: 1, border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)' }} />
        </div>

        <form onSubmit={isLogin ? handleLogin : handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
          
          {errorMsg && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5', padding: '1rem', borderRadius: '8px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              ⚠️ {errorMsg}
            </div>
          )}

          {!isLogin && (
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '8px' }}>
              <button type="button" onClick={() => setIsNewTenant(true)} style={{flex:1, padding: '0.5rem', background: isNewTenant ? 'rgba(255,255,255,0.1)' : 'transparent', color: isNewTenant ? '#fff' : '#a1a1aa', border: 'none', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s', fontWeight: isNewTenant ? 500 : 400}}>Create Workspace</button>
              <button type="button" onClick={() => setIsNewTenant(false)} style={{flex:1, padding: '0.5rem', background: !isNewTenant ? 'rgba(255,255,255,0.1)' : 'transparent', color: !isNewTenant ? '#fff' : '#a1a1aa', border: 'none', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s', fontWeight: !isNewTenant ? 500 : 400}}>Join Workspace</button>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#a1a1aa', marginBottom: '0.5rem' }}>Username</label>
            <input 
              type="text" 
              value={username} 
              onChange={e => setUsername(e.target.value)}
              required
              placeholder="Enter your username"
              style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none', fontSize: '0.95rem', transition: 'border 0.2s' }} 
              onFocus={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.3)'}
              onBlur={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.1)'}
            />
          </div>

          {!isLogin && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#a1a1aa', marginBottom: '0.5rem' }}>Email Address</label>
                <input 
                  type="email" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="alan.turing@example.com"
                  style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none', fontSize: '0.95rem', transition: 'border 0.2s' }} 
                  onFocus={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.3)'}
                  onBlur={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.1)'}
                />
              </div>

              {isNewTenant ? (
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: '#a1a1aa', marginBottom: '0.5rem' }}>Workspace Name</label>
                  <input 
                    type="text" 
                    value={tenantName} 
                    onChange={e => setTenantName(e.target.value)}
                    required={isNewTenant}
                    placeholder="e.g. Apple, Tesla"
                    style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none', fontSize: '0.95rem', transition: 'border 0.2s' }} 
                    onFocus={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.3)'}
                    onBlur={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.1)'}
                  />
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: '#a1a1aa', marginBottom: '0.5rem' }}>Workspace ID</label>
                  <input 
                    type="text" 
                    value={providedTenantId} 
                    onChange={e => setProvidedTenantId(e.target.value)}
                    required={!isNewTenant}
                    placeholder="e.g. apple_inc"
                    style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none', fontSize: '0.95rem', transition: 'border 0.2s' }} 
                    onFocus={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.3)'}
                    onBlur={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.1)'}
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#a1a1aa', marginBottom: '0.5rem' }}>
              Password
            </label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              style={{ width: '100%', padding: '0.85rem 1rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none', fontSize: '0.95rem', transition: 'border 0.2s' }} 
              onFocus={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.3)'}
              onBlur={e=>e.currentTarget.style.border='1px solid rgba(255,255,255,0.1)'}
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            style={{ 
              marginTop: '0.5rem', padding: '0.85rem', borderRadius: '8px', 
              background: '#fff', color: '#000', border: 'none', 
              fontWeight: 600, fontSize: '0.95rem', cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem',
              transition: 'background 0.2s', opacity: isLoading ? 0.7 : 1
            }}
            onMouseOver={e=>{if(!isLoading) e.currentTarget.style.background='#f4f4f5'}}
            onMouseOut={e=>{if(!isLoading) e.currentTarget.style.background='#fff'}}
          >
            {isLoading ? 'Processing...' : (isLogin ? 'Log In' : 'Sign Up')}
          </button>

        </form>

        <div style={{ marginTop: '2.5rem', textAlign: 'center', fontSize: '0.8rem', color: '#71717a', lineHeight: 1.6 }}>
          By signing in, you agree to our <Link to="/terms" style={{color: '#a1a1aa', textDecoration: 'underline'}}>Terms</Link> and <Link to="/privacy" style={{color: '#a1a1aa', textDecoration: 'underline'}}>Privacy Policy</Link>.
        </div>
        
      </div>
    </div>
  )
}
