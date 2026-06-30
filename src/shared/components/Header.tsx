import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { useTheme } from '../context/ThemeContext'
import styles from './Header.module.css'

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function Header() {
  const { user, isAdmin, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  // Close dropdown whenever route changes
  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  if (!user) return null

  const initials = getInitials(user.displayName)

  const go = (path: string) => {
    setOpen(false)
    navigate(path)
  }

  const isActive = (path: string) =>
    path === '/books'
      ? location.pathname === '/books'
      : location.pathname.startsWith(path)

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <span className={styles.brandName}>The Paper Therapist BookStore</span>
        <span className={styles.brandTagline}>
          Because let's face it: buying books is cheaper than therapy.
        </span>
      </div>

      <div className={styles.userMenu} ref={menuRef}>
        <button
          className={styles.avatarBtn}
          onClick={() => setOpen((o) => !o)}
          aria-label="Open user menu"
          aria-expanded={open}
        >
          {initials}
        </button>

        {open && (
          <div className={styles.dropdown}>

            {/* ── Top bar ── */}
            <div className={styles.dropdownTop}>
              <span>{isAdmin ? 'Admin account' : 'My account'}</span>
            </div>

            {/* ── Profile ── */}
            <div className={styles.dropdownProfile}>
              <div className={styles.avatarLarge}>{initials}</div>
              <p className={styles.profileName}>
                {user.displayName}
                {isAdmin && <span className={styles.adminBadge}>Admin</span>}
              </p>
              <p className={styles.profileEmail}>{user.email}</p>
            </div>

            <div className={styles.divider} />

            {/* ── Navigation ── */}
            <p className={styles.sectionLabel}>Navigation</p>

            <button
              className={`${styles.dropdownItem} ${isActive('/books') ? styles.dropdownItemActive : ''}`}
              onClick={() => go('/books')}
            >
              <span className={styles.itemIcon}>📚</span>
              Books
            </button>

            <button
              className={`${styles.dropdownItem} ${isActive('/orders') ? styles.dropdownItemActive : ''}`}
              onClick={() => go('/orders')}
            >
              <span className={styles.itemIcon}>🧾</span>
              My Orders
            </button>

            {isAdmin && (
              <button
                className={`${styles.dropdownItem} ${isActive('/books/new') ? styles.dropdownItemActive : ''}`}
                onClick={() => go('/books/new')}
              >
                <span className={styles.itemIcon}>＋</span>
                Add New Book
              </button>
            )}

            <div className={styles.divider} />

            {/* ── Appearance ── */}
            <p className={styles.sectionLabel}>Appearance</p>

            <button className={styles.themeToggle} onClick={toggleTheme}>
              <span>{theme === 'dark' ? '🌙 Dark mode' : '☀️ Light mode'}</span>
              <span className={`${styles.themeToggleTrack} ${theme === 'dark' ? styles.themeToggleTrackOn : ''}`}>
                <span className={`${styles.themeToggleThumb} ${theme === 'dark' ? styles.themeToggleThumbOn : ''}`} />
              </span>
            </button>

            <div className={styles.divider} />

            {/* ── Account ── */}
            <button
              className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`}
              onClick={() => { setOpen(false); logout() }}
            >
              <span className={styles.itemIcon}>↪</span>
              Log out
            </button>

          </div>
        )}
      </div>
    </header>
  )
}
