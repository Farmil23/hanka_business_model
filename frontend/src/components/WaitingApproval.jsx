import { Clock, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../context/ThemeContext'
import ThemeToggle from './ThemeToggle'

export default function WaitingApproval() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { c } = useTheme()

  return (
    <div className="login-container">
      <ThemeToggle compact style={{ position: 'fixed', top: '1.25rem', right: '1.5rem', zIndex: 50 }} />
      <div className="login-background-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
      </div>
      <div className="login-card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
        <div className="login-icon" style={{ margin: '0 auto 1.5rem auto', background: 'rgba(234, 179, 8, 0.12)', color: '#eab308' }}>
          <Clock size={40} className="spin-slow" />
        </div>
        <h1 style={{ fontSize: '1.75rem', marginBottom: '1rem', color: c.textMain }}>{t('waiting.title')}</h1>
        <p style={{ color: c.textMuted, lineHeight: '1.6', marginBottom: '2rem' }}>
          {t('waiting.desc_1')} <strong>{t('waiting.desc_pending')}</strong>.
          <br /><br />
          {t('waiting.desc_2')}
        </p>
        
        <button 
          onClick={() => navigate('/login')} 
          className="login-button"
          style={{ width: 'auto', padding: '0.75rem 2rem', margin: '0 auto', display: 'flex', gap: '0.5rem', alignItems: 'center' }}
        >
          <ArrowLeft size={18} />
          {t('waiting.btn_back')}
        </button>
      </div>

      <style>{`
        .spin-slow {
          animation: spin 4s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
