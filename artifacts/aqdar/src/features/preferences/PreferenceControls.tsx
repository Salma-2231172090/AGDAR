import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useLocale } from './LocaleProvider';

export function PreferenceControls({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    if (!languageMenuOpen) return;
    const dismiss = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key === 'Escape') {
        setLanguageMenuOpen(false);
      } else if (
        event instanceof MouseEvent &&
        !menuRef.current?.contains(event.target as Node)
      ) {
        setLanguageMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('mousedown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, [languageMenuOpen]);

  return (
    <div className={`preference-controls ${className}`.trim()}>
      <div className="language-control" ref={menuRef}>
        <button
          className="preference-language-button"
          type="button"
          aria-haspopup="menu"
          aria-expanded={languageMenuOpen}
          aria-label={t('أظهر خيارات اللغة')}
          onClick={() => setLanguageMenuOpen((open) => !open)}
          data-testid="button-language"
        >
          <span>{t('اللغة')}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        {languageMenuOpen && (
          <div className="language-menu" role="menu" aria-label={t('اللغة')}>
            {(['ar', 'en'] as const).map((option) => (
              <button
                key={option}
                className="language-menu-item"
                type="button"
                role="menuitemradio"
                aria-checked={locale === option}
                lang={option}
                dir={option === 'ar' ? 'rtl' : 'ltr'}
                onClick={() => {
                  setLocale(option);
                  setLanguageMenuOpen(false);
                }}
                data-testid={`button-language-${option}`}
              >
                {option === 'ar' ? 'العربية' : 'English'}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        className="preference-theme-button"
        type="button"
        aria-label={t(isDark ? 'انتقل إلى الوضع الفاتح' : 'انتقل إلى الوضع الليلي')}
        title={t(isDark ? 'انتقل إلى الوضع الفاتح' : 'انتقل إلى الوضع الليلي')}
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        data-testid="button-theme"
      >
        {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
      </button>
    </div>
  );
}
