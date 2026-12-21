import { Link, useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Scale, ShieldCheck, Database, BarChart3, ChevronRight, Globe, Lock, Workflow, Network, Layers, CheckCircle2, Play, Plus, X, MessageSquare, Heart, Menu } from 'lucide-react'
import { PRICING_PLANS, formatIDR } from '../data/pricingPlans'
import DummyCheckoutModal from './DummyCheckoutModal'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import ThemeToggle from './ThemeToggle'
import HankaLogo from './HankaLogo'

export default function LandingPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [isDemoLoading, setIsDemoLoading] = useState(false)
  const [showPopup, setShowPopup] = useState(false)
  const [openFaq, setOpenFaq] = useState(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [billingCycle, setBillingCycle] = useState('monthly')
  const [checkoutPlan, setCheckoutPlan] = useState(null)
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [activeNavSection, setActiveNavSection] = useState('')
  const [navIndicator, setNavIndicator] = useState({ left: 0, width: 0, visible: false })
  const [clickWave, setClickWave] = useState(null)
  const [btnRipples, setBtnRipples] = useState({})
  const [pricingOrigin, setPricingOrigin] = useState({ xPct: 50, pulseKey: 0 })
  const [isPricingArriving, setIsPricingArriving] = useState(false)
  const [cardRipples, setCardRipples] = useState({})
  const [hoveredPlanId, setHoveredPlanId] = useState(null)
  const [selectedPlanId, setSelectedPlanId] = useState(null)
  const navContainerRef = useRef(null)
  const navBtnRefs = useRef({})
  const checkoutTimerRef = useRef(null)
  const arrivingTimerRef = useRef(null)
  const { t, i18n } = useTranslation()
  const { isLight, c } = useTheme()
  const isId = i18n.language.startsWith('id')

  const openCheckout = (plan) => {
    setCheckoutPlan(plan)
    setIsCheckoutOpen(true)
  }

  useEffect(() => {
    // Show popup after 10 seconds
    const timer = setTimeout(() => setShowPopup(true), 10000)
    return () => {
      clearTimeout(timer)
      if (checkoutTimerRef.current) clearTimeout(checkoutTimerRef.current)
      if (arrivingTimerRef.current) clearTimeout(arrivingTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!clickWave) return
    const timer = setTimeout(() => setClickWave(null), 950)
    return () => clearTimeout(timer)
  }, [clickWave])

  const getPointerCoords = (e) => {
    if (!e?.currentTarget) return null
    const rect = e.currentTarget.getBoundingClientRect()
    const hasPointer = typeof e.clientX === 'number' && typeof e.clientY === 'number' && (e.clientX !== 0 || e.clientY !== 0)
    const clientX = hasPointer ? e.clientX : rect.left + rect.width / 2
    const clientY = hasPointer ? e.clientY : rect.top + rect.height / 2
    return {
      rect,
      clientX,
      clientY,
      localX: clientX - rect.left,
      localY: clientY - rect.top
    }
  }

  const triggerButtonRipple = (key, e, showGlobalRing = false) => {
    const coords = getPointerCoords(e)
    if (!coords) return null
    const size = Math.max(coords.rect.width, coords.rect.height) * 2.4
    const id = `${Date.now()}-${Math.random()}`

    setBtnRipples(prev => ({ ...prev, [key]: { id, x: coords.localX, y: coords.localY, size } }))
    setTimeout(() => {
      setBtnRipples(prev => (prev[key]?.id === id ? { ...prev, [key]: null } : prev))
    }, 650)

    if (showGlobalRing) {
      setClickWave({ id: Date.now() + Math.random(), x: coords.clientX, y: coords.clientY })
    }

    return coords
  }

  const triggerCardRipple = (planId, e) => {
    const coords = getPointerCoords(e)
    if (!coords) return
    const size = Math.max(coords.rect.width, coords.rect.height) * 2.1
    const id = `${Date.now()}-${Math.random()}`
    setSelectedPlanId(planId)
    setCardRipples(prev => ({ ...prev, [planId]: { id, x: coords.localX, y: coords.localY, size } }))
    setClickWave({ id: Date.now() + Math.random(), x: coords.clientX, y: coords.clientY })
    setTimeout(() => {
      setCardRipples(prev => (prev[planId]?.id === id ? { ...prev, [planId]: null } : prev))
      setSelectedPlanId(prev => (prev === planId ? null : prev))
    }, 750)
  }

  const updateNavIndicator = (id) => {
    const btn = navBtnRefs.current[id]
    const container = navContainerRef.current
    if (btn && container) {
      const btnRect = btn.getBoundingClientRect()
      const contRect = container.getBoundingClientRect()
      setNavIndicator({
        left: btnRect.left - contRect.left,
        width: btnRect.width,
        visible: true
      })
    }
  }

  const scrollToSection = (id, e, rippleKey = `nav-${id}`) => {
    setActiveNavSection(id)
    updateNavIndicator(id)
    const coords = triggerButtonRipple(rippleKey, e, true)
    const triggerPricingArrival = (xPct) => {
      setPricingOrigin({ xPct, pulseKey: Date.now() })
      setIsPricingArriving(false)
      if (arrivingTimerRef.current) clearTimeout(arrivingTimerRef.current)
      requestAnimationFrame(() => {
        setIsPricingArriving(true)
        arrivingTimerRef.current = setTimeout(() => setIsPricingArriving(false), 1500)
      })
    }

    if (coords) {
      const vw = Math.max(window.innerWidth || 1, 1)
      const xPct = Math.max(8, Math.min(92, Math.round((coords.clientX / vw) * 100)))
      if (id === 'pricing') {
        triggerPricingArrival(xPct)
      }
    } else if (id === 'pricing') {
      triggerPricingArrival(50)
    }

    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleDemoLogin = async () => {
    setIsDemoLoading(true)
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)}/auth/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })

      if (response.ok) {
        const data = await response.json()
        localStorage.setItem('rag_jwt', data.access_token)
        localStorage.setItem('rag_role', data.role)
        localStorage.setItem('rag_tenant', data.tenant_id)
        localStorage.removeItem('rag_has_seen_onboarding')
        navigate('/chat')
      } else {
        showToast(t('landing.alert_demo_not_ready') || 'Sistem demo sedang tidak tersedia.', 'error')
      }
    } catch (error) {
      console.error(error)
      showToast(t('landing.alert_error_server') || 'Terjadi kesalahan koneksi.', 'error')
    } finally {
      setIsDemoLoading(false)
    }
  }

  const toggleFaq = (idx) => {
      if (openFaq === idx) setOpenFaq(null)
      else setOpenFaq(idx)
  }

  const faqs = [
      { q: t('landing.faq_q1'), a: t('landing.faq_a1') },
      { q: t('landing.faq_q2'), a: t('landing.faq_a2') },
      { q: t('landing.faq_q3'), a: t('landing.faq_a3') },
      { q: t('landing.faq_q4'), a: t('landing.faq_a4') }
  ]

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', backgroundColor: c.bgPage, color: c.textMain, fontFamily: "'Inter', sans-serif", overflowX: 'clip', transition: 'background-color 0.25s, color 0.25s' }}>
      
      {clickWave && (
        <div
          key={clickWave.id}
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 99999,
            overflow: 'hidden'
          }}
        >
          <span
            style={{
              position: 'fixed',
              left: `${clickWave.x}px`,
              top: `${clickWave.y}px`,
              width: '180vmax',
              height: '180vmax',
              borderRadius: '50%',
              background: isLight
                ? 'radial-gradient(circle, rgba(37, 99, 235, 0.26) 0%, rgba(14, 165, 233, 0.14) 24%, transparent 56%)'
                : 'radial-gradient(circle, rgba(56, 189, 248, 0.3) 0%, rgba(37, 99, 235, 0.15) 24%, transparent 56%)',
              animation: 'cursorWaveExpand 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
          />
          <span
            style={{
              position: 'fixed',
              left: `${clickWave.x}px`,
              top: `${clickWave.y}px`,
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              border: '2.5px solid #38bdf8',
              boxShadow: '0 0 28px rgba(56, 189, 248, 0.85), inset 0 0 12px rgba(59, 130, 246, 0.45)',
              animation: 'cursorRingExpand 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
          />
        </div>
      )}

      {/* Navbar */}
      <nav className="navbar" style={{ position: 'sticky', top: 0, left: 0, right: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 4rem', zIndex: 100, background: c.navBg, backdropFilter: 'blur(16px)', borderBottom: `1px solid ${c.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', zIndex: 101 }} onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
          <HankaLogo size={30} color={c.textMain} />
          <span style={{ fontSize: '1.4rem', fontWeight: 700, letterSpacing: '0.5px', color: c.textMain }}>Hanka</span>
        </div>
        
        {/* Desktop Links */}
        <div ref={navContainerRef} className="nav-links hide-mobile" style={{ position: 'relative', display: 'flex', gap: '1rem', alignItems: 'center', padding: '0.25rem', borderRadius: '99px' }}>
          {navIndicator.visible && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 0,
                top: '4px',
                bottom: '4px',
                width: `${navIndicator.width}px`,
                transform: `translateX(${navIndicator.left}px)`,
                background: c.accentSoftBg,
                border: '1px solid rgba(59, 130, 246, 0.35)',
                borderRadius: '99px',
                pointerEvents: 'none',
                transition: 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), width 0.38s cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            />
          )}
          {[
            { id: 'features', label: t('landing.nav_features') },
            { id: 'pricing', label: t('landing.nav_pricing') },
            { id: 'faq', label: t('landing.faq_title') }
          ].map(item => {
            const ripple = btnRipples[`nav-${item.id}`]
            const isActive = activeNavSection === item.id
            return (
              <button
                key={item.id}
                ref={el => { navBtnRefs.current[item.id] = el }}
                type="button"
                onPointerDown={(e) => triggerButtonRipple(`nav-${item.id}`, e, true)}
                onClick={(e) => scrollToSection(item.id, e)}
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  background: 'transparent',
                  border: 'none',
                  borderRadius: '99px',
                  padding: '0.45rem 0.95rem',
                  color: isActive ? c.accentText : c.textMuted,
                  fontSize: '0.95rem',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'color 0.25s',
                  zIndex: 1
                }}
                onMouseOver={e => { e.currentTarget.style.color = isActive ? c.accentText : c.textMain }}
                onMouseOut={e => { e.currentTarget.style.color = isActive ? c.accentText : c.textMuted }}
              >
                {ripple && (
                  <span
                    key={ripple.id}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: `${ripple.x}px`,
                      top: `${ripple.y}px`,
                      width: `${ripple.size}px`,
                      height: `${ripple.size}px`,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, rgba(56, 189, 248, 0.7) 0%, rgba(37, 99, 235, 0.25) 55%, transparent 72%)',
                      pointerEvents: 'none',
                      animation: 'cursorBtnRipple 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                    }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{item.label}</span>
              </button>
            )
          })}
        </div>

        {/* Right Action & Mobile Menu Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', zIndex: 101 }}>
          <ThemeToggle compact />
          <button 
              onClick={() => i18n.changeLanguage(i18n.language.startsWith('id') ? 'en' : 'id')}
              style={{ background: 'transparent', border: `1px solid ${c.borderStrong}`, color: c.textMain, borderRadius: '6px', padding: '0.4rem 0.75rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, transition: 'all 0.2s' }}
              onMouseOver={e=>e.currentTarget.style.background=c.bgSubtle} 
              onMouseOut={e=>e.currentTarget.style.background='transparent'}
          >
              {i18n.language.startsWith('id') ? 'EN' : 'ID'}
          </button>
          <Link to="/login" className="get-started-btn" style={{ textDecoration: 'none', background: c.btnInvertBg, color: c.btnInvertText, fontWeight: 600, padding: '0.55rem 1.5rem', borderRadius: '4px', transition: 'all 0.2s' }}>
            {t('landing.nav_get_started')}
          </Link>
          <button className="mobile-menu-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} style={{ background: 'none', border: 'none', color: c.textMain, cursor: 'pointer', display: 'none', alignItems: 'center', justifyContent: 'center' }}>
            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Mobile Menu Dropdown */}
        {isMobileMenuOpen && (
          <div className="mobile-menu" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: c.navBg, backdropFilter: 'blur(16px)', borderBottom: `1px solid ${c.border}`, padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', borderTop: `1px solid ${c.border}` }}>
            <button onClick={(e) => { scrollToSection('features', e, 'mob-features'); setIsMobileMenuOpen(false); }} style={{ background: 'none', border: 'none', color: c.textMain, fontSize: '1.2rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left' }}>{t('landing.mobile_solutions')}</button>
            <button onClick={(e) => { scrollToSection('pricing', e, 'mob-pricing'); setIsMobileMenuOpen(false); }} style={{ background: 'none', border: 'none', color: c.textMain, fontSize: '1.2rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left' }}>{t('landing.mobile_pricing')}</button>
            <button onClick={(e) => { scrollToSection('faq', e, 'mob-faq'); setIsMobileMenuOpen(false); }} style={{ background: 'none', border: 'none', color: c.textMain, fontSize: '1.2rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left' }}>{t('landing.mobile_faq')}</button>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <main className="hero-section" style={{ 
          position: 'relative', 
          padding: '6rem 4rem 8rem', 
          display: 'flex', 
          alignItems: 'center', 
          minHeight: '85vh',
          backgroundImage: 'url(/hero_bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
      }}>
        {/* overlay for readability */}
        <div style={{ position: 'absolute', inset: 0, background: c.heroOverlay, zIndex: 0 }}></div>
        
        <div className="hero-container" style={{ position: 'relative', zIndex: 10, display: 'flex', width: '100%', maxWidth: '1400px', margin: '0 auto', gap: '4rem' }}>
            <div className="hero-text" style={{ flex: '1', maxWidth: '650px', animation: 'fadeInUp 0.6s ease-out' }}>
                <h1 className="hero-title" style={{ fontSize: '4.5rem', fontWeight: 300, lineHeight: 1.1, margin: '0 0 1.5rem 0', letterSpacing: '-1.5px', color: c.textMain }}>
                  {t('landing.hero_title_1')}<br/>
                  <span style={{ fontWeight: 600 }}>{t('landing.hero_title_2')}</span>
              </h1>
              <p className="hero-subtitle" style={{ fontSize: '1.15rem', color: c.textBody, lineHeight: 1.6, margin: '0 0 2.5rem 0', maxWidth: '520px' }}>
                  {t('landing.hero_subtitle')}
              </p>
              
              <div className="hero-buttons" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                      onClick={handleDemoLogin} 
                      disabled={isDemoLoading}
                      style={{ 
                          background: '#2563eb', color: '#fff', border: 'none', padding: '0.85rem 1.75rem', 
                          borderRadius: '4px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', 
                          cursor: isDemoLoading ? 'wait' : 'pointer', transition: 'all 0.2s', fontWeight: 600
                      }} 
                      onMouseOver={e=>{if(!isDemoLoading){e.currentTarget.style.background='#1d4ed8'}}} 
                      onMouseOut={e=>{if(!isDemoLoading){e.currentTarget.style.background='#2563eb'}}}
                  >
                      {isDemoLoading ? t('landing.btn_loading') : t('landing.hero_btn_demo')} 
                      <ChevronRight size={16} />
                  </button>
                  <button
                      type="button"
                      onPointerDown={(e) => triggerButtonRipple('hero-pricing', e, true)}
                      onClick={(e) => scrollToSection('pricing', e, 'hero-pricing')}
                      style={{ position: 'relative', overflow: 'hidden', background: c.btnInvertBg, color: c.btnInvertText, border: 'none', fontWeight: 600, padding: '0.85rem 1.75rem', borderRadius: '4px', fontSize: '1rem', display: 'flex', alignItems: 'center', cursor: 'pointer', transition: 'all 0.2s' }}
                  >
                      {btnRipples['hero-pricing'] && (
                        <span
                          key={btnRipples['hero-pricing'].id}
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: `${btnRipples['hero-pricing'].x}px`,
                            top: `${btnRipples['hero-pricing'].y}px`,
                            width: `${btnRipples['hero-pricing'].size}px`,
                            height: `${btnRipples['hero-pricing'].size}px`,
                            borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.35) 0%, transparent 70%)',
                            pointerEvents: 'none',
                            animation: 'cursorBtnRipple 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                          }}
                        />
                      )}
                      <span style={{ position: 'relative', zIndex: 1 }}>{t('landing.hero_btn_pricing')}</span>
                  </button>
                  <Link to="/login" style={{ textDecoration: 'none', background: isLight ? 'rgba(255,255,255,0.85)' : 'transparent', border: `1px solid ${c.borderStrong}`, color: c.textMain, fontWeight: 500, padding: '0.85rem 1.5rem', borderRadius: '4px', fontSize: '1rem', display: 'flex', alignItems: 'center', transition: 'all 0.2s' }}>
                      Log In
                  </Link>
              </div>
            </div>

            {/* Right side floating UI */}
            <div className="hero-mockup" style={{ flex: '1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 1s ease-out' }}>
                <div style={{ 
                    background: c.heroCardBg, backdropFilter: 'blur(12px)', border: `1px solid ${c.border}`, 
                    borderRadius: '12px', padding: '2rem', width: '100%', maxWidth: '600px',
                    boxShadow: c.cardShadow, transform: 'perspective(1000px) rotateY(-5deg)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', borderBottom: `1px solid ${c.border}`, paddingBottom: '1rem' }}>
                        <div>
                            <div style={{ fontSize: '0.75rem', color: c.textMuted, textTransform: 'uppercase' }}>{t('landing.stats_avg_latency')}</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#0284c7' }}>1350 <span style={{ fontSize: '0.8rem', color: c.textFaint }}>ms</span></div>
                        </div>
                        <div>
                            <div style={{ fontSize: '0.75rem', color: c.textMuted, textTransform: 'uppercase' }}>{t('landing.stats_acc_score')}</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#10b981' }}>99.8 <span style={{ fontSize: '0.8rem', color: c.textFaint }}>%</span></div>
                        </div>
                        <div>
                            <div style={{ fontSize: '0.75rem', color: c.textMuted, textTransform: 'uppercase' }}>{t('landing.stats_cache_hit')}</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#9333ea' }}>93 <span style={{ fontSize: '0.8rem', color: c.textFaint }}>%</span></div>
                        </div>
                    </div>
                    
                    <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: c.textMain }}>{t('landing.stats_quality')}</div>
                            <div style={{ background: c.bgSubtle, padding: '0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: c.textMuted, display: 'flex', justifyContent: 'space-between' }}>
                                <span>{t('landing.stats_bias')}</span> <span style={{ color: '#10b981', fontWeight: 600 }}>{t('landing.stats_passed')}</span>
                            </div>
                            <div style={{ background: c.bgSubtle, padding: '0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: c.textMuted, display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                                <span>{t('landing.stats_hallucination')}</span> <span style={{ color: '#10b981', fontWeight: 600 }}>{t('landing.stats_passed')}</span>
                            </div>
                        </div>
                        <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: c.textMain }}>{t('landing.stats_understanding')}</div>
                            <div style={{ background: c.bgSubtle, padding: '0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: c.textMuted, display: 'flex', justifyContent: 'space-between' }}>
                                <span>{t('landing.stats_completeness')}</span> <span style={{ color: '#0284c7', fontWeight: 600 }}>{t('landing.stats_high')}</span>
                            </div>
                            <div style={{ background: c.bgSubtle, padding: '0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: c.textMuted, display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                                <span>{t('landing.stats_context')}</span> <span style={{ color: '#0284c7', fontWeight: 600 }}>{t('landing.stats_high')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </main>

      {/* How to Start Section */}
      <section id="how-to-start" className="section-padding" style={{ padding: '6rem 4rem', background: c.bgSection, position: 'relative', borderBottom: `1px solid ${c.border}` }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
                <div style={{ color: '#0284c7', fontSize: '0.85rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '1rem' }}>{t('landing.how_badge')}</div>
                <h2 className="section-title" style={{ fontSize: '2.8rem', fontWeight: 400, color: c.textMain, margin: 0 }}>
                    {t('landing.how_title')}
                </h2>
                <p style={{ color: c.textMuted, fontSize: '1.1rem', marginTop: '1rem', maxWidth: '620px', margin: '1rem auto 0' }}>
                    {t('landing.how_subtitle')}
                </p>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
                {/* Step 1 */}
                <div style={{ background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '12px', padding: '2.5rem 2rem', position: 'relative', boxShadow: c.cardShadow }}>
                    <div style={{ position: 'absolute', top: '-20px', left: '2rem', background: '#2563eb', color: '#fff', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', boxShadow: '0 10px 25px -5px rgba(37,99,235,0.5)' }}>1</div>
                    <h3 style={{ fontSize: '1.3rem', color: c.textMain, marginBottom: '1rem', marginTop: '1rem' }}>{t('landing.how_s1_t')}</h3>
                    <p style={{ color: c.textMuted, fontSize: '0.95rem', lineHeight: 1.6 }}>{t('landing.how_s1_d')}</p>
                </div>

                {/* Step 2 */}
                <div style={{ background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '12px', padding: '2.5rem 2rem', position: 'relative', boxShadow: c.cardShadow }}>
                    <div style={{ position: 'absolute', top: '-20px', left: '2rem', background: '#10b981', color: '#fff', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', boxShadow: '0 10px 25px -5px rgba(16,185,129,0.5)' }}>2</div>
                    <h3 style={{ fontSize: '1.3rem', color: c.textMain, marginBottom: '1rem', marginTop: '1rem' }}>{t('landing.how_s2_t')}</h3>
                    <p style={{ color: c.textMuted, fontSize: '0.95rem', lineHeight: 1.6 }}>{t('landing.how_s2_d')}</p>
                </div>

                {/* Step 3 */}
                <div style={{ background: c.bgCard, border: `1px solid ${c.border}`, borderRadius: '12px', padding: '2.5rem 2rem', position: 'relative', boxShadow: c.cardShadow }}>
                    <div style={{ position: 'absolute', top: '-20px', left: '2rem', background: '#8b5cf6', color: '#fff', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', boxShadow: '0 10px 25px -5px rgba(139,92,246,0.5)' }}>3</div>
                    <h3 style={{ fontSize: '1.3rem', color: c.textMain, marginBottom: '1rem', marginTop: '1rem' }}>{t('landing.how_s3_t')}</h3>
                    <p style={{ color: c.textMuted, fontSize: '0.95rem', lineHeight: 1.6 }}>{t('landing.how_s3_d')}</p>
                </div>
            </div>
            
            <div style={{ textAlign: 'center', marginTop: '4rem' }}>
                <Link to="/login" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: `1px solid ${c.borderStrong}`, color: c.textMain, padding: '0.85rem 2rem', borderRadius: '99px', fontSize: '1rem', fontWeight: 500, transition: 'all 0.2s' }}>
                    Log In Sekarang <ChevronRight size={16} />
                </Link>
            </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="section-padding" style={{ padding: '6rem 4rem', background: c.bgSectionAlt, position: 'relative', zIndex: 10, scrollMarginTop: '72px' }}>
        <h2 className="section-title" style={{ textAlign: 'center', fontSize: '2.8rem', fontWeight: 400, marginBottom: '4rem', color: c.textMain }}>
            {t('landing.features_main_title')}
        </h2>
        
        <div className="features-grid" style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1px', background: c.border, border: `1px solid ${c.border}`, borderRadius: '12px', overflow: 'hidden' }}>
            {[
              { icon: Database, title: t('landing.f1_t'), desc: t('landing.f1_d') },
              { icon: Layers, title: t('landing.f2_t'), desc: t('landing.f2_d') },
              { icon: ShieldCheck, title: t('landing.f3_t'), desc: t('landing.f3_d') },
              { icon: Lock, title: t('landing.f4_t'), desc: t('landing.f4_d') },
              { icon: Workflow, title: t('landing.f5_t'), desc: t('landing.f5_d') },
              { icon: BarChart3, title: t('landing.f6_t'), desc: t('landing.f6_d') }
            ].map((feat, idx) => {
              const Icon = feat.icon
              return (
                <div key={idx} style={{ background: isLight ? '#ffffff' : '#0a0d1c', padding: '3rem 2rem', transition: 'background 0.3s' }} onMouseOver={e=>e.currentTarget.style.background=c.bgCardHover} onMouseOut={e=>e.currentTarget.style.background=isLight ? '#ffffff' : '#0a0d1c'}>
                    <Icon size={24} color={c.textMuted} style={{ marginBottom: '1.5rem' }} />
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem', fontWeight: 500, color: c.textMain }}>{feat.title}</h3>
                    <p style={{ color: c.textMuted, fontSize: '0.9rem', lineHeight: 1.6 }}>{feat.desc}</p>
                </div>
              )
            })}
        </div>
        
        <div style={{ textAlign: 'center', marginTop: '4rem' }}>
            <Link to="/login" style={{ textDecoration: 'none', background: c.btnInvertBg, color: c.btnInvertText, border: 'none', padding: '1rem 2rem', fontSize: '1rem', fontWeight: 600, borderRadius: '4px', cursor: 'pointer', display: 'inline-block' }}>
                Masuk ke Sistem AI
            </Link>
        </div>
      </section>

      {/* Pricing Tiers Section */}
      <section id="pricing" className="section-padding" style={{ padding: '6rem 4rem', background: c.bgSection, borderTop: `1px solid ${c.border}`, borderBottom: `1px solid ${c.border}`, position: 'relative', zIndex: 10, overflow: 'hidden', scrollMarginTop: '72px' }}>
        {pricingOrigin.pulseKey > 0 && (
          <div
            key={pricingOrigin.pulseKey}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: `radial-gradient(circle at ${pricingOrigin.xPct}% 8%, rgba(37, 99, 235, 0.28) 0%, rgba(56, 189, 248, 0.12) 38%, transparent 72%)`,
              animation: 'pricingSpotlightSweep 1.3s cubic-bezier(0.16, 1, 0.3, 1) 240ms both'
            }}
          />
        )}
        <div style={{ maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ color: '#0284c7', fontSize: '0.85rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              {t('landing.pricing_badge')}
            </div>
            <h2 className="section-title" style={{ fontSize: '2.8rem', fontWeight: 400, color: c.textMain, margin: '0 0 1rem 0' }}>
              {t('landing.pricing_title')}
            </h2>
            <p style={{ color: c.textMuted, fontSize: '1.05rem', maxWidth: '640px', margin: '0 auto 2rem' }}>
              {t('landing.pricing_subtitle')}
            </p>

            {/* Billing Cycle Toggle */}
            <div style={{ display: 'inline-flex', alignItems: 'center', background: c.bgSubtle, border: `1px solid ${c.border}`, borderRadius: '99px', padding: '0.3rem' }}>
              <button
                type="button"
                onPointerDown={(e) => triggerButtonRipple('cycle-monthly', e, true)}
                onClick={() => setBillingCycle('monthly')}
                style={{
                  position: 'relative', overflow: 'hidden',
                  padding: '0.5rem 1.25rem', borderRadius: '99px', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600,
                  background: billingCycle === 'monthly' ? '#2563eb' : 'transparent',
                  color: billingCycle === 'monthly' ? '#fff' : c.textMuted, transition: 'all 0.25s'
                }}
              >
                {btnRipples['cycle-monthly'] && (
                  <span
                    key={btnRipples['cycle-monthly'].id}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: `${btnRipples['cycle-monthly'].x}px`,
                      top: `${btnRipples['cycle-monthly'].y}px`,
                      width: `${btnRipples['cycle-monthly'].size}px`,
                      height: `${btnRipples['cycle-monthly'].size}px`,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, rgba(255,255,255,0.65) 0%, transparent 70%)',
                      pointerEvents: 'none',
                      animation: 'cursorBtnRipple 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                    }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{t('landing.pricing_monthly')}</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => triggerButtonRipple('cycle-yearly', e, true)}
                onClick={() => setBillingCycle('yearly')}
                style={{
                  position: 'relative', overflow: 'hidden',
                  padding: '0.5rem 1.25rem', borderRadius: '99px', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600,
                  background: billingCycle === 'yearly' ? '#2563eb' : 'transparent',
                  color: billingCycle === 'yearly' ? '#fff' : c.textMuted, display: 'flex', alignItems: 'center', gap: '0.45rem', transition: 'all 0.25s'
                }}
              >
                {btnRipples['cycle-yearly'] && (
                  <span
                    key={btnRipples['cycle-yearly'].id}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: `${btnRipples['cycle-yearly'].x}px`,
                      top: `${btnRipples['cycle-yearly'].y}px`,
                      width: `${btnRipples['cycle-yearly'].size}px`,
                      height: `${btnRipples['cycle-yearly'].size}px`,
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, rgba(255,255,255,0.65) 0%, transparent 70%)',
                      pointerEvents: 'none',
                      animation: 'cursorBtnRipple 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                    }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{t('landing.pricing_yearly')}</span>
                <span style={{ position: 'relative', zIndex: 1, fontSize: '0.72rem', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', padding: '0.15rem 0.5rem', borderRadius: '99px' }}>
                  {t('landing.pricing_save_badge')}
                </span>
              </button>
            </div>
          </div>

          <div className="pricing-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.75rem', alignItems: 'stretch' }}>
            {PRICING_PLANS.map((plan, idx) => {
              const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice
              const features = isId ? plan.features.id : plan.features.en
              const desc = isId ? plan.description.id : plan.description.en
              const badge = isId ? plan.badge.id : plan.badge.en
              const cardRipple = btnRipples[`plan-${plan.id}`]
              const fullCardRipple = cardRipples[plan.id]
              const isCardActive = hoveredPlanId === plan.id || selectedPlanId === plan.id
              const cardCenterPct = idx === 0 ? 18 : (idx === 1 ? 50 : 82)
              const distDelayMs = 260 + Math.round(Math.abs(cardCenterPct - pricingOrigin.xPct) * 2.5)

              return (
                <div
                  key={plan.id}
                  className="pricing-card-interactive"
                  onPointerEnter={() => {
                    setHoveredPlanId(plan.id)
                    setSelectedPlanId(prev => (prev && prev !== plan.id ? null : prev))
                  }}
                  onPointerMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect()
                    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
                    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
                    e.currentTarget.style.setProperty('--spot-opacity', '1')
                    if (hoveredPlanId !== plan.id) setHoveredPlanId(plan.id)
                  }}
                  onPointerLeave={(e) => {
                    e.currentTarget.style.setProperty('--spot-opacity', '0')
                    setHoveredPlanId(prev => (prev === plan.id ? null : prev))
                    setSelectedPlanId(prev => (prev === plan.id ? null : prev))
                  }}
                  onPointerDown={(e) => triggerCardRipple(plan.id, e)}
                  style={{
                    '--mx': '50%',
                    '--my': '50%',
                    '--spot-opacity': '0',
                    background: isCardActive
                      ? (isLight ? 'linear-gradient(160deg, rgba(37, 99, 235, 0.08) 0%, #ffffff 100%)' : 'linear-gradient(160deg, rgba(37, 99, 235, 0.14) 0%, rgba(15, 23, 42, 0.88) 100%)')
                      : c.bgCard,
                    border: isCardActive ? '1px solid #3b82f6' : `1px solid ${c.border}`,
                    borderRadius: '16px',
                    padding: '2.25rem 2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    transition: 'transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease',
                    boxShadow: isCardActive
                      ? '0 22px 48px -12px rgba(37, 99, 235, 0.32)'
                      : c.cardShadow,
                    transformOrigin: `${pricingOrigin.xPct}% top`,
                    animation: isPricingArriving ? `pricingCardArrive 0.85s cubic-bezier(0.16, 1, 0.3, 1) ${distDelayMs}ms both` : 'none'
                  }}
                >
                  {/* Cursor hover spotlight overlay */}
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      pointerEvents: 'none',
                      opacity: 'var(--spot-opacity, 0)',
                      transition: 'opacity 0.25s ease',
                      background: `radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), ${isLight ? 'rgba(37, 99, 235, 0.11)' : 'rgba(56, 189, 248, 0.14)'}, transparent 70%)`
                    }}
                  />
                  {/* Card click ripple originating from cursor */}
                  {fullCardRipple && (
                    <span
                      key={fullCardRipple.id}
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: `${fullCardRipple.x}px`,
                        top: `${fullCardRipple.y}px`,
                        width: `${fullCardRipple.size}px`,
                        height: `${fullCardRipple.size}px`,
                        borderRadius: '50%',
                        background: isLight
                          ? 'radial-gradient(circle, rgba(37, 99, 235, 0.28) 0%, rgba(56, 189, 248, 0.12) 45%, transparent 72%)'
                          : 'radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, rgba(37, 99, 235, 0.14) 45%, transparent 72%)',
                        pointerEvents: 'none',
                        zIndex: 0,
                        animation: 'cursorBtnRipple 0.72s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', position: 'relative', zIndex: 1 }}>
                    <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 600, color: c.textMain }}>{plan.name}</h3>
                    <span style={{
                      fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.7rem', borderRadius: '99px',
                      background: plan.highlighted ? '#2563eb' : c.bgSubtle,
                      color: plan.highlighted ? '#fff' : plan.accent
                    }}>
                      {badge}
                    </span>
                  </div>

                  <p style={{ color: c.textMuted, fontSize: '0.9rem', lineHeight: 1.5, margin: '0 0 1.5rem 0', minHeight: '42px', position: 'relative', zIndex: 1 }}>
                    {desc}
                  </p>

                  <div style={{ marginBottom: '1.75rem', paddingBottom: '1.5rem', borderBottom: `1px solid ${c.border}`, position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
                      <span style={{ fontSize: '2.25rem', fontWeight: 700, color: c.textMain, letterSpacing: '-0.5px' }}>
                        {formatIDR(price)}
                      </span>
                      <span style={{ fontSize: '0.9rem', color: c.textMuted }}>
                        {t('landing.pricing_per_month')}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: c.textFaint, marginTop: '0.35rem', minHeight: '18px' }}>
                      {price > 0 && billingCycle === 'yearly' ? `${t('landing.pricing_billed_yearly')} (${formatIDR(price * 12)})` : (price === 0 ? (isId ? 'Tanpa kartu kredit' : 'No credit card required') : (isId ? 'Tagihan bulanan fleksibel' : 'Flexible monthly billing'))}
                    </div>
                  </div>

                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1, position: 'relative', zIndex: 1 }}>
                    {features.map((feat, idx) => (
                      <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', color: c.textBody, fontSize: '0.9rem', lineHeight: 1.45 }}>
                        <CheckCircle2 size={17} color={plan.accent} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      triggerButtonRipple(`plan-${plan.id}`, e, true)
                      triggerCardRipple(plan.id, e)
                    }}
                    onClick={() => {
                      if (checkoutTimerRef.current) clearTimeout(checkoutTimerRef.current)
                      checkoutTimerRef.current = setTimeout(() => openCheckout(plan), 190)
                    }}
                    style={{
                      position: 'relative', overflow: 'hidden', zIndex: 1,
                      width: '100%', padding: '0.9rem 1.25rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.95rem', cursor: 'pointer',
                      border: plan.highlighted ? 'none' : `1px solid ${c.borderStrong}`,
                      background: plan.highlighted ? '#2563eb' : c.bgSubtle,
                      color: plan.highlighted ? '#fff' : c.textMain, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={e => { e.currentTarget.style.background = plan.highlighted ? '#1d4ed8' : c.bgCardHover }}
                    onMouseOut={e => { e.currentTarget.style.background = plan.highlighted ? '#2563eb' : c.bgSubtle }}
                  >
                    {cardRipple && (
                      <span
                        key={cardRipple.id}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: `${cardRipple.x}px`,
                          top: `${cardRipple.y}px`,
                          width: `${cardRipple.size}px`,
                          height: `${cardRipple.size}px`,
                          borderRadius: '50%',
                          background: plan.highlighted ? 'radial-gradient(circle, rgba(255,255,255,0.45) 0%, transparent 70%)' : 'radial-gradient(circle, rgba(59,130,246,0.35) 0%, transparent 70%)',
                          pointerEvents: 'none',
                          animation: 'cursorBtnRipple 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                        }}
                      />
                    )}
                    <span style={{ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                      {price === 0 ? t('landing.pricing_btn_starter') : t('landing.pricing_btn_choose')}
                      <ChevronRight size={16} />
                    </span>
                  </button>
                </div>
              )
            })}
          </div>

          <p style={{ textAlign: 'center', color: c.textFaint, fontSize: '0.82rem', marginTop: '2rem' }}>
            {t('landing.pricing_note')}
          </p>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="section-padding" style={{ padding: '6rem 4rem', background: c.bgPage, position: 'relative', scrollMarginTop: '72px' }}>
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
                  <h2 className="section-title" style={{ fontSize: '2.5rem', fontWeight: 300, color: c.textMain, marginBottom: '1rem' }}>{t('landing.faq_title')}</h2>
              </div>
              <div style={{ flex: '2', display: 'flex', flexDirection: 'column' }}>
                  {faqs.map((faq, idx) => (
                      <div key={idx} style={{ borderBottom: `1px solid ${c.border}` }}>
                          <button 
                              onClick={() => toggleFaq(idx)}
                              style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', color: c.textMain, fontSize: '1.1rem', padding: '1.5rem 0', cursor: 'pointer', textAlign: 'left' }}
                          >
                              {faq.q}
                              <Plus size={18} style={{ transform: openFaq === idx ? 'rotate(45deg)' : 'none', transition: 'transform 0.3s' }} />
                          </button>
                          <div style={{ maxHeight: openFaq === idx ? '200px' : '0', overflow: 'hidden', transition: 'max-height 0.3s ease-in-out' }}>
                              <p style={{ paddingBottom: '1.5rem', color: c.textMuted, lineHeight: 1.6, margin: 0 }}>
                                  {faq.a}
                              </p>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      </section>

      {/* Footer CTA Section */}
      <section className="cta-section" style={{ padding: '8rem 4rem', background: isLight ? 'linear-gradient(to bottom, #f8fafc, #e2e8f0)' : 'linear-gradient(to bottom, #050714, #0a0d1c)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 10 }}>
              <h2 style={{ fontSize: '3.5rem', fontWeight: 300, color: c.textMain, marginBottom: '1.5rem', letterSpacing: '-1px' }}>{t('landing.cta_title')}</h2>
              <p style={{ fontSize: '1.2rem', color: c.textMuted, marginBottom: '3rem', maxWidth: '600px', margin: '0 auto 3rem auto', lineHeight: 1.6 }}>{t('landing.cta_subtitle')}</p>
              
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button onClick={handleDemoLogin} disabled={isDemoLoading} style={{ background: c.btnInvertBg, border: 'none', color: c.btnInvertText, padding: '1rem 2rem', borderRadius: '4px', fontWeight: 600, fontSize: '1.05rem', cursor: isDemoLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'transform 0.2s' }}>
                      {isDemoLoading ? <div style={{width:'18px',height:'18px',border:'2px solid rgba(128,128,128,0.3)',borderTop:`2px solid ${c.btnInvertText}`,borderRadius:'50%',animation:'spin 1s linear infinite'}}/> : <Globe size={18}/>}
                      Akses Mode Demo
                  </button>
                  <Link to="/login" style={{ textDecoration: 'none', background: 'transparent', border: `1px solid ${c.borderStrong}`, color: c.textMain, padding: '1rem 2rem', borderRadius: '4px', fontWeight: 500, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'all 0.2s' }}>
                      Log In Sekarang
                  </Link>
              </div>
          </div>
      </section>

      {/* Simple Footer Bar */}
      <footer className="footer-bar" style={{ 
          background: c.bgFooter, 
          borderTop: `1px solid ${c.border}`, 
          padding: '1.5rem 4rem', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          fontSize: '0.85rem',
          color: c.textMuted
      }}>
          <div className="footer-logo-text" style={{ display: 'flex', alignItems: 'center', gap: '3rem' }}>
              <div style={{ background: c.bgSubtle, padding: '0.5rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${c.border}` }}>
                  <MessageSquare size={20} color={c.textMain} />
              </div>
              <span>{t('landing.footer_copyright')}</span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {t('landing.footer_built_with')} <Heart size={14} color="#ef4444" fill="#ef4444" /> {t('landing.footer_for_enterprises')}
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
              <Link to="/privacy" style={{ color: c.textMuted, textDecoration: 'none', transition: 'color 0.2s' }}>{t('landing.footer_privacy')}</Link>
              <Link to="/terms" style={{ color: c.textMuted, textDecoration: 'none', transition: 'color 0.2s' }}>{t('landing.footer_terms')}</Link>
          </div>
      </footer>

      {/* Pop-Up Modal (Shows after 10 seconds) */}
      {showPopup && (
          <div style={{
              position: 'fixed', inset: 0, background: c.bgOverlay, backdropFilter: 'blur(4px)',
              zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fadeIn 0.4s ease-out'
          }}>
              <div className="modal-container" style={{
                  background: c.bgModal, color: c.textMain, width: '900px', maxWidth: '90%', height: '550px', maxHeight: '90vh',
                  borderRadius: '16px', overflow: 'hidden', display: 'flex', position: 'relative',
                  boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)', border: `1px solid ${c.border}`
              }}>
                  <button 
                      onClick={() => setShowPopup(false)}
                      style={{ position: 'absolute', top: '1rem', right: '1rem', background: c.bgSubtle, border: `1px solid ${c.border}`, color: c.textMain, padding: '0.5rem', borderRadius: '50%', cursor: 'pointer', zIndex: 20
                  }}>
                      <X size={20} />
                  </button>
                  
                  {/* Left Content */}
                  <div className="modal-content" style={{ flex: 1, padding: '4rem 3rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ border: `1px solid ${c.border}`, color: c.textMuted, padding: '0.35rem 0.85rem', borderRadius: '2rem', fontSize: '0.75rem', width: 'fit-content', marginBottom: '1.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
                          {t('landing.modal_badge')}
                      </div>
                      <h2 className="modal-title" style={{ fontSize: '2.5rem', fontWeight: 300, lineHeight: 1.1, marginBottom: '1rem', color: c.textMain }}>
                          {t('landing.modal_title_1')}<span style={{ fontWeight: 600 }}>{t('landing.modal_title_2')}</span><br/>
                          <span style={{ fontWeight: 600 }}>{t('landing.modal_title_3')}</span>{t('landing.modal_title_4')}<br/>
                          {t('landing.modal_title_5')}
                      </h2>
                      <p style={{ color: c.textMuted, fontSize: '1rem', lineHeight: 1.6, marginBottom: '2.5rem' }}>
                          {t('landing.modal_desc')}
                      </p>
                      
                      <button 
                        onClick={handleDemoLogin}
                        style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '1rem', borderRadius: '4px', fontWeight: 600, fontSize: '1rem', marginBottom: '1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                          <HankaLogo size={18} color="#ffffff" /> Coba Akun Demo
                      </button>
                      
                      <Link to="/login" style={{ textDecoration: 'none', background: 'transparent', border: `1px solid ${c.borderStrong}`, color: c.textMain, padding: '1rem', borderRadius: '4px', fontWeight: 500, fontSize: '1rem', textAlign: 'center' }}>
                          Masuk dengan Email
                      </Link>
                  </div>
                  
                  {/* Right Image */}
                  <div className="modal-image" style={{ 
                      flex: 1, 
                      backgroundImage: 'url(/modal_bg.png)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      position: 'relative'
                  }}>
                      {/* Subtle gradient overlay to blend */}
                      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to right, ${c.bgModal} 0%, transparent 25%)` }}></div>
                  </div>
              </div>
          </div>
      )}

      <DummyCheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        plan={checkoutPlan}
        billingCycle={billingCycle}
      />

      <style>{`
        * { box-sizing: border-box; }
        @keyframes fadeInUp { 
            from { opacity: 0; transform: translateY(20px); } 
            to { opacity: 1; transform: translateY(0); } 
        }
        @keyframes fadeIn { 
            from { opacity: 0; } 
            to { opacity: 1; } 
        }
        @keyframes cursorWaveExpand {
            0% { opacity: 0.95; transform: translate(-50%, -50%) scale(0); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
        }
        @keyframes cursorRingExpand {
            0% { opacity: 1; transform: translate(-50%, -50%) scale(0.35); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(6.5); }
        }
        @keyframes cursorBtnRipple {
            0% { opacity: 0.95; transform: translate(-50%, -50%) scale(0); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
        }
        @keyframes pricingSpotlightSweep {
            0% { opacity: 0; transform: scale(0.75); }
            25% { opacity: 1; }
            100% { opacity: 0; transform: scale(1.2); }
        }
        @keyframes pricingCardArrive {
            0% { opacity: 0.65; transform: translateY(16px) scale(0.97); box-shadow: 0 0 0 0 rgba(56, 189, 248, 0); }
            45% { opacity: 1; transform: translateY(-6px) scale(1.015); box-shadow: 0 24px 48px -12px rgba(56, 189, 248, 0.35); }
            100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .pricing-card-interactive:hover {
            transform: translateY(-4px);
        }

        /* Mobile Responsiveness */
        @media (max-width: 1024px) {
            .features-grid { grid-template-columns: repeat(2, 1fr) !important; }
            .pricing-grid { grid-template-columns: 1fr !important; max-width: 480px !important; }
            .hero-title { fontSize: 3.5rem !important; }
            .cta-title { fontSize: 3rem !important; }
        }

        @media (max-width: 768px) {
            .navbar { padding: 1rem 1.5rem !important; }
            .nav-links { display: none !important; }
            .hide-mobile { display: none !important; }
            .mobile-menu-toggle { display: flex !important; }
            .get-started-btn { padding: 0.4rem 0.8rem !important; font-size: 0.85rem !important; }
            
            .section-padding { padding: 4rem 1.5rem !important; }
            .hero-section { padding: 4rem 1.5rem 5rem !important; }
            .hero-container { flex-direction: column !important; gap: 3rem !important; }
            .hero-title { font-size: 2.8rem !important; }
            .hero-subtitle { font-size: 1rem !important; margin-bottom: 1.5rem !important; }
            .hero-buttons { flex-direction: column !important; }
            .hero-buttons button, .hero-buttons a { width: 100% !important; justify-content: center !important; }
            .hero-mockup { width: 100% !important; transform: none !important; }
            .hero-mockup > div { transform: none !important; }
            .stats-grid { grid-template-columns: 1fr !important; }

            .section-title { font-size: 2.2rem !important; margin-bottom: 2rem !important; }
            .text-left { text-align: left !important; }
            .features-grid { grid-template-columns: 1fr !important; }
            
            .faq-container { flex-direction: column !important; gap: 2rem !important; }

            .cta-container { flex-direction: column !important; gap: 2rem !important; }
            .cta-title { font-size: 2.2rem !important; }
            .cta-list { font-size: 1.2rem !important; }
            .cta-glass-box { width: 100% !important; }

            .footer-bar { flex-direction: column !important; gap: 1.5rem !important; padding: 2rem 1.5rem !important; text-align: center !important; }
            .footer-logo-text { flex-direction: column !important; gap: 1rem !important; }

            .modal-container { flex-direction: column !important; overflow-y: auto !important; height: auto !important; max-height: 85vh !important; }
            .modal-image { display: none !important; }
            .modal-content { padding: 2rem 1.5rem !important; }
            .modal-title { font-size: 2rem !important; }
        }
      `}</style>
    </div>
  )
}

function Users({size, color, style}) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
    )
}
