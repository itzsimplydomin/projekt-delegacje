import { BriefcaseBusiness, CalendarDays, LogOut, Settings, Users } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';

import { useAuth, useSession } from '@/features/auth';
import { cx } from '@/shared/lib/cx';
import { IconButton } from '@/shared/ui/Button/IconButton';

import styles from './AppShell.module.css';
import { OfflineBanner } from './OfflineBanner';
import { ThemeToggle } from './ThemeToggle';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  adminOnly?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/delegacje', label: 'Delegacje', icon: <CalendarDays /> },
  { to: '/uzytkownicy', label: 'Użytkownicy', icon: <Users />, adminOnly: true },
  { to: '/ustawienia', label: 'Ustawienia', icon: <Settings /> },
];

function NavList({ items, className }: { items: readonly NavItem[]; className: string }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.to}>
          <NavLink to={item.to} className={cx(styles.navLink)}>
            <span aria-hidden="true" className={styles.navIcon}>
              {item.icon}
            </span>
            <span>{item.label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * Powłoka: nawigacja zależna od ekranu (dolny pasek na telefonie, panel boczny od 1024px, z danymi użytkownika, motywem i wylogowaniem).
 * Jedno źródło elementów nawigacji, dwa układy — nawigacja zachowuje to samo miejsce na wszystkich stronach.
 */
export function AppShell() {
  const { signOut, isAdmin } = useAuth();
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  // Po zmianie trasy fokus trafia na treść — użytkownik czytnika/klawiatury nie zostaje w menu (WCAG 2.4.3).
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  const handleSignOut = () => {
    signOut();
    void navigate('/login', { replace: true });
  };

  return (
    <div className={styles.shell}>
      <a href="#main" className={styles.skipLink}>
        Przejdź do treści
      </a>

      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>
            <BriefcaseBusiness aria-hidden="true" size={22} />
          </span>
          <span>Delegacje</span>
        </div>
        <nav aria-label="Główna nawigacja">
          <NavList items={items} className={cx(styles.sideList)} />
        </nav>
        <div className={styles.sideFooter}>
          <div className={styles.user} title={session.email}>
            <span className={styles.userEmail}>{session.email}</span>
            <span className={styles.userRole}>{isAdmin ? 'Administrator' : 'Użytkownik'}</span>
          </div>
          <div className={styles.sideActions}>
            <ThemeToggle />
            <IconButton label="Wyloguj się" icon={<LogOut />} onClick={handleSignOut} />
          </div>
        </div>
      </aside>

      <div className={styles.column}>
        <OfflineBanner />

        <main id="main" ref={mainRef} tabIndex={-1} className={styles.main}>
          <div className={styles.content}>
            {/* Klucz = ścieżka: przy zmianie widoku wrapper montuje się od nowa i odtwarza animację wejścia */}
            <div key={location.pathname} className="page-enter">
              <Outlet />
            </div>
          </div>
        </main>
      </div>

      <nav aria-label="Główna nawigacja (dolna)" className={styles.bottomNav}>
        <NavList items={items} className={cx(styles.bottomList)} />
      </nav>
    </div>
  );
}
