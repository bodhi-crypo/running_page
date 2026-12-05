import { Link, useLocation } from 'react-router-dom';
import type { ReactElement } from 'react';
import getSiteMetadata from '@/hooks/useSiteMetadata';
import { useTheme, Theme } from '@/hooks/useTheme';
import styles from './style.module.css';

const Header = () => {
  const { logo, siteTitle, navLinks } = getSiteMetadata();
  const { theme, setTheme } = useTheme();
  const location = useLocation();

  const icons: Record<Theme, ReactElement> = {
    dark: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 22 23"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M21.7519 15.0137C20.597 15.4956 19.3296 15.7617 18 15.7617C12.6152 15.7617 8.25 11.3965 8.25 6.01171C8.25 4.68211 8.51614 3.41468 8.99806 2.25977C5.47566 3.72957 3 7.20653 3 11.2617C3 16.6465 7.36522 21.0117 12.75 21.0117C16.8052 21.0117 20.2821 18.536 21.7519 15.0137Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    light: (
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 3.00464V5.25464M18.364 5.64068L16.773 7.23167M21 12.0046H18.75M18.364 18.3686L16.773 16.7776M12 18.7546V21.0046M7.22703 16.7776L5.63604 18.3686M5.25 12.0046H3M7.22703 7.23167L5.63604 5.64068M15.75 12.0046C15.75 14.0757 14.0711 15.7546 12 15.7546C9.92893 15.7546 8.25 14.0757 8.25 12.0046C8.25 9.93357 9.92893 8.25464 12 8.25464C14.0711 8.25464 15.75 9.93357 15.75 12.0046Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  };

  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';

  const handleToggle = () => {
    setTheme(nextTheme);
  };

  const isExternal = (url: string) => /^https?:\/\//i.test(url);

  return (
    <header className={styles.header}>
      <nav className="mx-auto flex w-full max-w-[1480px] items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
        <Link to="/" className={styles.brandLink}>
          <picture>
            <img
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[var(--color-border-strong)]"
              alt="logo"
              src={logo}
            />
          </picture>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-[var(--color-text-primary)] sm:text-lg">
              {siteTitle}
            </span>
            <span className="hidden text-[11px] font-medium tracking-wider text-[var(--color-text-muted)] uppercase sm:inline">
              Running Telemetry
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <div className="flex items-center gap-1">
            {navLinks.map((n) => {
              const external = isExternal(n.url);
              const isActive =
                !external &&
                (location.pathname === n.url ||
                  location.pathname.endsWith(n.url));

              if (external) {
                return (
                  <a
                    key={n.url}
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.navLink}
                  >
                    {n.name}
                  </a>
                );
              }

              return (
                <Link
                  key={n.url}
                  to={n.url}
                  className={`${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}
                >
                  {n.name}
                </Link>
              );
            })}
          </div>

          <div className="ml-1 border-l border-[var(--color-border)] pl-2 sm:ml-2 sm:pl-3">
            <button
              type="button"
              onClick={handleToggle}
              className={styles.themeButton}
              aria-label={`Switch to ${nextTheme} theme`}
              title={`Switch to ${nextTheme} theme`}
            >
              <div className={styles.iconWrapper}>{icons[theme]}</div>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;
