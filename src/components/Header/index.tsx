import { Link, useLocation } from 'react-router-dom';
import getSiteMetadata from '@/hooks/useSiteMetadata';
import { useTheme, Theme } from '@/hooks/useTheme';
import useActivities from '@/hooks/useActivities';
import { DIST_UNIT, M_TO_DIST, intComma } from '@/utils/utils';
import styles from './style.module.css';

const Header = () => {
  const { logo, siteTitle, navLinks } = getSiteMetadata();
  const { theme, setTheme } = useTheme();
  const { activities, thisYear } = useActivities();
  const location = useLocation();

  const totalDist = activities.reduce(
    (acc, cur) => acc + (cur.distance || 0),
    0
  );
  const totalFormatted = intComma((totalDist / M_TO_DIST).toFixed(1));

  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
  const handleToggle = () => setTheme(nextTheme);
  const isExternal = (url: string) => /^https?:\/\//i.test(url);

  const isHome = location.pathname === '/' || location.pathname === '';

  return (
    <header className={styles.header}>
      <nav className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-10">
        <Link to="/" className={styles.brandLink}>
          <picture>
            <img
              className="h-8 w-8 border border-[var(--color-border-strong)] object-cover grayscale transition-all duration-300 hover:grayscale-0"
              alt="logo"
              src={logo}
            />
          </picture>
          <div className="flex items-baseline gap-2.5">
            <span className="editorial-mono text-xs font-bold tracking-[0.14em] text-[var(--color-text-primary)] uppercase sm:text-[13px]">
              {siteTitle}
            </span>
            <span className="editorial-mono hidden text-[11px] tracking-[0.12em] text-[var(--color-text-muted)] uppercase md:inline">
              · ARCHIVE NO. {thisYear}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              to="/"
              className={`${styles.navLink} ${isHome ? styles.navLinkActive : ''}`}
            >
              <span className="hidden sm:inline">01 / </span>JOURNAL
            </Link>
            {navLinks.map((n, idx) => {
              const external = isExternal(n.url);
              const num = String(idx + 2).padStart(2, '0');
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
                    <span className="hidden md:inline">{num} / </span>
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
                  <span className="hidden sm:inline">{num} / </span>
                  {n.name}
                </Link>
              );
            })}
          </div>

          <span className="editorial-mono hidden border-l border-[var(--color-border)] pl-4 text-[11px] tracking-[0.1em] text-[var(--color-text-muted)] uppercase tabular-nums xl:inline">
            TOTAL {totalFormatted} {DIST_UNIT}
          </span>

          <button
            type="button"
            onClick={handleToggle}
            className={styles.themeButton}
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
          >
            {theme === 'dark' ? 'PAPER' : 'FILM'}
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Header;
