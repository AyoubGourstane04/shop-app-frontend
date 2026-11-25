import { createContext, useEffect, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark' | 'system'
export const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void } | null>(null)

interface ThemeProviderProps { children: ReactNode }

function readTheme(): Theme {
  try {
    const value = localStorage.getItem('form-field-theme')
    if (value === 'light' || value === 'dark') return value
  } catch { return 'system' }
  return 'system'
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState(readTheme)
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    }
    apply()
    media.addEventListener('change', apply)
    try { localStorage.setItem('form-field-theme', theme) } catch { /* Storage may be unavailable. */ }
    return () => media.removeEventListener('change', apply)
  }, [theme])
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}
