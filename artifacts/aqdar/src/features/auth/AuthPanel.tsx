import { useState, type FormEvent } from 'react';
import { useLocale } from '@/features/preferences/LocaleProvider';
import { PreferenceControls } from '@/features/preferences/PreferenceControls';
import { toWesternDigits } from '@/features/numberFormat';
import './AuthPanel.css';

export type AuthView =
  | 'welcome'
  | 'sign-in'
  | 'sign-up'
  | 'guest-email'
  | 'set-password'
  | 'password-reset'
  | 'check-email'
  | 'account';

export type AuthSession = 'anonymous' | 'permanent' | 'visitor';
export type AuthField = 'email' | 'password' | 'confirmPassword';

export type AuthPanelProps = {
  view: AuthView;
  session: AuthSession;
  onNavigate: (view: AuthView) => void;
  onContinueAsGuest: () => void | Promise<void>;
  onSignIn: (values: { email: string; password: string }) => void | Promise<void>;
  onRegister: (values: { email: string; password: string }) => void | Promise<void>;
  onStartGuestEmailVerification: (email: string) => void | Promise<void>;
  onSetPassword: (values: { email: string; password: string }) => void | Promise<void>;
  onRequestPasswordReset: (email: string) => void | Promise<void>;
  onSignOut: () => void | Promise<void>;
  busy?: boolean;
  email?: string;
  displayName?: string;
  message?: { kind: 'error' | 'success'; text: string } | null;
  fieldErrors?: Partial<Record<AuthField, string>>;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPanel({
  view,
  session,
  onNavigate,
  onContinueAsGuest,
  onSignIn,
  onRegister,
  onStartGuestEmailVerification,
  onSetPassword,
  onRequestPasswordReset,
  onSignOut,
  busy = false,
  email: initialEmail = '',
  displayName,
  message,
  fieldErrors = {},
}: AuthPanelProps) {
  const { locale, dir, t } = useLocale();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visiblePassword, setVisiblePassword] = useState(false);
  const [visibleConfirmation, setVisibleConfirmation] = useState(false);
  const [localErrors, setLocalErrors] = useState<Partial<Record<AuthField, string>>>({});

  const clearError = (field: AuthField) => {
    setLocalErrors((current) => ({ ...current, [field]: undefined }));
  };
  const normalizedEmail = email.trim();

  function validateEmail() {
    if (!normalizedEmail) {
      setLocalErrors((current) => ({ ...current, email: 'أدخل بريدك الإلكتروني.' }));
      return false;
    }
    if (!emailPattern.test(normalizedEmail)) {
      setLocalErrors((current) => ({ ...current, email: 'تحقق من صيغة البريد الإلكتروني.' }));
      return false;
    }
    clearError('email');
    return true;
  }

  function validatePassword(needsConfirmation = false, requireMinimumLength = false) {
    const next: Partial<Record<AuthField, string>> = {};
    if (!password) next.password = 'أدخل كلمة المرور.';
    else if (requireMinimumLength && password.length < 8) {
      next.password = 'استخدم ٨ أحرف على الأقل لكلمة المرور.';
    }
    if (needsConfirmation && password !== confirmPassword) {
      next.confirmPassword = 'كلمتا المرور غير متطابقتين.';
    }
    setLocalErrors((current) => ({ ...current, password: next.password, confirmPassword: next.confirmPassword }));
    return !next.password && !next.confirmPassword;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const validEmail = validateEmail();
    if (!validEmail) return;

    if (view === 'password-reset') {
      void onRequestPasswordReset(normalizedEmail);
      return;
    }
    if (view === 'guest-email') {
      void onStartGuestEmailVerification(normalizedEmail);
      return;
    }
    const needsConfirmation = view === 'sign-up' || view === 'set-password';
    if (!validatePassword(needsConfirmation, needsConfirmation)) return;
    const values = { email: normalizedEmail, password };
    if (view === 'sign-in') void onSignIn(values);
    if (view === 'sign-up') void onRegister(values);
    if (view === 'set-password') void onSetPassword(values);
  }

  const content = getViewContent(view, session);
  const needsEmail = ['sign-in', 'sign-up', 'guest-email', 'set-password', 'password-reset'].includes(view);
  const needsPassword = ['sign-in', 'sign-up', 'set-password'].includes(view);
  const needsConfirmation = view === 'sign-up' || view === 'set-password';
  const isFormView = needsEmail;
  const showAccount = view === 'account';
  const emailError = fieldErrors.email || localErrors.email;
  const passwordError = fieldErrors.password || localErrors.password;
  const confirmationError = fieldErrors.confirmPassword || localErrors.confirmPassword;
  const busyLabel = busy ? t('جارٍ تنفيذ طلبك…') : '';

  return (
    <main className="aqdar-auth" dir={dir} lang={locale}>
      <div className="auth-frame">
        <header className="auth-header">
          <button className="auth-brand" type="button" onClick={() => onNavigate('welcome')} aria-label={t('العودة إلى أقدر؟')}>
            <img className="auth-brand-lockup" src="/brand-lockup.png" alt="" />
          </button>
          <div className="auth-header-tools">
            <span className="auth-header-note"><span className="auth-note-dot" aria-hidden="true" /> {t('مساحة مالية لك، وبس')}</span>
            <PreferenceControls />
          </div>
        </header>

        <div className="auth-layout">
          <aside className="auth-aside" aria-label={t('عن أقدر')}>
            <div className="auth-aside-art" aria-hidden="true">
              <div className="auth-ring auth-ring-one" />
              <div className="auth-ring auth-ring-two" />
              <div className="auth-ledger">
                <span className="auth-ledger-kicker">{t('دفتر الشهر')}</span>
                <span className="auth-ledger-rule" />
                <span className="auth-ledger-line auth-ledger-line-wide" />
                <span className="auth-ledger-line" />
                <span className="auth-ledger-line auth-ledger-line-short" />
                <span className="auth-ledger-stamp">{t('على راحتك')}</span>
              </div>
            </div>
            <span className="auth-aside-index">{t('الكويت · الدينار الكويتي')}</span>
            <p className="auth-aside-copy">{t('فهم أوضح،')}<br /><strong>{t('من أرقامك أنت.')}</strong></p>
            <p className="auth-aside-small">{t('«أقدر؟» مساحة للتوعية المالية الشخصية، وليست توصية ائتمانية.')}</p>
          </aside>

          <section className="auth-card" aria-labelledby="auth-title">
            <div className="auth-card-top">
              <span className="auth-kicker">{t(content.kicker)}</span>
              {view !== 'welcome' && view !== 'account' && (
                <button className="auth-back" type="button" onClick={() => onNavigate(view === 'check-email' ? 'sign-in' : 'welcome')}>
                  <span aria-hidden="true">→</span> {t('رجوع')}
                </button>
              )}
            </div>
            <h1 id="auth-title">{t(content.title)}</h1>
            <p className="auth-intro">{t(content.description)}</p>

            {message && (
              <div className={`auth-message auth-message-${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'} aria-live="polite" data-testid={`auth-message-${message.kind}`}>
                <span className="auth-message-mark" aria-hidden="true">{message.kind === 'error' ? '!' : '✓'}</span>
                <span>{toWesternDigits(t(message.text))}</span>
              </div>
            )}
            {busy && <p className="auth-busy" role="status" aria-live="polite">{busyLabel}</p>}

            {isFormView && (
              <form className="auth-form" noValidate onSubmit={submit} aria-busy={busy}>
                {needsEmail && (
                  <div className="auth-field-group">
                    <label className="auth-label" htmlFor="auth-email">{t('البريد الإلكتروني')}</label>
                    <input
                      id="auth-email"
                      className={`auth-input ${emailError ? 'has-error' : ''}`}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      dir="ltr"
                      value={email}
                      onChange={(event) => { setEmail(event.target.value); clearError('email'); }}
                      onBlur={validateEmail}
                      aria-invalid={Boolean(emailError)}
                      aria-describedby={emailError ? 'auth-email-error' : undefined}
                      disabled={busy}
                      data-testid="auth-input-email"
                    />
                    {emailError && <span className="auth-field-error" id="auth-email-error" role="alert">{toWesternDigits(t(emailError))}</span>}
                  </div>
                )}

                {needsPassword && (
                  <PasswordField
                    id="auth-password"
                    label={view === 'set-password' ? 'كلمة مرور جديدة' : 'كلمة المرور'}
                    value={password}
                    visible={visiblePassword}
                    error={passwordError}
                    autoComplete={view === 'sign-in' ? 'current-password' : 'new-password'}
                    onChange={(value) => { setPassword(value); clearError('password'); }}
                    onToggle={() => setVisiblePassword((current) => !current)}
                    disabled={busy}
                    testId="auth-input-password"
                  />
                )}

                {needsConfirmation && (
                  <PasswordField
                    id="auth-password-confirm"
                    label="تأكيد كلمة المرور"
                    value={confirmPassword}
                    visible={visibleConfirmation}
                    error={confirmationError}
                    autoComplete="new-password"
                    onChange={(value) => { setConfirmPassword(value); clearError('confirmPassword'); }}
                    onToggle={() => setVisibleConfirmation((current) => !current)}
                    disabled={busy}
                    testId="auth-input-confirm-password"
                  />
                )}

                {view === 'guest-email' && (
                  <p className="auth-form-hint">{t('إضافة بريدك تبدأ خطوة التحقق. يظل الوصول كضيف مؤقتًا، ولا يمكن ضمان استعادة بيانات الجلسة إذا انتهت أو فُقدت.')}</p>
                )}
                {view === 'set-password' && (
                  <p className="auth-form-hint">{t('استخدم كلمة مرور جديدة لحسابك. لا تشاركها مع أحد.')}</p>
                )}
                <button className="auth-primary" type="submit" disabled={busy} data-testid="auth-submit">
                  {busy ? t('لحظة من فضلك') : t(content.submitLabel)}
                  {!busy && <span aria-hidden="true">←</span>}
                </button>

                {view === 'sign-in' && (
                  <button className="auth-text-action" type="button" onClick={() => onNavigate('password-reset')} disabled={busy}>
                    {t('نسيت كلمة المرور؟')}
                  </button>
                )}
              </form>
            )}

            {view === 'welcome' && (
              <div className="auth-actions">
                <button className="auth-primary" type="button" onClick={() => onNavigate('sign-up')} disabled={busy} data-testid="auth-go-sign-up">
                  {t('إنشاء حساب دائم')} <span aria-hidden="true">←</span>
                </button>
                <button className="auth-secondary" type="button" onClick={() => onNavigate('sign-in')} disabled={busy} data-testid="auth-go-sign-in">
                  {t('تسجيل الدخول')}
                </button>
                <div className="auth-action-divider"><span>{t('أو')}</span></div>
                <button className="auth-guest-button" type="button" onClick={() => { if (!busy) void onContinueAsGuest(); }} disabled={busy} data-testid="auth-continue-guest">
                  {t('المتابعة كضيف')} <span aria-hidden="true">←</span>
                </button>
                <p className="auth-guest-note">{t('الدخول كضيف مؤقت. قد تفقد الوصول إذا سجلت الخروج أو حُذفت بيانات المتصفح أو فُقدت الجلسة؛ إعادة التحميل وحدها لا تحذف البيانات.')}</p>
              </div>
            )}

            {view === 'check-email' && (
              <div className="auth-check-email">
                <div className="auth-check-icon" aria-hidden="true"><span /></div>
                <p>{t('افتح رسالة البريد واتبع رابط التحقق. ستنتقل الصفحة تلقائيًا إلى الخطوة التالية بعد عودتك. لإكمال ربط الضيف، استخدم الجهاز والمتصفح اللذين بدأت منهما التجربة.')}</p>
                {email && <span className="auth-email-chip" dir="ltr">{email}</span>}
                <button className="auth-secondary" type="button" onClick={() => onNavigate(session === 'anonymous' ? 'account' : 'sign-in')} disabled={busy}>
                  {t(session === 'anonymous' ? 'العودة إلى الميزانية' : 'العودة لتسجيل الدخول')}
                </button>
              </div>
            )}

            {showAccount && (
              <div className="auth-account">
                {session === 'visitor' ? (
                  <>
                    <div className="auth-account-status"><span className="auth-status-mark auth-status-empty" aria-hidden="true">—</span><span>{t('لا توجد جلسة مفتوحة')}</span></div>
                    <p>{t('سجّل الدخول أو ابدأ كضيف للوصول إلى مساحة الميزانية.')}</p>
                    <button className="auth-primary" type="button" onClick={() => onNavigate('sign-in')} disabled={busy}>{t('تسجيل الدخول')} <span aria-hidden="true">←</span></button>
                    <button className="auth-secondary" type="button" onClick={() => { if (!busy) void onContinueAsGuest(); }} disabled={busy}>{t('المتابعة كضيف')}</button>
                  </>
                ) : (
                  <>
                    <div className="auth-account-status">
                      <span className={`auth-status-mark ${session === 'permanent' ? 'auth-status-permanent' : 'auth-status-guest'}`} aria-hidden="true">{session === 'permanent' ? '✓' : '·'}</span>
                      <span>{t(session === 'permanent' ? 'حساب دائم' : 'وصول ضيف مؤقت')}</span>
                    </div>
                    <div className="auth-account-identity">
                      <span className="auth-avatar" aria-hidden="true">{(displayName || email || 'أ').trim().slice(0, 1)}</span>
                      <div>
                        {displayName && <strong>{displayName}</strong>}
                        <span dir="ltr">{email || (session === 'anonymous' ? t('بدون بريد مرتبط') : '')}</span>
                      </div>
                    </div>
                    {session === 'anonymous' ? (
                      <>
                        <p>{t('هذا وصول مؤقت كضيف. لبدء ربط بريد والتحقق منه، استخدم الخطوة التالية. قد تفقد الوصول إذا سجلت الخروج أو حُذفت بيانات المتصفح أو فُقدت الجلسة؛ إعادة التحميل وحدها لا تحذف البيانات.')}</p>
                        <button className="auth-primary" type="button" onClick={() => onNavigate('guest-email')} disabled={busy}>{t('إضافة بريد والتحقق منه')} <span aria-hidden="true">←</span></button>
                      </>
                    ) : (
                      <p>{t('إدارة حسابك من هنا. «أقدر؟» للتوعية وفهم الميزانية الشخصية فقط.')}</p>
                    )}
                    <button className="auth-secondary" type="button" onClick={() => { if (!busy) void onSignOut(); }} disabled={busy} data-testid="auth-sign-out">
                      {busy ? t('جارٍ تسجيل الخروج…') : t('تسجيل الخروج')}
                    </button>
                  </>
                )}
              </div>
            )}

            {view === 'sign-up' && (
              <p className="auth-switch">{t('لديك حساب؟')} <button type="button" onClick={() => onNavigate('sign-in')} disabled={busy}>{t('سجّل الدخول')}</button></p>
            )}
            {view === 'sign-in' && (
              <p className="auth-switch">{t('ما عندك حساب؟')} <button type="button" onClick={() => onNavigate('sign-up')} disabled={busy}>{t('أنشئ حسابًا')}</button></p>
            )}
            {view === 'password-reset' && (
              <p className="auth-switch">{t('تذكرت كلمة المرور؟')} <button type="button" onClick={() => onNavigate('sign-in')} disabled={busy}>{t('العودة للدخول')}</button></p>
            )}
            <footer className="auth-card-footer">
              <span>{t('أقدر؟')}</span>
              <span>{t('الكويت · الدينار الكويتي')}</span>
            </footer>
          </section>
        </div>
      </div>
    </main>
  );
}

function PasswordField({
  id,
  label,
  value,
  visible,
  error,
  autoComplete,
  onChange,
  onToggle,
  disabled,
  testId,
}: {
  id: string;
  label: string;
  value: string;
  visible: boolean;
  error?: string;
  autoComplete: string;
  onChange: (value: string) => void;
  onToggle: () => void;
  disabled: boolean;
  testId: string;
}) {
  const { t } = useLocale();
  return (
    <div className="auth-field-group">
      <label className="auth-label" htmlFor={id}>{t(label)}</label>
      <div className={`auth-password-wrap ${error ? 'has-error' : ''}`}>
        <input
          id={id}
          className="auth-input"
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          dir="ltr"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          disabled={disabled}
          data-testid={testId}
        />
        <button className="auth-password-toggle" type="button" onClick={onToggle} disabled={disabled} aria-label={t(visible ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور')} aria-pressed={visible}>
          {t(visible ? 'إخفاء' : 'إظهار')}
        </button>
      </div>
      {error && <span className="auth-field-error" id={`${id}-error`} role="alert">{toWesternDigits(t(error))}</span>}
    </div>
  );
}

function getViewContent(view: AuthView, session: AuthSession): { kicker: string; title: string; description: string; submitLabel: string } {
  const copy: Record<AuthView, { kicker: string; title: string; description: string; submitLabel: string }> = {
    welcome: { kicker: 'مساحتك تبدأ هنا', title: 'خلّ الصورة أوضح.', description: 'اختر طريقة الدخول اللي تناسبك. تقدر تبدأ كضيف، أو تنشئ حسابًا دائمًا.', submitLabel: '' },
    'sign-in': { kicker: 'أهلًا بعودتك', title: 'سجّل دخولك.', description: 'أدخل بيانات حسابك للمتابعة إلى مساحتك.', submitLabel: 'تسجيل الدخول' },
    'sign-up': { kicker: 'حساب جديد', title: 'مساحة دائمة لك.', description: 'أنشئ حسابًا ببريدك وكلمة مرور لتسجيل الدخول لاحقًا.', submitLabel: 'إنشاء الحساب' },
    'guest-email': { kicker: 'من ضيف إلى حساب', title: 'أضف بريدك.', description: 'أدخل بريدًا إلكترونيًا لبدء خطوة التحقق وربط الوصول بحساب دائم.', submitLabel: 'بدء التحقق من البريد' },
    'set-password': { kicker: 'الخطوة الأخيرة', title: 'اختر كلمة مرور.', description: 'بعد التحقق من البريد، عيّن كلمة مرور لحسابك.', submitLabel: 'تعيين كلمة المرور' },
    'password-reset': { kicker: 'استعادة الوصول', title: 'نسيت كلمة المرور؟', description: 'أدخل بريد حسابك لطلب تعليمات إعادة التعيين.', submitLabel: 'طلب إعادة التعيين' },
    'check-email': { kicker: 'تحقق من البريد', title: 'راجع بريدك.', description: 'تابع التعليمات التي تظهر لك لإكمال التحقق.', submitLabel: '' },
    account: { kicker: 'مساحتك الشخصية', title: session === 'visitor' ? 'مرحبًا بك.' : 'حسابك.', description: session === 'anonymous' ? 'أنت تستخدم أقدر؟ كضيف مؤقت.' : session === 'permanent' ? 'هذه تفاصيل الوصول إلى مساحتك.' : 'ابدأ بالطريقة المناسبة لك.', submitLabel: '' },
  };
  return copy[view];
}

