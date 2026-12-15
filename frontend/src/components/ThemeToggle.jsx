import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ compact = false, style = {} }) {
  const { isLight, toggleTheme, c } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
      aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
      style={{
        background: c.bgSubtle,
        border: `1px solid ${c.borderStrong}`,
        color: c.textMain,
        borderRadius: '8px',
        padding: compact ? '0.45rem' : '0.42rem 0.75rem',
        cursor: 'pointer',
        fontSize: '0.82rem',
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.4rem',
        transition: 'all 0.2s',
        ...style
      }}
    >
      {isLight ? <Moon size={15} color="#334155" /> : <Sun size={15} color="#facc15" />}
      {!compact && <span>{isLight ? 'Dark' : 'Light'}</span>}
    </button>
  );
}
