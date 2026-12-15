import { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle2, AlertCircle, Info, X, AlertTriangle } from 'lucide-react'
import { useTheme } from './ThemeContext'

const ToastContext = createContext({
  showToast: () => {},
  confirmDialog: async () => false,
})

export function ToastProvider({ children }) {
  const { isLight, c } = useTheme()
  const [toasts, setToasts] = useState([])
  const [confirmState, setConfirmState] = useState(null)

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback((message, type = 'info', duration = 3800) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { id, message, type }])
    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id))
      }, duration)
    }
  }, [])

  const confirmDialog = useCallback(({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = true }) => {
    return new Promise((resolve) => {
      setConfirmState({
        title,
        message,
        confirmLabel,
        cancelLabel,
        danger,
        resolve,
      })
    })
  }, [])

  const handleConfirmClose = (result) => {
    if (confirmState?.resolve) {
      confirmState.resolve(result)
    }
    setConfirmState(null)
  }

  return (
    <ToastContext.Provider value={{ showToast, confirmDialog }}>
      {children}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          style={{
            position: 'fixed',
            top: '1.25rem',
            right: '1.25rem',
            zIndex: 2000,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
            maxWidth: '380px',
            width: 'calc(100vw - 2.5rem)',
            pointerEvents: 'none',
          }}
        >
          {toasts.map((item) => {
            const palette =
              item.type === 'success'
                ? {
                    bg: isLight ? '#ecfdf5' : '#06281e',
                    border: 'rgba(16, 185, 129, 0.45)',
                    color: isLight ? '#065f46' : '#6ee7b7',
                    icon: <CheckCircle2 size={18} color="#10b981" style={{ flexShrink: 0 }} />,
                  }
                : item.type === 'error'
                  ? {
                      bg: isLight ? '#fef2f2' : '#2a0e12',
                      border: 'rgba(239, 68, 68, 0.45)',
                      color: isLight ? '#991b1b' : '#fca5a5',
                      icon: <AlertCircle size={18} color="#ef4444" style={{ flexShrink: 0 }} />,
                    }
                  : {
                      bg: isLight ? '#eff6ff' : '#0f1d38',
                      border: 'rgba(59, 130, 246, 0.45)',
                      color: isLight ? '#1e40af' : '#93c5fd',
                      icon: <Info size={18} color="#3b82f6" style={{ flexShrink: 0 }} />,
                    }

            return (
              <div
                key={item.id}
                role="status"
                style={{
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.7rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '0.75rem',
                  background: palette.bg,
                  border: `1px solid ${palette.border}`,
                  color: palette.color,
                  boxShadow: c.cardShadow,
                  fontSize: '0.88rem',
                  lineHeight: 1.45,
                  animation: 'toastSlideIn 0.22s ease-out',
                }}
              >
                <div style={{ marginTop: '0.1rem' }}>{palette.icon}</div>
                <div style={{ flex: 1, fontWeight: 500 }}>{item.message}</div>
                <button
                  type="button"
                  onClick={() => removeToast(item.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: palette.color,
                    cursor: 'pointer',
                    padding: '0.1rem',
                    opacity: 0.75,
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Custom Confirm Modal */}
      {confirmState && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: c.bgOverlay,
            backdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 2100,
            padding: '1.25rem',
          }}
        >
          <div
            style={{
              background: c.bgModal,
              border: `1px solid ${c.border}`,
              borderRadius: '1rem',
              width: '100%',
              maxWidth: '420px',
              padding: '1.5rem',
              boxShadow: c.cardShadow,
              color: c.textMain,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: confirmState.danger ? 'rgba(239, 68, 68, 0.14)' : c.accentSoftBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={18} color={confirmState.danger ? '#ef4444' : c.accentText} />
              </div>
              <div>
                <h4 style={{ margin: '0 0 0.35rem 0', fontSize: '1.05rem', fontWeight: 700, color: c.textMain }}>
                  {confirmState.title}
                </h4>
                <p style={{ margin: 0, fontSize: '0.88rem', color: c.textMuted, lineHeight: 1.5 }}>
                  {confirmState.message}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                style={{
                  padding: '0.6rem 1.1rem',
                  borderRadius: '0.5rem',
                  background: c.bgSubtle,
                  border: `1px solid ${c.border}`,
                  color: c.textMain,
                  fontWeight: 500,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                }}
              >
                {confirmState.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                style={{
                  padding: '0.6rem 1.1rem',
                  borderRadius: '0.5rem',
                  background: confirmState.danger ? '#ef4444' : '#2563eb',
                  border: 'none',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                }}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
