import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

const key = 'ct:theme'
const system = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-color-scheme: dark)') : undefined

function preference() {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function apply(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b1325' : '#f6f9ff')
}

let choice = preference()
let current = choice ? choice === 'dark' : !!system?.matches
if (typeof document !== 'undefined') apply(current)

export function ThemeSwitch() {
  const [dark, setDark] = useState(current)
  function change(next: boolean) {
    current = next
    apply(next)
    setDark(next)
  }

  useEffect(() => {
    const follow = () => {
      if (!choice) change(!!system?.matches)
    }
    follow()
    system?.addEventListener('change', follow)
    return () => system?.removeEventListener('change', follow)
  }, [])

  const Icon = dark ? Sun : Moon
  return (
    <button
      type="button"
      className="theme-switch"
      aria-label="Mode sombre"
      aria-pressed={dark}
      title={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      onClick={() => {
        choice = dark ? 'light' : 'dark'
        try {
          localStorage.setItem(key, choice)
        } catch {
          // La préférence reste disponible pendant la navigation.
        }
        change(!dark)
      }}
    >
      <Icon aria-hidden="true" size={17} />
    </button>
  )
}
