import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { assessNewInstallment, calculateMonthlyForecast, formatKwd, formatPercent, parseKwdToFils, FILS_PER_KWD, totalMonthlyExpenses, activeInstallmentsForMonth, currentMonthKey, RATING_BANDS, type RatingBand, type CurrentInstallment, type Expense, type InstallmentKind, type InstallmentOption } from '@/features/budget/model';
import { useBudgetSession } from '@/features/budget/BudgetSession';
import { useAuth } from '@/features/auth/AuthProvider';

const links = [
  ['/', 'الرئيسية'],
  ['/installments', 'أقساطي'],
  ['/new-installment', 'فحص قسط جديد'],
  ['/forecast', 'التوقع الشهري'],
  ['/what-if', 'مقارنة الخيارات'],
];
const kindLabels: Record<InstallmentKind, string> = {
  'personal-finance': 'تمويل شخصي', vehicle: 'مركبة', housing: 'سكن', card: 'بطاقة', other: 'أخرى',
};

const mobileLinks: Array<{ href: string; label: string; icon: 'home' | 'installments' | 'check' | 'forecast' }> = [
  { href: '/', label: 'الرئيسية', icon: 'home' },
  { href: '/installments', label: 'أقساطي', icon: 'installments' },
  { href: '/new-installment', label: 'فحص قسط', icon: 'check' },
  { href: '/forecast', label: 'التوقع', icon: 'forecast' },
];

function MobileNavIcon({ name }: { name: 'home' | 'installments' | 'check' | 'forecast' | 'more' }) {
  const paths = {
    home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
    installments: 'M3 6.5h18v12H3z M3 10h18 M7 15h4',
    check: 'M7 3h10v18H7z M9.5 7h5 M9.5 11h5 M9.5 15h2',
    forecast: 'M4 4v16h16 M7 15l4-4 3 2 5-6',
    more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  };
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function Shell({ children, title, kicker, showHeading = true }: { children: ReactNode; title: string; kicker: string; showHeading?: boolean }) {
  const [path] = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const auth = useAuth();
  const budget = useBudgetSession();
  const accountLabel = auth.user?.is_anonymous ? 'حساب الضيف' : 'حسابي';
  const sessionNotice = auth.user?.is_anonymous
    ? 'تُحفظ بياناتك تحت جلسة ضيف. قد تفقد الوصول إذا خرجت أو فُقدت الجلسة أو حُذفت بيانات المتصفح؛ إعادة تحميل الصفحة وحدها لا تعني حذف البيانات.'
    : 'تُحفظ بيانات ميزانيتك تحت حسابك ويمكن استعادتها بعد تسجيل الدخول من جهاز آخر.';
  return <main className="aqdar-page app-shell" dir="rtl" lang="ar">
    <div className="session-banner" role="status" data-testid="notice-session-only">
      <span className="session-indicator" aria-hidden="true" /> {sessionNotice}
    </div>
    <header className="page-shell app-topbar">
      <Link href="/" className="brand" aria-label="أقدر؟">
        <img className="brand-lockup" src="/brand-lockup.png" alt="" />
      </Link>
      <nav className="app-nav" aria-label="التنقل الرئيسي">{links.map(([href, label]) => <Link key={href} href={href} className={`nav-link ${path === href ? 'is-active' : ''}`} data-testid={`link-nav-${href === '/' ? 'home' : href.slice(1)}`}>{label}</Link>)}<Link href="/account" className={`nav-link ${path === '/account' ? 'is-active' : ''}`} data-testid="link-nav-account">{accountLabel}</Link></nav>
      <span className="top-note"><span className="top-note-dot" aria-hidden="true" /> مساحة مالية لك، وبس</span>
    </header>
    <nav className="mobile-bottom-nav" aria-label="التنقل الرئيسي">
      {mobileLinks.map(({ href, label, icon }) => <Link key={href} href={href} className={`mobile-nav-link ${path === href ? 'is-active' : ''}`} data-testid={`mobile-nav-${href === '/' ? 'home' : href.slice(1)}`}><MobileNavIcon name={icon} /><span>{label}</span></Link>)}
      <div className="mobile-more-wrap">
        <button type="button" className={`mobile-nav-link mobile-more-button ${moreOpen || path === '/what-if' || path === '/account' ? 'is-active' : ''}`} aria-expanded={moreOpen} aria-haspopup="menu" aria-controls="mobile-more-menu" onClick={() => setMoreOpen((open) => !open)} data-testid="button-mobile-more"><MobileNavIcon name="more" /><span>المزيد</span></button>
        <div className="mobile-more-menu" id="mobile-more-menu" role="menu" hidden={!moreOpen}>
          <Link href="/what-if" role="menuitem" className="mobile-more-item" onClick={() => setMoreOpen(false)} data-testid="mobile-nav-what-if">مقارنة الخيارات</Link>
          <Link href="/account" role="menuitem" className="mobile-more-item" onClick={() => setMoreOpen(false)} data-testid="mobile-nav-account">{accountLabel}</Link>
        </div>
      </div>
    </nav>
    {budget.saveError && <p className="page-shell form-error" role="alert" data-testid="text-budget-save-error">{budget.saveError}</p>}
    {showHeading && <section className="page-shell page-heading"><div className="section-kicker">{kicker}</div><h1>{title}</h1></section>}
    <div className="page-shell page-content">{children}</div>
    <footer className="page-shell footer"><span className="footer-brand">أقدر؟</span><span className="footer-note">مساحتك لفهم أهدى لفلوسك.</span><span>الكويت · الدينار الكويتي</span></footer>
  </main>;
}

function Money({ fils, testId }: { fils: number; testId?: string }) {
  return <span className="money" dir="rtl" data-testid={testId}>{latinizeDigits(formatKwd(fils))}</span>;
}

function latinizeDigits(value: string | number) {
  return String(value).replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

function installmentHorizon(date: string) {
  const today = new Date();
  const finalDate = new Date(`${date}T00:00:00`);
  if (!Number.isFinite(finalDate.getTime())) return '';
  const monthDifference = (finalDate.getFullYear() - today.getFullYear()) * 12 + finalDate.getMonth() - today.getMonth();
  if (monthDifference < 0) return 'انتهى';
  if (monthDifference === 0) return 'آخر دفعة هذا الشهر';
  const months = monthDifference + 1;
  const localizedMonths = new Intl.NumberFormat('ar-KW-u-nu-latn').format(months);
  if (months === 2) return 'شهران متبقيان';
  if (months <= 10) return `${localizedMonths} أشهر متبقية`;
  return `${localizedMonths} شهرًا متبقيًا`;
}

function MoneyInput({ label, value, onChange, testId, required = true, withSteppers = true, groupControls = false }: { label: string; value: string; onChange: (value: string) => void; testId: string; required?: boolean; withSteppers?: boolean; groupControls?: boolean }) {
  function adjustByFils(amount: number) {
    const currentFils = parseKwdToFils(value) ?? 0;
    const nextFils = Math.max(0, currentFils + amount);
    onChange((nextFils / FILS_PER_KWD).toFixed(3));
  }

  return <div className="field money-field">
    <label htmlFor={testId}>{label}</label>
    <div className={`money-input${withSteppers ? ' has-stepper' : ''}`}>
      {groupControls ? <>
        <div className="money-value-group">
          <input id={testId} inputMode="decimal" type="number" min="0" step="0.001" value={value} onChange={(event) => onChange(event.target.value)} required={required} data-testid={testId} />
          <b>د.ك</b>
        </div>
        {withSteppers && <div className="money-stepper-group">
          <button type="button" className="money-stepper-button" aria-label={`زيادة ${label} بمقدار 1.000 د.ك`} onClick={() => adjustByFils(FILS_PER_KWD)} data-testid={`${testId}-increment`}>+</button>
          <button type="button" className="money-stepper-button" aria-label={`تقليل ${label} بمقدار 1.000 د.ك`} onClick={() => adjustByFils(-FILS_PER_KWD)} data-testid={`${testId}-decrement`}>−</button>
        </div>}
      </> : <>
        {withSteppers && <button type="button" className="money-stepper-button" aria-label={`تقليل ${label} بمقدار 1.000 د.ك`} onClick={() => adjustByFils(-FILS_PER_KWD)} data-testid={`${testId}-decrement`}>−</button>}
        <input id={testId} inputMode="decimal" type="number" min="0" step="0.001" value={value} onChange={(event) => onChange(event.target.value)} required={required} data-testid={testId} />
        {withSteppers && <button type="button" className="money-stepper-button" aria-label={`زيادة ${label} بمقدار 1.000 د.ك`} onClick={() => adjustByFils(FILS_PER_KWD)} data-testid={`${testId}-increment`}>+</button>}
        <b>د.ك</b>
      </>}
    </div>
  </div>;
}

function InlineDeleteConfirmation({ label, confirmTestId, cancelTestId, onConfirm, onCancel }: { label: string; confirmTestId: string; cancelTestId: string; onConfirm: () => void; onCancel: () => void }) {
  return <div className="delete-confirmation" role="group" aria-label={`تأكيد إزالة ${label}`}>
    <span>هل تريد إزالة «{label}»؟</span>
    <div className="row-actions">
      <button type="button" className="button-quiet" onClick={onCancel} data-testid={cancelTestId}>إلغاء</button>
      <button type="button" className="button-quiet danger-confirm" onClick={onConfirm} data-testid={confirmTestId}>تأكيد الإزالة</button>
    </div>
  </div>;
}

export function HomePage() {
  const budget = useBudgetSession();
  const [salaryText, setSalaryText] = useState(budget.monthlySalaryFils === null ? '' : String(budget.monthlySalaryFils / 1000));
  const [expenseName, setExpenseName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [editing, setEditing] = useState<Expense | null>(null);
  const [salaryError, setSalaryError] = useState('');
  const [expenseError, setExpenseError] = useState('');
  const [salarySaved, setSalarySaved] = useState(false);
  const [expenseSaved, setExpenseSaved] = useState(false);
  const [deleteExpenseId, setDeleteExpenseId] = useState<string | null>(null);
  const expensesTotal = totalMonthlyExpenses(budget.expenses);
  const currentTotal = activeInstallmentsForMonth(budget.installments, currentMonthKey());
  const remaining = (budget.monthlySalaryFils ?? 0) - expensesTotal - currentTotal;
  async function saveExpense(event: FormEvent) {
    event.preventDefault();
    const amount = parseKwdToFils(expenseAmount);
    if (!expenseName.trim() || amount === null || amount <= 0) { setExpenseError('أدخل اسم المصروف ومبلغًا أكبر من صفر.'); return; }
    try {
      await budget.saveExpense({ id: editing?.id, name: expenseName.trim(), monthlyAmountFils: amount });
    } catch {
      setExpenseError('تعذر حفظ المصروف. تحقق من الاتصال ثم حاول مرة أخرى.');
      setExpenseSaved(false);
      return;
    }
    setExpenseName(''); setExpenseAmount(''); setEditing(null); setExpenseError('');
    setExpenseSaved(true);
  }
  async function saveSalary(event: FormEvent) {
    event.preventDefault();
    const amount = parseKwdToFils(salaryText);
    if (amount === null || amount <= 0) {
      setSalaryError('أدخل راتبًا صحيحًا أكبر من صفر حتى يمكن حساب النسبة.');
      setSalarySaved(false);
      return;
    }
    try {
      await budget.setMonthlySalary(amount);
      setSalaryError('');
      setSalarySaved(true);
    } catch {
      setSalaryError('تعذر حفظ الراتب. تحقق من الاتصال ثم حاول مرة أخرى.');
      setSalarySaved(false);
    }
  }
  function editExpense(item: Expense) { setEditing(item); setExpenseSaved(false); setExpenseName(item.name); setExpenseAmount(String(item.monthlyAmountFils / 1000)); }
  return <Shell title="راتبك له أكثر من وجه." kicker="صورة الشهر · ٠١" showHeading={false}>
    {budget.monthlySalaryFils !== null && <section className="summary-strip" aria-label="ملخص الوضع المالي">
      <div className="summary-remaining"><span className="summary-label">المتبقي الفعلي</span><strong data-testid="text-summary-remaining"><Money fils={remaining} /></strong></div>
      <div><span className="summary-label">الدخل الشهري</span><strong data-testid="text-summary-salary"><Money fils={budget.monthlySalaryFils} /></strong></div>
      <div><span className="summary-label">المصاريف الأساسية</span><strong data-testid="text-summary-expenses">{budget.expenses.length ? <Money fils={expensesTotal} /> : 'لم تُضف بعد'}</strong></div>
      <div><span className="summary-label">الالتزامات الحالية</span><strong data-testid="text-summary-commitments">{budget.installments.length ? <Money fils={currentTotal} /> : 'لم تُضف بعد'}</strong></div>
    </section>}
    {budget.monthlySalaryFils !== null && <Link className="main-cta home-primary-cta" href="/new-installment" data-testid="link-check-new-installment"><span>افحص قسط جديد</span><span className="cta-arrow" aria-hidden="true">←</span></Link>}
    <section className={`workspace-grid home-setup ${budget.monthlySalaryFils === null ? 'step-salary' : budget.expenses.length === 0 ? 'step-expenses' : 'step-commitments'}`} id="budget-inputs">
      <div className={`panel salary-panel ${budget.monthlySalaryFils === null ? 'is-first-step' : ''}`}><div className="panel-heading"><span className="panel-index">الدخل</span><h2>الدخل الشهري</h2><p>المبلغ اللي ينزل لك بالشهر بعد الاستقطاعات الثابتة.</p></div>
        <form className="inline-form" noValidate onSubmit={saveSalary}>
          <MoneyInput label="الراتب الشهري" value={salaryText} onChange={(value) => { setSalaryText(value); setSalaryError(''); setSalarySaved(false); }} testId="input-monthly-salary" withSteppers groupControls />
          <button className="button-primary" type="submit" disabled={budget.saving} data-testid="button-save-salary">حفظ الراتب</button>
        </form>
        {salaryError && <p className="form-error" role="alert" data-testid="text-salary-error">{salaryError}</p>}
        {salarySaved && <p className="form-success" role="status" data-testid="status-salary-saved">تم حفظ الراتب في حسابك.</p>}
      </div>
      {budget.monthlySalaryFils !== null && <div className="panel expenses-panel"><div className="panel-heading"><span className="panel-index">المصاريف</span><h2>مصاريفك الأساسية</h2><p>أضف المصاريف الشهرية الضرورية واحسبها ضمن الصورة.</p></div>
        <form className="expense-form" onSubmit={saveExpense}>
          <label className="field expense-name-field"><span>اسم المصروف</span><input value={expenseName} onChange={(event) => { setExpenseName(event.target.value); setExpenseError(''); setExpenseSaved(false); }} placeholder="مثال: السكن" data-testid="input-expense-name" /></label>
          <MoneyInput label="المبلغ الشهري" value={expenseAmount} onChange={(value) => { setExpenseAmount(value); setExpenseError(''); setExpenseSaved(false); }} testId="input-expense-amount" withSteppers groupControls />
          <button className="button-primary" type="submit" disabled={budget.saving} data-testid="button-save-expense">{editing ? 'حفظ التعديل' : 'إضافة مصروف'}</button>
          {editing && <button className="button-quiet" type="button" onClick={() => { setEditing(null); setExpenseName(''); setExpenseAmount(''); }} data-testid="button-cancel-expense">إلغاء</button>}
        </form>
        {expenseError && <p className="form-error" role="alert" data-testid="text-form-error">{expenseError}</p>}
        {expenseSaved && <p className="form-success" role="status" data-testid="status-expense-saved">تم حفظ تغييرات المصروف في حسابك.</p>}
        <div className="item-list">{budget.expenses.length === 0 ? <div className="empty-state"><span className="empty-mark">—</span><p>ما أضفت مصاريف للحين.</p><small>أضف أول مصروف عشان يبان المتبقي بشكل أدق.</small></div> : budget.expenses.map((item) => <div className="item-entry" key={item.id}><article className="list-row" data-testid={`row-expense-${item.id}`}><div><strong>{item.name}</strong><span><Money fils={item.monthlyAmountFils} /></span></div><div className="row-actions"><button type="button" className="text-button" onClick={() => editExpense(item)} data-testid={`button-edit-expense-${item.id}`}>تعديل</button><button type="button" className="text-button danger-text" onClick={() => setDeleteExpenseId(item.id)} data-testid={`button-remove-expense-${item.id}`}>إزالة</button></div></article>{deleteExpenseId === item.id && <InlineDeleteConfirmation label={item.name} confirmTestId={`button-confirm-remove-expense-${item.id}`} cancelTestId={`button-cancel-remove-expense-${item.id}`} onCancel={() => setDeleteExpenseId(null)} onConfirm={async () => { try { await budget.removeExpense(item.id); setDeleteExpenseId(null); setExpenseSaved(false); if (editing?.id === item.id) { setEditing(null); setExpenseName(''); setExpenseAmount(''); } } catch { setExpenseError('تعذر إزالة المصروف من الحساب. حاول مرة أخرى.'); } }} />}</div>)}</div>
      </div>}
      {budget.monthlySalaryFils !== null && budget.expenses.length > 0 && <div className="panel commitments-teaser"><span className="panel-index">التزاماتك</span><h2>تذكّر التزاماتك</h2><p>الأقساط والدفعات القائمة تغيّر المتاح لك كل شهر.</p><Link className="text-link" href="/installments" data-testid="link-manage-installments">إدارة الالتزامات <span aria-hidden="true">←</span></Link></div>}
       <aside className="quiet-note"><span className="quiet-note-label">للتوعية فقط</span> «أقدر؟» للتوعية وفهم الصورة المالية الشخصية فقط. لا يقدّم توصية ائتمانية، ولا يضمن قبول طلب أو نتيجة مالية.</aside>
    </section>
     {budget.monthlySalaryFils === null && <section className="intro-band home-marketing"><div className="page-shell intro-inner"><div><div className="section-kicker">فهم أوضح</div><h2>راتبك له أكثر من وجه. خلّك عارفهم.</h2></div><div><p>أول راتب يفتح لك أبواب وايد. «أقدر؟» يساعدك تشوف مصاريفك والتزاماتك مثل ما هي، عشان تكون قراراتك أقرب لواقعك.</p><p className="home-marketing-support">ابدأ بالأرقام اللي تعرفها. ما في حكم ولا وعد بنتيجة، بس مساحة أوضح لميزانيتك.</p></div></div></section>}
    <section className="page-shell start-section"><div className="start-heading"><div><div className="section-kicker">ابدأ من مكانك</div><h2>خلّها واضحة، مو معقّدة.</h2></div><p>فهم وضعك يبدأ من تفاصيل تعرفها أصلًا. خذها وحدة وحدة، وعلى راحتك.</p></div>
      <div className="guide-row"><article className="guide-item"><span className="guide-number">01 · الداخل</span><span className="guide-mark" aria-hidden="true">＋</span><h3>اعرف دخلك</h3><p>ابدأ بالمبلغ اللي ينزل لك بالشهر، بعد أي استقطاعات ثابتة.</p></article><article className="guide-item"><span className="guide-number">02 · الخارج</span><span className="guide-mark" aria-hidden="true">−</span><h3>لاحظ مصاريفك</h3><p>سجّل المصاريف الأساسية اللي تتكرر كل شهر، عشان تدخل في حساب المتبقي.</p></article><article className="guide-item"><span className="guide-number">03 · الالتزامات</span><span className="guide-mark" aria-hidden="true">＝</span><h3>تذكّر التزاماتك</h3><p>حط الأقساط والدفعات القائمة في بالك، قبل أي قرار مالي جديد.</p></article></div>
    </section>
  </Shell>;
}

export function InstallmentsPage() {
  const budget = useBudgetSession();
  const [editing, setEditing] = useState<CurrentInstallment | null>(null);
  const [name, setName] = useState(''); const [kind, setKind] = useState<InstallmentKind>('personal-finance');
  const [amount, setAmount] = useState(''); const [date, setDate] = useState(''); const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [deleteInstallmentId, setDeleteInstallmentId] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault(); const fils = parseKwdToFils(amount);
    if (!name.trim() || fils === null || fils <= 0 || !date) { setError('أكمل الاسم، وأدخل مبلغًا أكبر من صفر وتاريخ الدفعة الأخيرة.'); setSaved(false); return; }
    try {
      await budget.saveInstallment({ id: editing?.id, name: name.trim(), kind, monthlyAmountFils: fils, finalPaymentDate: date });
    } catch {
      setError('تعذر حفظ الالتزام في الحساب. تحقق من الاتصال ثم حاول مرة أخرى.');
      setSaved(false);
      return;
    }
    setName(''); setKind('personal-finance'); setAmount(''); setDate(''); setEditing(null); setError('');
    setSaved(true);
  }
  function beginEdit(item: CurrentInstallment) { setEditing(item); setSaved(false); setName(item.name); setKind(item.kind); setAmount(String(item.monthlyAmountFils / 1000)); setDate(item.finalPaymentDate); }
  return <Shell title="التزاماتك، شهر بشهر." kicker="الأقساط والالتزامات">
    <div className="workspace-grid installments-layout">
      <section className="panel"><div className="panel-heading"><span className="panel-index">التزامات حالية · د.ك</span><h2>أضف التزامًا قائمًا</h2><p>تاريخ آخر دفعة مهم؛ بعد شهر انتهائه لن يدخل في التوقعات.</p></div>
        <form className="stack-form" onSubmit={submit}>
          <label className="field"><span>اسم الالتزام</span><input value={name} onChange={(e) => { setName(e.target.value); setError(''); setSaved(false); }} placeholder="مثال: تمويل السيارة" data-testid="input-installment-name" required /></label>
          <label className="field"><span>نوع الالتزام</span><select value={kind} onChange={(e) => { setKind(e.target.value as InstallmentKind); setSaved(false); }} data-testid="select-installment-kind">{Object.entries(kindLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <MoneyInput label="المبلغ الشهري" value={amount} onChange={(value) => { setAmount(value); setError(''); setSaved(false); }} testId="input-installment-amount" />
          <label className="field"><span>تاريخ الدفعة الأخيرة</span><input className="final-date-input" type="date" lang="en-GB" dir="ltr" value={date} onChange={(e) => { setDate(e.target.value); setError(''); setSaved(false); }} data-testid="input-installment-final-date" required /><small className="field-hint">اختر التاريخ من التقويم. يستمر احتساب القسط حتى شهر هذا التاريخ.</small></label>
          {error && <p className="form-error" role="alert" data-testid="text-installment-error">{error}</p>}
          <div className="form-actions"><button type="submit" className="button-primary" disabled={budget.saving} data-testid="button-save-installment">{editing ? 'حفظ التعديل' : 'إضافة الالتزام'}</button>{editing && <button type="button" className="button-quiet" onClick={() => { setEditing(null); setName(''); setAmount(''); setDate(''); setSaved(false); }} data-testid="button-cancel-installment">إلغاء</button>}</div>
            {saved && <p className="form-success" role="status" data-testid="status-installment-saved">تم حفظ الالتزام في حسابك.</p>}
        </form>
      </section>
      <section className="panel list-panel"><div className="panel-heading"><span className="panel-index">{String(budget.installments.length).padStart(2, '0')} التزامات</span><h2>التزاماتك الحالية</h2><p>الدفعة الشهرية مستمرة حتى شهر تاريخ الدفعة الأخيرة.</p></div>
            {budget.installments.length === 0 ? <div className="empty-state"><span className="empty-mark" aria-hidden="true">＋</span><p>ما عندك التزامات مضافة.</p></div> : <div className="item-list">{budget.installments.map((item) => <div className="item-entry installment-entry" key={item.id}><article className="list-row commitment-row" data-testid={`row-installment-${item.id}`}><div><strong>{item.name}</strong><span>{kindLabels[item.kind]} · {installmentHorizon(item.finalPaymentDate)} · آخر دفعة {new Intl.DateTimeFormat('ar-KW-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${item.finalPaymentDate}T00:00:00`))}</span></div><div className="row-amount"><Money fils={item.monthlyAmountFils} /><div className="row-actions"><button className="text-button" onClick={() => beginEdit(item)} type="button" data-testid={`button-edit-installment-${item.id}`}>تعديل</button><button className="text-button danger-text" onClick={() => setDeleteInstallmentId(item.id)} type="button" data-testid={`button-remove-installment-${item.id}`}>إزالة</button></div></div></article>{deleteInstallmentId === item.id && <InlineDeleteConfirmation label={item.name} confirmTestId={`button-confirm-remove-installment-${item.id}`} cancelTestId={`button-cancel-remove-installment-${item.id}`} onCancel={() => setDeleteInstallmentId(null)} onConfirm={async () => { try { await budget.removeInstallment(item.id); setDeleteInstallmentId(null); setSaved(false); if (editing?.id === item.id) { setEditing(null); setName(''); setAmount(''); setDate(''); } } catch { setError('تعذر إزالة الالتزام من الحساب. حاول مرة أخرى.'); } }} />}</div>)}</div>}
      </section>
    </div>
  </Shell>;
}

const reasonCopy: Record<string, string> = {
  salary_missing: 'أضف راتبك الشهري أولًا حتى تظهر قراءة الميزانية.',
  salary_invalid: 'الراتب المسجل صفر؛ أدخل راتبًا أكبر من صفر لحساب النسبة.',
  expenses_exceed_salary: 'مجموع المصاريف الأساسية أعلى من الراتب المسجل.',
  current_commitments_exceed_income: 'المصاريف والالتزامات الحالية تتجاوز الدخل المسجل.',
  new_installment_exceeds_remaining: 'القسط المقترح أعلى من المتبقي قبل القسط الجديد.',
  remaining_positive: 'بعد طرح القسط المقترح، يبقى رصيد موجب من الراتب.',
  remaining_non_positive: 'القسط المقترح يترك رصيدًا صفريًا أو سالبًا بعد المصاريف والالتزامات.',
};
export function NewInstallmentPage() {
  const budget = useBudgetSession();
  const [amount, setAmount] = useState(budget.newInstallment ? String(budget.newInstallment.monthlyAmountFils / 1000) : '');
  const [term, setTerm] = useState(budget.newInstallment ? String(budget.newInstallment.termMonths) : '');
  const [option, setOption] = useState<InstallmentOption | null>(budget.newInstallment);
  const [error, setError] = useState('');
  const [calculated, setCalculated] = useState(Boolean(budget.newInstallment));
  const resultRef = useRef<HTMLElement>(null);
  const shouldRevealResult = useRef(false);
  const assessment = option ? assessNewInstallment(budget, option) : null;
  useEffect(() => {
    if (shouldRevealResult.current && option && window.matchMedia('(max-width: 700px)').matches) {
      shouldRevealResult.current = false;
      resultRef.current?.focus({ preventScroll: true });
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (shouldRevealResult.current) {
      shouldRevealResult.current = false;
    }
  }, [option]);
  async function submit(event: FormEvent) {
    event.preventDefault(); const fils = parseKwdToFils(amount); const months = Number(term);
    if (fils === null || fils <= 0 || !Number.isInteger(months) || months < 1 || months > 600) { setError('أدخل قسطًا أكبر من صفر ومدة صحيحة من شهر إلى 600 شهر.'); setCalculated(false); return; }
    const next = { monthlyAmountFils: fils, termMonths: months };
    try {
      await budget.setNewInstallment(next);
    } catch {
      setError('تعذر حفظ بيانات القسط. تحقق من الاتصال ثم حاول مرة أخرى.');
      setCalculated(false);
      return;
    }
    shouldRevealResult.current = true;
    setOption(next); setError(''); setCalculated(true);
  }
  return <Shell title="جرّب القسط على أرقامك." kicker="تقييم القسط المقترح">
    <div className="workspace-grid calculation-layout"><section className="panel"><div className="panel-heading"><span className="panel-index">ابدأ بالمبلغ والمدة</span><h2>تفاصيل القسط المقترح</h2><p>أدخل القسط الشهري والمدة بالأشهر لعرض الحساب كما هو.</p></div>
      <form className="stack-form" onSubmit={submit}><MoneyInput label="القسط الشهري" value={amount} onChange={(value) => { setAmount(value); setError(''); setCalculated(false); }} testId="input-new-payment" /><label className="field"><span>مدة القسط بالأشهر</span><input inputMode="decimal" type="number" min="1" max="600" step="1" value={term} onChange={(e) => { setTerm(e.target.value); setError(''); setCalculated(false); }} data-testid="input-new-term" required /></label>{error && <p className="form-error" role="alert" data-testid="text-new-installment-error">{error}</p>}<button className="button-primary" type="submit" disabled={budget.saving} data-testid="button-calculate-installment">{option ? 'أعد الحساب' : 'احسب الأثر'}</button>{option && !calculated && <p className="field-hint" role="status" data-testid="status-result-outdated">غيّرت المدخلات؛ أعد الحساب لتحديث النتيجة.</p>}{calculated && <p className="form-success" role="status" data-testid="status-installment-calculated">تم تحديث الحساب بالأرقام المدخلة.</p>}</form>
    </section>
    <section className="panel calculation-panel" ref={resultRef} tabIndex={-1} aria-label="نتيجة حساب القسط"><div className="panel-heading"><span className="panel-index">قراءة توعوية</span><h2>الحساب والأسباب</h2><p>مؤشر توعوي قابل للمراجعة، وليس حدًا رسميًا أو موافقة ائتمانية.</p></div>
      {option && !calculated ? <p className="field-hint result-outdated" role="status">هذه آخر نتيجة محسوبة؛ أعد الحساب بعد تعديل المدخلات.</p> : !option ? <div className="empty-state"><span className="empty-mark">—</span><p>أدخل تفاصيل الخيار لعرض الحساب.</p><small>النتيجة تعتمد على البيانات التي أدخلتها في هذه الجلسة.</small></div> : <>{budget.monthlySalaryFils === null || budget.monthlySalaryFils <= 0 ? <div className="reason-block" role="status" data-testid="status-rating-correction"><h3>لا يمكن حساب النسبة بعد</h3><p>{budget.monthlySalaryFils === null ? reasonCopy.salary_missing : reasonCopy.salary_invalid}</p><Link href="/" className="text-link" data-testid="link-rating-correction">تعديل الراتب ←</Link></div> : <><div className={`rating-summary ${assessment?.rating ? RATING_BANDS[assessment.rating].className : ''}`} data-testid="status-new-rating"><RatingBadge rating={assessment?.rating ?? null} testId={`badge-new-rating-${assessment?.rating ?? 'unavailable'}`} /><strong className="rating-remaining-amount">{assessment?.metrics ? <Money fils={assessment.metrics.remainingAfterNewInstallmentFils} /> : '—'}</strong><span className="rating-explanation-line">{assessment?.rating ? RATING_BANDS[assessment.rating].explanation : 'مؤشر توعوي قابل للمراجعة.'}</span><span>المتبقي بعد هذا القسط</span><strong className="rating-remaining-percent">{assessment?.metrics ? `${latinizeDigits(formatPercent(assessment.metrics.remainingPercent))}٪` : '—'}</strong></div><div className="metrics-list">
        {assessment?.metrics && <><Metric label="الدخل الشهري" value={assessment.metrics.monthlySalaryFils} /><Metric label="المصاريف الشهرية" value={assessment.metrics.monthlyExpensesFils} /><Metric label="الالتزامات الحالية" value={assessment.metrics.currentInstallmentsFils} /><Metric label="المتبقي قبل القسط" value={assessment.metrics.remainingBeforeNewInstallmentFils} /><Metric label="القسط المقترح" value={assessment.metrics.proposedInstallmentFils} /><Metric label="المتبقي بعد القسط" value={assessment.metrics.remainingAfterNewInstallmentFils} /><div className="metric-row"><span>المدة</span><strong>{latinizeDigits(assessment.metrics.termMonths)} شهر</strong></div><div className="metric-row"><span>نتيجة التقييم</span><strong data-testid="text-rating-result">{assessment.rating ? RATING_BANDS[assessment.rating].label : 'غير متاح'}</strong></div></>}
      </div>{assessment?.metrics && <div className="remaining-timeline" aria-label="المتبقي شهرًا بعد شهر"><h3>المتبقي شهرًا بعد شهر</h3><div className="remaining-timeline-track">{calculateMonthlyForecast(budget, option).map((row) => <div className="remaining-month" key={row.month} data-testid={`visual-new-installment-${row.month}`}><span className="remaining-month-label">{latinizeDigits(row.monthLabel)}</span><div className={`remaining-bar ${row.rating ? `rating-${row.rating}` : ''}`}><span style={{ width: `${Math.max(0, Math.min(100, row.remainingPercent ?? 0))}%` }} /></div><strong><Money fils={row.remainingFils ?? 0} /></strong></div>)}</div></div>}<div className="reason-block"><h3>ليش ظهرت هالقراءة؟</h3>{assessment?.rating && <p>{RATING_BANDS[assessment.rating].explanation}</p>}{assessment?.reasons.map((reason) => <p key={reason} data-testid={`text-reason-${reason}`}>{reasonCopy[reason]}</p>)}<p>أثر القسط: يطرح <Money fils={option.monthlyAmountFils} /> شهريًا لمدة {latinizeDigits(option.termMonths)} شهر من المتبقي قبل القسط.</p></div><p className="rating-disclaimer">مؤشر توعوي للمقارنة الشخصية فقط، وليس حدًا رسميًا أو توصية ائتمانية.</p></>}</>}
    </section></div>
  </Shell>;
}
function Metric({ label, value, text }: { label: string; value: number; text?: string }) { return <div className="metric-row"><span>{label}</span><strong>{text ?? <Money fils={value} />}</strong></div>; }
function RatingBadge({ rating, testId }: { rating: RatingBand | null; testId?: string }) { return rating ? <span className={`rating-badge ${RATING_BANDS[rating].className}`} data-testid={testId ?? `badge-rating-${rating}`}>{RATING_BANDS[rating].label}</span> : <span className="rating-badge" data-testid={testId ?? 'badge-rating-unavailable'}>غير متاح</span>; }

export function ForecastPage() {
  const budget = useBudgetSession();
  const option = budget.newInstallment;
  const rows = option ? calculateMonthlyForecast(budget, option) : [];
  return <Shell title="شوف الشهر اللي بعده." kicker="توقع الدخل المتبقي" showHeading={false}>
    <section className="panel forecast-panel">
      <div className="panel-heading"><span className="panel-index">شهرًا بعد شهر</span><h2>المتبقي مع الخيار الجديد</h2><p>تُحتسب الالتزامات القائمة في شهر الدفعة الأخيرة، ثم تنتهي بعدها.</p></div>
      {!option ? <div className="empty-state"><span className="empty-mark">—</span><p>ما في قسط جديد مدخل للتوقع.</p><small>أدخل مبلغًا ومدة في صفحة القسط الجديد أولًا.</small><Link href="/new-installment" className="text-link" data-testid="link-forecast-new-option">إدخال قسط جديد ←</Link></div>
        : budget.monthlySalaryFils === null || budget.monthlySalaryFils <= 0
          ? <div className="empty-state" role="status" data-testid="status-forecast-salary">{budget.monthlySalaryFils === null ? 'أدخل راتبك في الصفحة الرئيسية حتى يظهر المتبقي.' : 'الراتب المسجل صفر؛ أدخل راتبًا أكبر من صفر لحساب النسبة.'}<Link href="/" className="text-link" data-testid="link-forecast-home">تعديل الراتب ←</Link></div>
          : <div className="forecast-table-wrap"><ForecastTable rows={rows} /><ForecastCards rows={rows} /><p className="rating-disclaimer">المؤشرات توعوية للمقارنة الشخصية فقط، وليست حدودًا رسمية أو توصية ائتمانية.</p></div>}
    </section>
  </Shell>;
}

type ForecastRow = ReturnType<typeof calculateMonthlyForecast>[number];

function ForecastTable({ rows }: { rows: ForecastRow[] }) {
  return <table className="data-table"><thead><tr><th>الشهر</th><th>الالتزامات الحالية</th><th>القسط الجديد</th><th>الدخل المتبقي</th><th>النسبة</th><th>المؤشر والتفسير</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.month} data-testid={`row-forecast-${row.month}`}><th>{latinizeDigits(row.monthLabel)}</th><td><Money fils={row.currentInstallmentsFils} /></td><td><Money fils={row.proposedInstallmentFils} /></td><td className="forecast-remaining"><Money fils={row.remainingFils ?? 0} testId={`text-forecast-remaining-${row.month}`} /></td><td data-testid={`text-forecast-percent-${row.month}`}>{row.remainingPercent === null ? 'غير متاح' : `${latinizeDigits(formatPercent(row.remainingPercent))}٪`}</td><td><RatingBadge rating={row.rating} testId={`badge-forecast-table-${row.month}`} />{row.rating && <small className="rating-explanation">{RATING_BANDS[row.rating].explanation}</small>}</td></tr>)}</tbody>
  </table>;
}

function ForecastCards({ rows }: { rows: ForecastRow[] }) {
  return <div className="forecast-cards">{rows.map((row) => <article className="forecast-card" key={`card-${row.month}`} data-testid={`card-forecast-${row.month}`}>
    <h3>{latinizeDigits(row.monthLabel)}</h3>
    <div><span>الالتزامات الحالية</span><strong><Money fils={row.currentInstallmentsFils} /></strong></div>
    <div><span>القسط الجديد</span><strong><Money fils={row.proposedInstallmentFils} /></strong></div>
    <div className="forecast-card-remaining"><span>الدخل المتبقي</span><strong><Money fils={row.remainingFils ?? 0} testId={`text-forecast-card-remaining-${row.month}`} /></strong></div>
    <div><span>النسبة المتبقية</span><strong data-testid={`text-forecast-card-percent-${row.month}`}>{row.remainingPercent === null ? 'غير متاح' : `${latinizeDigits(formatPercent(row.remainingPercent))}٪`}</strong></div>
    <div className="forecast-card-rating"><span>المؤشر</span><RatingBadge rating={row.rating} testId={`badge-forecast-card-${row.month}`} /></div>
    {row.rating && <small className="rating-explanation">{RATING_BANDS[row.rating].explanation}</small>}
  </article>)}</div>;
}

export function WhatIfPage() {
  const budget = useBudgetSession();
  const [editingId, setEditingId] = useState<string | undefined>();
  const [name, setName] = useState(''); const [amount, setAmount] = useState(''); const [term, setTerm] = useState(''); const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [deleteOptionId, setDeleteOptionId] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault(); const fils = parseKwdToFils(amount); const months = Number(term);
    if (!name.trim() || fils === null || fils <= 0 || !Number.isInteger(months) || months < 1 || months > 600) { setError('أدخل اسم الخيار وقسطًا أكبر من صفر ومدة صحيحة من شهر إلى 600 شهر.'); setSaved(false); return; }
    try {
      await budget.saveWhatIfOption({ id: editingId, name: name.trim(), monthlyAmountFils: fils, termMonths: months });
    } catch {
      setError('تعذر حفظ خيار المقارنة. تحقق من الاتصال ثم حاول مرة أخرى.');
      setSaved(false);
      return;
    }
    setEditingId(undefined); setName(''); setAmount(''); setTerm(''); setError('');
    setSaved(true);
  }
  function edit(id: string) { const item = budget.whatIfOptions.find((candidate) => candidate.id === id); if (!item) return; setEditingId(id); setSaved(false); setName(item.name); setAmount(String(item.monthlyAmountFils / 1000)); setTerm(String(item.termMonths)); }
  return <Shell title="قارن الخيارات على نفس الميزانية." kicker="مقارنة الخيارات" showHeading={false}>
    <div className="workspace-grid whatif-layout"><section className="panel"><div className="panel-heading"><span className="panel-index">إضافة خيار</span><h2>خيار للمقارنة</h2><p>أضف خيارين أو أكثر لمقارنة أثر أقساطهم على الميزانية نفسها.</p></div>
      <form className="stack-form" onSubmit={submit}><label className="field"><span>اسم الخيار</span><input value={name} onChange={(e) => { setName(e.target.value); setError(''); setSaved(false); }} placeholder="مثال: خيار أ" data-testid="input-whatif-name" required /></label><MoneyInput label="القسط الشهري" value={amount} onChange={(value) => { setAmount(value); setError(''); setSaved(false); }} testId="input-whatif-payment" /><label className="field"><span>المدة بالأشهر</span><input inputMode="decimal" type="number" min="1" max="600" step="1" value={term} onChange={(e) => { setTerm(e.target.value); setError(''); setSaved(false); }} data-testid="input-whatif-term" required /></label>{error && <p className="form-error" role="alert" data-testid="text-whatif-error">{error}</p>}<div className="form-actions"><button className="button-primary" type="submit" disabled={budget.saving} data-testid="button-save-whatif">{editingId ? 'حفظ التعديل' : 'إضافة خيار'}</button>{editingId && <button className="button-quiet" type="button" onClick={() => { setEditingId(undefined); setName(''); setAmount(''); setTerm(''); setSaved(false); }} data-testid="button-cancel-whatif">إلغاء</button>}</div>{saved && <p className="form-success" role="status" data-testid="status-whatif-saved">تم حفظ الخيار في حسابك.</p>}</form>
    </section><section className="panel whatif-results"><div className="panel-heading"><span className="panel-index">على الميزانية نفسها</span><h2>الخيارات المسجلة</h2><p>المتبقي يحسب من الدخل والمصاريف والالتزامات الحالية ثم يطرح القسط.</p></div>
      {budget.whatIfOptions.length === 0 ? <div className="empty-state"><span className="empty-mark">—</span><p>أضف خيارين على الأقل لتبدأ المقارنة.</p><small>كل خيار يبقى مستقلًا عن خيار القسط المحفوظ للتوقع.</small></div> : <>{budget.whatIfOptions.length === 1 && <p className="comparison-hint" role="status" data-testid="text-whatif-add-another">أضف خيارًا ثانيًا لتظهر المقارنة بين أكثر من احتمال.</p>}<div className="option-grid">{budget.whatIfOptions.map((option) => {
        const result = assessNewInstallment(budget, option);
        const metrics = result.metrics;
        const forecast = calculateMonthlyForecast(budget, option);
        const finalMonth = forecast.at(-1);
        const totalInstallmentsFils = option.monthlyAmountFils * option.termMonths;
        return <article className="option-card" key={option.id} data-testid={`card-whatif-${option.id}`}><div className="option-title"><span>{option.name}</span><span>{latinizeDigits(option.termMonths)} شهر</span></div><div className="option-payment"><span>القسط الشهري</span><strong><Money fils={option.monthlyAmountFils} /></strong></div>
          <div className="option-payment"><span>مجموع الأقساط خلال المدة</span><strong data-testid={`text-whatif-total-${option.id}`}><Money fils={totalInstallmentsFils} /></strong></div>
          {budget.monthlySalaryFils === null || budget.monthlySalaryFils <= 0 ? <p className="option-correction" data-testid={`text-whatif-correction-${option.id}`}>{budget.monthlySalaryFils === null ? 'أدخل راتبك لحساب النسبة.' : 'الراتب صفر؛ صححه لحساب النسبة.'}</p> : <>
            <div className="option-rating"><RatingBadge rating={result.rating} testId={`badge-whatif-${option.id}`} /><strong data-testid={`text-whatif-percent-${option.id}`}>{metrics ? `${latinizeDigits(formatPercent(metrics.remainingPercent))}٪` : '—'}</strong></div>
            <div className="option-payment"><span>المتبقي بعد القسط</span><strong data-testid={`text-whatif-remaining-${option.id}`}>{metrics ? <Money fils={metrics.remainingAfterNewInstallmentFils} /> : '—'}</strong></div>
            {result.rating && <p className="option-explanation" data-testid={`text-whatif-reason-${option.id}`}>{RATING_BANDS[result.rating].explanation} أثر الخيار: يُطرح القسط شهريًا لمدة {latinizeDigits(option.termMonths)} شهرًا.</p>}
            {finalMonth && <div className="option-final-month"><span>المتبقي في الشهر الأخير</span><strong><Money fils={finalMonth.remainingFils ?? 0} /></strong><RatingBadge rating={finalMonth.rating} testId={`badge-whatif-final-${option.id}`} />{finalMonth.rating && <small className="rating-explanation">{RATING_BANDS[finalMonth.rating].explanation}</small>}</div>}
          </>}
          <div className="row-actions"><button type="button" className="text-button" onClick={() => edit(option.id)} data-testid={`button-edit-whatif-${option.id}`}>تعديل</button><button type="button" className="text-button danger-text" onClick={() => setDeleteOptionId(option.id)} data-testid={`button-remove-whatif-${option.id}`}>إزالة</button></div>{deleteOptionId === option.id && <InlineDeleteConfirmation label={option.name} confirmTestId={`button-confirm-remove-whatif-${option.id}`} cancelTestId={`button-cancel-remove-whatif-${option.id}`} onCancel={() => setDeleteOptionId(null)} onConfirm={async () => { try { await budget.removeWhatIfOption(option.id); setDeleteOptionId(null); setSaved(false); if (editingId === option.id) { setEditingId(undefined); setName(''); setAmount(''); setTerm(''); } } catch { setError('تعذر إزالة الخيار من الحساب. حاول مرة أخرى.'); } }} />}</article>;
      })}</div></>}
    </section></div>
  </Shell>;
}
