import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { X, User, Shield, Building2, KeyRound, CheckCircle2 } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function ProfileModal({ isOpen, onClose }) {
  const { t } = useTranslation()
  const { isLight, c } = useTheme()

  const [profile, setProfile] = useState(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const apiBase = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin)

  useEffect(() => {
    if (!isOpen) return
    setErrorMsg('')
    setSuccessMsg('')
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')

    const fetchProfile = async () => {
      try {
        const res = await fetch(`${apiBase}/auth/me`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('rag_jwt')}` }
        })
        if (res.ok) {
          setProfile(await res.json())
        }
      } catch (err) {
        console.error(err)
      }
    }
    fetchProfile()
  }, [isOpen, apiBase])

  if (!isOpen) return null

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (newPassword.length < 4) {
      setErrorMsg(t('profile.err_short'))
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t('profile.err_mismatch'))
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch(`${apiBase}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('rag_jwt')}`
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setSuccessMsg(t('profile.success_pw'))
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setErrorMsg(data.detail || 'Error')
      }
    } catch {
      setErrorMsg(t('login.err_connection'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: c.bgOverlay, backdropFilter: 'blur(8px)',
      display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100, padding: '1.25rem'
    }}>
      <div style={{
        background: c.bgModal, border: `1px solid ${c.border}`, borderRadius: '1.25rem',
        width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto',
        boxShadow: c.cardShadow, color: c.textMain
      }}>
        <div style={{
          padding: '1.25rem 1.5rem', borderBottom: `1px solid ${c.border}`,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>{t('profile.title')}</h3>
            <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: c.textMuted }}>{t('profile.subtitle')}</p>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: c.textMuted, cursor: 'pointer', padding: '0.35rem' }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{
            background: c.bgSubtle, border: `1px solid ${c.border}`, borderRadius: '0.85rem',
            padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <User size={16} color={c.accentText} />
              <div style={{ fontSize: '0.85rem', color: c.textMuted, minWidth: '85px' }}>{t('profile.username')}</div>
              <strong style={{ fontSize: '0.9rem', color: c.textMain }}>{profile?.username || '-'}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Building2 size={16} color={c.accentText} />
              <div style={{ fontSize: '0.85rem', color: c.textMuted, minWidth: '85px' }}>{t('profile.workspace')}</div>
              <strong style={{ fontSize: '0.9rem', color: c.textMain }}>
                {profile?.tenant_name || localStorage.getItem('rag_tenant') || '-'}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Shield size={16} color={c.accentText} />
              <div style={{ fontSize: '0.85rem', color: c.textMuted, minWidth: '85px' }}>{t('profile.role')}</div>
              <span style={{
                fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase',
                background: c.accentSoftBg, color: c.accentText, padding: '0.2rem 0.6rem', borderRadius: '99px'
              }}>
                {(profile?.role || localStorage.getItem('rag_role') || 'user').replace('_', ' ')}
              </span>
            </div>
          </div>

          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.95rem' }}>
              <KeyRound size={16} color={c.accentText} />
              <span>{t('profile.change_pw_title')}</span>
            </div>

            {errorMsg && (
              <div style={{
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
                color: isLight ? '#dc2626' : '#fca5a5', padding: '0.75rem 0.9rem', borderRadius: '8px', fontSize: '0.85rem'
              }}>
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div style={{
                background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)',
                color: isLight ? '#047857' : '#6ee7b7', padding: '0.75rem 0.9rem', borderRadius: '8px',
                fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
              }}>
                <CheckCircle2 size={16} />
                <span>{successMsg}</span>
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', color: c.textBody, marginBottom: '0.35rem' }}>{t('profile.current_pw')}</label>
              <input
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                required
                style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', background: c.bgInput, border: `1px solid ${c.borderStrong}`, color: c.textMain, outline: 'none', fontSize: '0.9rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', color: c.textBody, marginBottom: '0.35rem' }}>{t('profile.new_pw')}</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
                style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', background: c.bgInput, border: `1px solid ${c.borderStrong}`, color: c.textMain, outline: 'none', fontSize: '0.9rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', color: c.textBody, marginBottom: '0.35rem' }}>{t('profile.confirm_pw')}</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
                style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', background: c.bgInput, border: `1px solid ${c.borderStrong}`, color: c.textMain, outline: 'none', fontSize: '0.9rem' }}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                marginTop: '0.35rem', padding: '0.75rem', borderRadius: '8px', border: 'none',
                background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: '0.9rem',
                cursor: isSubmitting ? 'wait' : 'pointer', opacity: isSubmitting ? 0.7 : 1
              }}
            >
              {isSubmitting ? t('profile.saving') : t('profile.btn_save_pw')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
