import { Monitor, Moon, Sun } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { cn } from '../../utils/formatters'

export function ThemeToggle() {
  const theme = useUIStore(s => s.theme)
  const setTheme = useUIStore(s => s.setTheme)
  const themes = [
    { id: 'light',  icon: <Sun size={14} /> },
    { id: 'dark',   icon: <Moon size={14} /> },
    { id: 'system', icon: <Monitor size={14} /> },
  ]
  return (
    <div className="flex items-center gap-0.5 p-1 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)]">
      {themes.map(t => (
        <button
          key={t.id}
          onClick={() => setTheme(t.id)}
          title={t.id}
          aria-pressed={theme === t.id}
          aria-label={`Switch to ${t.id} theme`}
          className={cn(
            'p-1.5 rounded-md transition-all',
            theme === t.id
              ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
          )}
        >
          {t.icon}
        </button>
      ))}
    </div>
  )
}
