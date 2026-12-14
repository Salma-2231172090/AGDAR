import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { assessNewInstallment, calculateMonthlyForecast, formatKwd, formatPercent, parseKwdToFils, totalMonthlyExpenses, activeInstallmentsForMonth, currentMonthKey, RATING_BANDS, type RatingBand, type CurrentInstallment, type Expense, type InstallmentKind, type InstallmentOption } from '@/features/budget/model';
import { useBudgetSession } from '@/features/budget/BudgetSession';

const links = [
  ['/', 'الصورة الشهرية'],
  ['/installments', 'التزاماتي'],
  ['/new-installment', 'قسط جديد'],
  ['/forecast', 'التوقع الشهري'],
  ['/what-if', 'مقارنة الخيارات'],
];
const kindLabels: Record<InstallmentKind, string> = {
  'personal-finance': 'تمويل شخصي', vehicle: 'مركبة', housing: 'سكن', card: 'بطاقة', other: 'أخرى',
};

function Shell({ children, title, kicker, showHeading = true }: { children: ReactNode; title: string; kicker: string; showHeading?: boolean }) {
  const [path] = useLocation();
  return <main className="aqdar-page app-shell" dir="rtl" lang="ar">
    <div className="session-banner" role="status" data-testid="notice-session-only">
      <span className="session-indicator" aria-hidden="true" /> بياناتك تبقى في الذاكرة ما دامت الصفحة مفتوحة، وتُفقد عند إعادة تحميلها أو إغلاقها.
    </div>
    <header className="page-shell app-topbar">
      <Link href="/" className="brand" aria-label="أقدر؟"><span className="brand-mark" aria-hidden="true">؟</span><span className="brand-name">أقدر؟</span></Link>
      <nav className="app-nav" aria-label="التنقل الرئيسي">{links.map(([href, label]) => <Link key={href} href={href} className={`nav-link ${path === href ? 'is-active' : ''}`} data-testid={`link-nav-${href === '/' ? 'home' : href.slice(1)}`}>{label}</Link>)}</nav>
      <span className="top-note"><span className="top-note-dot" aria-hidden="true" /> مساحة مالية لك، وبس</span>
    </header>
    {showHeading && <section className="page-shell page-heading"><div className="section-kicker">{kicker}</div><h1>{title}</h1></section>}
    <div className="page-shell page-content">{children}</div>
    <footer className="page-shell footer"><span className="footer-brand">أقدر؟</span><span className="footer-note">مساحتك لفهم أهدى لفلوسك.</span><span>الكويت · الدينار الكويتي</span></footer>
  </main>;
}

function Money({ fils, testId }: { fils: number; testId?: string }) {
  return <span className="money" dir="rtl" data-testid={testId}>{formatKwd(fils)}</span>;
}

function MoneyInput({ label, value, onChange, testId, required = true }: { label: string; value: string; onChange: (value: string) => void; testId: string; required?: boolean }) {
  return <label className="field"><span>{label}</span><div className="money-input"><input inputMode="decimal" type="number" min="0" step="0.001" value={value} onChange={(event) => onChange(event.target.value)} required={required} data-testid={testId} /><b>د.ك</b></div></label>;
}

export function HomePage() {
  const budget = useBudgetSession();
  const [salaryText, setSalaryText] = useState(budget.monthlySalaryFils === null ? '' : String(budget.monthlySalaryFils / 1000));
  const [expenseName, setExpenseName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [editing, setEditing] = useState<Expense | null>(null);
  const [salaryError, setSalaryError] = useState('');
  const [expenseError, setExpenseError] = useState('');
  const expensesTotal = totalMonthlyExpenses(budget.expenses);
  const currentTotal = activeInstallmentsForMonth(budget.installments, currentMonthKey());
  const remaining = (budget.monthlySalaryFils ?? 0) - expensesTotal - currentTotal;
  function saveExpense(event: FormEvent) {
    event.preventDefault();
    const amount = parseKwdToFils(expenseAmount);
    if (!expenseName.trim() || amount === null || amount <= 0) { setExpenseError('أدخل اسم المصروف ومبلغًا أكبر من صفر.'); return; }
    budget.saveExpense({ id: editing?.id, name: expenseName.trim(), monthlyAmountFils: amount });
    setExpenseName(''); setExpenseAmount(''); setEditing(null); setExpenseError('');
  }
  function editExpense(item: Expense) { setEditing(item); setExpenseName(item.name); setExpenseAmount(String(item.monthlyAmountFils / 1000)); }
  return <Shell title="راتبك له أكثر من وجه." kicker="صورة الشهر · 01" showHeading={false}>
    <section className="hero home-hero" aria-label="عن أقدر">
      <div className="hero-copy"><div className="eyebrow">على قدّ يومك، وعلى قدّ دخلك</div>
        <h1>راتبك له <span className="highlight">أكثر من وجه.</span><br />خلّك عارفهم.</h1>
        <p className="hero-description">أول راتب يفتح لك أبواب وايد. «أقدر؟» يساعدك تشوف مصاريفك والتزاماتك مثل ما هي، عشان تكون قراراتك أقرب لواقعك.</p>
        <p className="hero-description home-support">ابدأ بالأرقام اللي تعرفها. ما في حكم ولا وعد بنتيجة، بس مساحة أوضح لميزانيتك.</p>
          <div className="hero-actions"><a className="main-cta" href="#budget-inputs" data-testid="link-start-guide"><span>خلّنا نبدأ بهدوء</span><span className="cta-arrow" aria-hidden="true">←</span></a><span className="microcopy">خطوة بسيطة لفهم أوضح</span></div>
      </div>
      <div className="hero-art" aria-hidden="true"><div className="art-orbit" /><div className="art-sun" /><div className="art-shape" /><div className="art-index">MONTHLY NOTES · 01</div>
        <div className="floating-note">مو كل اللي ينزل بالحساب<br />يكون متاح للصرف.</div>
        <div className="ledger-card"><div className="ledger-top"><span className="ledger-label">ملاحظات الشهر</span><span className="ledger-month">KUWAIT · KD</span></div><div className="ledger-title">خلّ الصورة تبين</div>
          <div className="ledger-row"><span>الدخل الشهري</span><span className="ledger-amount">{budget.monthlySalaryFils === null ? 'د.ك ـــــ' : formatKwd(budget.monthlySalaryFils)}</span></div>
            <div className="ledger-row"><span>مصاريف أساسية</span><span className="ledger-amount">{formatKwd(expensesTotal)}</span></div>
          <div className="ledger-row"><span>أقساط قائمة</span><span className="ledger-amount">{formatKwd(currentTotal)}</span></div>
          <div className="ledger-bottom">كل شهر له ظروفه. ابدأ من أرقامك أنت.</div>
        </div>
      </div>
    </section>
    <section className="summary-strip" aria-label="ملخص الوضع المالي"><div><span className="summary-label">الدخل الشهري</span><strong data-testid="text-summary-salary">{budget.monthlySalaryFils === null ? 'أدخل راتبك' : <Money fils={budget.monthlySalaryFils} />}</strong></div><div><span className="summary-label">المصاريف الأساسية</span><strong data-testid="text-summary-expenses"><Money fils={expensesTotal} /></strong></div><div><span className="summary-label">الالتزامات الحالية</span><strong data-testid="text-summary-commitments"><Money fils={currentTotal} /></strong></div><div className="summary-remaining"><span className="summary-label">المتبقي الفعلي</span><strong data-testid="text-summary-remaining">{budget.monthlySalaryFils === null ? '—' : <Money fils={remaining} />}</strong></div></section>
    <section className="workspace-grid" id="budget-inputs">
      <div className="panel salary-panel"><div className="panel-heading"><span className="panel-index">01 / IN</span><h2>الدخل الشهري</h2><p>المبلغ اللي ينزل لك بالشهر بعد الاستقطاعات الثابتة.</p></div>
        <form className="inline-form" noValidate onSubmit={(event) => { event.preventDefault(); const amount = parseKwdToFils(salaryText); if (amount === null || amount <= 0) { setSalaryError('أدخل راتبًا صحيحًا أكبر من صفر حتى يمكن حساب النسبة.'); return; } budget.setMonthlySalary(amount); setSalaryError(''); }}>
          <MoneyInput label="الراتب الشهري" value={salaryText} onChange={setSalaryText} testId="input-monthly-salary" />
          <button className="button-primary" type="submit" data-testid="button-save-salary">حفظ الراتب</button>
        </form>
        {salaryError && <p className="form-error" role="alert" data-testid="text-salary-error">{salaryError}</p>}
      </div>
      <div className="panel expenses-panel"><div className="panel-heading"><span className="panel-index">02 / OUT</span><h2>مصاريفك الأساسية</h2><p>أضف المصاريف الشهرية الضرورية واحسبها ضمن الصورة.</p></div>
        <form className="expense-form" onSubmit={saveExpense}>
          <label className="field"><span>اسم المصروف</span><input value={expenseName} onChange={(event) => setExpenseName(event.target.value)} placeholder="مثال: السكن" data-testid="input-expense-name" /></label>
          <MoneyInput label="المبلغ الشهري" value={expenseAmount} onChange={setExpenseAmount} testId="input-expense-amount" />
          <button className="button-primary" type="submit" data-testid="button-save-expense">{editing ? 'حفظ التعديل' : 'إضافة مصروف'}</button>
          {editing && <button className="button-quiet" type="button" onClick={() => { setEditing(null); setExpenseName(''); setExpenseAmount(''); }} data-testid="button-cancel-expense">إلغاء</button>}
        </form>
        {expenseError && <p className="form-error" role="alert" data-testid="text-form-error">{expenseError}</p>}
        <div className="item-list">{budget.expenses.length === 0 ? <div className="empty-state"><span className="empty-mark">—</span><p>ما أضفت مصاريف للحين.</p><small>أضف أول مصروف عشان يبان المتبقي بشكل أدق.</small></div> : budget.expenses.map((item) => <article className="list-row" key={item.id} data-testid={`row-expense-${item.id}`}><div><strong>{item.name}</strong><span><Money fils={item.monthlyAmountFils} /></span></div><div className="row-actions"><button type="button" className="text-button" onClick={() => editExpense(item)} data-testid={`button-edit-expense-${item.id}`}>تعديل</button><button type="button" className="text-button danger-text" onClick={() => { budget.removeExpense(item.id); if (editing?.id === item.id) { setEditing(null); setExpenseName(''); setExpenseAmount(''); } }} data-testid={`button-remove-expense-${item.id}`}>إزالة</button></div></article>)}</div>
      </div>
      <div className="panel commitments-teaser"><span className="panel-index">03 / COMMITMENTS</span><h2>تذكّر التزاماتك</h2><p>الأقساط والدفعات القائمة تغيّر المتاح لك كل شهر.</p><Link className="text-link" href="/installments" data-testid="link-manage-installments">إدارة الالتزامات <span aria-hidden="true">←</span></Link></div>
      <aside className="quiet-note">«أقدر؟» للتوعية وفهم الصورة المالية الشخصية فقط. لا يقدّم توصية ائتمانية، ولا يضمن قبول طلب أو نتيجة مالية.</aside>
    </section>
    <section className="intro-band"><div className="page-shell intro-inner"><div><div className="section-kicker">A LITTLE CLARITY</div><h2>مو مطلوب منك تعرف كل شي من أول يوم.</h2></div><p>بس لما تعرف شنو يدخل، وشنو يطلع، وشنو مرتبط عليك كل شهر، تصير الصورة أهدى. «أقدر؟» مساحة شخصية للتوعية المالية، مو دعوة للاقتراض ولا وعد بنتيجة معيّنة.</p></div></section>
    <section className="page-shell start-section"><div className="start-heading"><div><div className="section-kicker">START WHERE YOU ARE</div><h2>خلّها واضحة، مو معقّدة.</h2></div><p>فهم وضعك يبدأ من تفاصيل تعرفها أصلًا. خذها وحدة وحدة، وعلى راحتك.</p></div>
      <div className="guide-row"><article className="guide-item"><span className="guide-number">01 / IN</span><span className="guide-mark" aria-hidden="true">＋</span><h3>اعرف دخلك</h3><p>ابدأ بالمبلغ اللي ينزل لك بالشهر، بعد أي استقطاعات ثابتة.</p></article><article className="guide-item"><span className="guide-number">02 / OUT</span><span className="guide-mark" aria-hidden="true">−</span><h3>لاحظ مصاريفك</h3><p>سجّل المصاريف الأساسية اللي تتكرر كل شهر، عشان تدخل في حساب المتبقي.</p></article><article className="guide-item"><span className="guide-number">03 / COMMITMENTS</span><span className="guide-mark" aria-hidden="true">＝</span><h3>تذكّر التزاماتك</h3><p>حط الأقساط والدفعات القائمة في بالك، قبل أي قرار مالي جديد.</p></article></div>
    </section>
  </Shell>;
}

export function InstallmentsPage() {
  const budget = useBudgetSession();
  const [editing, setEditing] = useState<CurrentInstallment | null>(null);
  const [name, setName] = useState(''); const [kind, setKind] = useState<InstallmentKind>('personal-finance');
  const [amount, setAmount] = useState(''); const [date, setDate] = useState(''); const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault(); const fils = parseKwdToFils(amount);
    if (!name.trim() || fils === null || fils <= 0 || !date) { setError('أكمل الاسم، وأدخل مبلغًا أكبر من صفر وتاريخ الدفعة الأخيرة.'); return; }
    budget.saveInstallment({ id: editing?.id, name: name.trim(), kind, monthlyAmountFils: fils, finalPaymentDate: date });
    setName(''); setKind('personal-finance'); setAmount(''); setDate(''); setEditing(null); setError('');
  }
  function beginEdit(item: CurrentInstallment) { setEditing(item); setName(item.name); setKind(item.kind); setAmount(String(item.monthlyAmountFils / 1000)); setDate(item.finalPaymentDate); }
  return <Shell title="التزاماتك، شهر بشهر." kicker="الالتزامات القائمة · 02">
    <div className="workspace-grid installments-layout">
      <section className="panel"><div className="panel-heading"><span className="panel-index">CURRENT · KD</span><h2>أضف التزامًا قائمًا</h2><p>تاريخ آخر دفعة مهم؛ بعد شهر انتهائه لن يدخل في التوقعات.</p></div>
        <form className="stack-form" onSubmit={submit}>
          <label className="field"><span>اسم الالتزام</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: تمويل السيارة" data-testid="input-installment-name" required /></label>
          <label className="field"><span>نوع الالتزام</span><select value={kind} onChange={(e) => setKind(e.target.value as InstallmentKind)} data-testid="select-installment-kind">{Object.entries(kindLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
          <MoneyInput label="المبلغ الشهري" value={amount} onChange={setAmount} testId="input-installment-amount" />
          <label className="field"><span>تاريخ الدفعة الأخيرة</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="input-installment-final-date" required /></label>
          {error && <p className="form-error" role="alert" data-testid="text-installment-error">{error}</p>}
          <div className="form-actions"><button type="submit" className="button-primary" data-testid="button-save-installment">{editing ? 'حفظ التعديل' : 'إضافة الالتزام'}</button>{editing && <button type="button" className="button-quiet" onClick={() => { setEditing(null); setName(''); setAmount(''); setDate(''); }} data-testid="button-cancel-installment">إلغاء</button>}</div>
        </form>
      </section>
      <section className="panel list-panel"><div className="panel-heading"><span className="panel-index">{String(budget.installments.length).padStart(2, '0')} ITEMS</span><h2>التزاماتك الحالية</h2><p>الدفعة الشهرية مستمرة حتى شهر تاريخ الدفعة الأخيرة.</p></div>
        {budget.installments.length === 0 ? <div className="empty-state"><span className="empty-mark">—</span><p>ما عندك التزامات مضافة.</p><small>إضافتها تساعد على قراءة التوقعات بشكل أدق.</small></div> : <div className="item-list">{budget.installments.map((item) => <article className="list-row commitment-row" key={item.id} data-testid={`row-installment-${item.id}`}><div><strong>{item.name}</strong><span>{kindLabels[item.kind]} · ينتهي {item.finalPaymentDate}</span></div><div className="row-amount"><Money fils={item.monthlyAmountFils} /><div className="row-actions"><button className="text-button" onClick={() => beginEdit(item)} type="button" data-testid={`button-edit-installment-${item.id}`}>تعديل</button><button className="text-button danger-text" onClick={() => { budget.removeInstallment(item.id); if (editing?.id === item.id) { setEditing(null); setName(''); setAmount(''); setDate(''); } }} type="button" data-testid={`button-remove-installment-${item.id}`}>إزالة</button></div></div></article>)}</div>}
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
  const assessment = option ? assessNewInstallment(budget, option) : null;
  function submit(event: FormEvent) {
    event.preventDefault(); const fils = parseKwdToFils(amount); const months = Number(term);
    if (fils === null || fils <= 0 || !Number.isInteger(months) || months < 1 || months > 600) { setError('أدخل قسطًا أكبر من صفر ومدة صحيحة من شهر إلى 600 شهر.'); return; }
    const next = { monthlyAmountFils: fils, termMonths: months };
    setOption(next); budget.setNewInstallment(next); setError('');
  }
  return <Shell title="جرّب القسط على أرقامك." kicker="خيار جديد · 03">
    <div className="workspace-grid calculation-layout"><section className="panel"><div className="panel-heading"><span className="panel-index">INPUTS</span><h2>تفاصيل القسط المقترح</h2><p>أدخل القسط الشهري والمدة بالأشهر لعرض الحساب كما هو.</p></div>
      <form className="stack-form" onSubmit={submit}><MoneyInput label="القسط الشهري" value={amount} onChange={setAmount} testId="input-new-payment" /><label className="field"><span>مدة القسط بالأشهر</span><input type="number" min="1" max="600" step="1" value={term} onChange={(e) => setTerm(e.target.value)} data-testid="input-new-term" required /></label>{error && <p className="form-error" role="alert" data-testid="text-new-installment-error">{error}</p>}<button className="button-primary" type="submit" data-testid="button-calculate-installment">احسب الأثر</button></form>
    </section>
    <section className="panel calculation-panel"><div className="panel-heading"><span className="panel-index">CALCULATION · AWARENESS ONLY</span><h2>الحساب والأسباب</h2><p>مؤشر توعوي قابل للمراجعة، وليس حدًا رسميًا أو موافقة ائتمانية.</p></div>
      {!option ? <div className="empty-state"><span className="empty-mark">—</span><p>أدخل تفاصيل الخيار لعرض الحساب.</p><small>النتيجة تعتمد على البيانات التي أدخلتها في هذه الجلسة.</small></div> : <>{budget.monthlySalaryFils === null || budget.monthlySalaryFils <= 0 ? <div className="reason-block" role="status" data-testid="status-rating-correction"><h3>لا يمكن حساب النسبة بعد</h3><p>{budget.monthlySalaryFils === null ? reasonCopy.salary_missing : reasonCopy.salary_invalid}</p><Link href="/" className="text-link" data-testid="link-rating-correction">تعديل الراتب ←</Link></div> : <><div className={`rating-summary ${assessment?.rating ? RATING_BANDS[assessment.rating].className : ''}`} data-testid="status-new-rating"><RatingBadge rating={assessment?.rating ?? null} /><strong>{assessment?.metrics ? `${formatPercent(assessment.metrics.remainingPercent)}٪` : '—'}</strong><span>من الراتب متبقٍ بعد القسط</span></div><div className="metrics-list">
        {assessment?.metrics && <><Metric label="الدخل الشهري" value={assessment.metrics.monthlySalaryFils} /><Metric label="المصاريف الشهرية" value={assessment.metrics.monthlyExpensesFils} /><Metric label="الالتزامات الحالية" value={assessment.metrics.currentInstallmentsFils} /><Metric label="المتبقي قبل القسط" value={assessment.metrics.remainingBeforeNewInstallmentFils} /><Metric label="القسط المقترح" value={assessment.metrics.proposedInstallmentFils} /><Metric label="المتبقي بعد القسط" value={assessment.metrics.remainingAfterNewInstallmentFils} /><div className="metric-row"><span>المدة</span><strong>{assessment.metrics.termMonths} شهر</strong></div><div className="metric-row"><span>نتيجة التقييم</span><strong data-testid="text-rating-result">{assessment.rating ? RATING_BANDS[assessment.rating].label : 'غير متاح'}</strong></div></>}
      </div><div className="reason-block"><h3>ليش ظهرت هالقراءة؟</h3>{assessment?.rating && <p>{RATING_BANDS[assessment.rating].explanation}</p>}{assessment?.reasons.map((reason) => <p key={reason} data-testid={`text-reason-${reason}`}>{reasonCopy[reason]}</p>)}<p>أثر القسط: يطرح <Money fils={option.monthlyAmountFils} /> شهريًا لمدة {option.termMonths} شهر من المتبقي قبل القسط.</p></div><p className="rating-disclaimer">مؤشر توعوي للمقارنة الشخصية فقط، وليس حدًا رسميًا أو توصية ائتمانية.</p></>}</>}
    </section></div>
  </Shell>;
}
function Metric({ label, value, text }: { label: string; value: number; text?: string }) { return <div className="metric-row"><span>{label}</span><strong>{text ?? <Money fils={value} />}</strong></div>; }
function RatingBadge({ rating }: { rating: RatingBand | null }) { return rating ? <span className={`rating-badge ${RATING_BANDS[rating].className}`} data-testid={`badge-rating-${rating}`}>{RATING_BANDS[rating].label}</span> : <span className="rating-badge" data-testid="badge-rating-unavailable">غير متاح</span>; }

export function ForecastPage() {
  const budget = useBudgetSession();
  const option = budget.newInstallment;
  const rows = option ? calculateMonthlyForecast(budget, option) : [];
  return <Shell title="شوف الشهر اللي بعده." kicker="توقع الدخل المتبقي · 04">
    <section className="panel forecast-panel"><div className="panel-heading"><span className="panel-index">MONTH BY MONTH</span><h2>المتبقي مع الخيار الجديد</h2><p>تُحتسب الالتزامات القائمة في شهر الدفعة الأخيرة، ثم تنتهي بعدها.</p></div>
      {!option ? <div className="empty-state"><span className="empty-mark">—</span><p>ما في قسط جديد مدخل للتوقع.</p><small>أدخل مبلغًا ومدة في صفحة القسط الجديد أولًا.</small><Link href="/new-installment" className="text-link" data-testid="link-forecast-new-option">إدخال قسط جديد ←</Link></div> : budget.monthlySalaryFils === null || budget.monthlySalaryFils <= 0 ? <div className="empty-state" role="status" data-testid="status-forecast-salary">{budget.monthlySalaryFils === null ? 'أدخل راتبك في الصفحة الرئيسية حتى يظهر المتبقي.' : 'الراتب المسجل صفر؛ أدخل راتبًا أكبر من صفر لحساب النسبة.'}<Link href="/" className="text-link" data-testid="link-forecast-home">تعديل الراتب ←</Link></div> : <div className="forecast-table-wrap"><table className="data-table"><thead><tr><th>الشهر</th><th>الالتزامات الحالية</th><th>القسط الجديد</th><th>الدخل المتبقي</th><th>النسبة</th><th>المؤشر والتفسير</th></tr></thead><tbody>{rows.map((row) => <tr key={row.month} data-testid={`row-forecast-${row.month}`}><th>{row.monthLabel}</th><td><Money fils={row.currentInstallmentsFils} /></td><td><Money fils={row.proposedInstallmentFils} /></td><td className="forecast-remaining"><Money fils={row.remainingFils ?? 0} testId={`text-forecast-remaining-${row.month}`} /></td><td data-testid={`text-forecast-percent-${row.month}`}>{row.remainingPercent === null ? 'غير متاح' : `${formatPercent(row.remainingPercent)}٪`}</td><td><RatingBadge rating={row.rating} />{row.rating && <small className="rating-explanation">{RATING_BANDS[row.rating].explanation}</small>}</td></tr>)}</tbody></table><p className="rating-disclaimer">المؤشرات توعوية للمقارنة الشخصية فقط، وليست حدودًا رسمية أو توصية ائتمانية.</p></div>}
    </section>
  </Shell>;
}

export function WhatIfPage() {
  const budget = useBudgetSession();
  const [editingId, setEditingId] = useState<string | undefined>();
  const [name, setName] = useState(''); const [amount, setAmount] = useState(''); const [term, setTerm] = useState(''); const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault(); const fils = parseKwdToFils(amount); const months = Number(term);
    if (!name.trim() || fils === null || fils <= 0 || !Number.isInteger(months) || months < 1 || months > 600) { setError('أدخل اسم الخيار وقسطًا أكبر من صفر ومدة صحيحة من شهر إلى 600 شهر.'); return; }
    budget.saveWhatIfOption({ id: editingId, name: name.trim(), monthlyAmountFils: fils, termMonths: months });
    setEditingId(undefined); setName(''); setAmount(''); setTerm(''); setError('');
  }
  function edit(id: string) { const item = budget.whatIfOptions.find((candidate) => candidate.id === id); if (!item) return; setEditingId(id); setName(item.name); setAmount(String(item.monthlyAmountFils / 1000)); setTerm(String(item.termMonths)); }
  return <Shell title="قارن الخيارات على نفس الميزانية." kicker="مقارنة ماذا لو · 05">
    <div className="workspace-grid whatif-layout"><section className="panel"><div className="panel-heading"><span className="panel-index">ADD OPTION</span><h2>خيار للمقارنة</h2><p>أضف خيارين أو أكثر لمقارنة أثر أقساطهم على الميزانية نفسها.</p></div>
      <form className="stack-form" onSubmit={submit}><label className="field"><span>اسم الخيار</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: خيار أ" data-testid="input-whatif-name" required /></label><MoneyInput label="القسط الشهري" value={amount} onChange={setAmount} testId="input-whatif-payment" /><label className="field"><span>المدة بالأشهر</span><input type="number" min="1" max="600" step="1" value={term} onChange={(e) => setTerm(e.target.value)} data-testid="input-whatif-term" required /></label>{error && <p className="form-error" role="alert" data-testid="text-whatif-error">{error}</p>}<div className="form-actions"><button className="button-primary" type="submit" data-testid="button-save-whatif">{editingId ? 'حفظ التعديل' : 'إضافة خيار'}</button>{editingId && <button className="button-quiet" type="button" onClick={() => { setEditingId(undefined); setName(''); setAmount(''); setTerm(''); }} data-testid="button-cancel-whatif">إلغاء</button>}</div></form>
    </section><section className="panel whatif-results"><div className="panel-heading"><span className="panel-index">SAME BUDGET</span><h2>الخيارات المسجلة</h2><p>المتبقي يحسب من الدخل والمصاريف والالتزامات الحالية ثم يطرح القسط.</p></div>
      {budget.whatIfOptions.length === 0 ? <div className="empty-state"><span className="empty-mark">—</span><p>أضف خيارين على الأقل لتبدأ المقارنة.</p><small>كل خيار يبقى مستقلًا عن خيار القسط المحفوظ للتوقع.</small></div> : <>{budget.whatIfOptions.length === 1 && <p className="comparison-hint" role="status" data-testid="text-whatif-add-another">أضف خيارًا ثانيًا لتظهر المقارنة بين أكثر من احتمال.</p>}<div className="option-grid">{budget.whatIfOptions.map((option) => {
        const result = assessNewInstallment(budget, option);
        const metrics = result.metrics;
        const forecast = calculateMonthlyForecast(budget, option);
        const finalMonth = forecast.at(-1);
        const totalInstallmentsFils = option.monthlyAmountFils * option.termMonths;
        return <article className="option-card" key={option.id} data-testid={`card-whatif-${option.id}`}><div className="option-title"><span>{option.name}</span><span>{option.termMonths} شهر</span></div><div className="option-payment"><span>القسط الشهري</span><strong><Money fils={option.monthlyAmountFils} /></strong></div>
          <div className="option-payment"><span>مجموع الأقساط خلال المدة</span><strong data-testid={`text-whatif-total-${option.id}`}><Money fils={totalInstallmentsFils} /></strong></div>
          {budget.monthlySalaryFils === null || budget.monthlySalaryFils <= 0 ? <p className="option-correction" data-testid={`text-whatif-correction-${option.id}`}>{budget.monthlySalaryFils === null ? 'أدخل راتبك لحساب النسبة.' : 'الراتب صفر؛ صححه لحساب النسبة.'}</p> : <>
            <div className="option-rating"><RatingBadge rating={result.rating} /><strong data-testid={`text-whatif-percent-${option.id}`}>{metrics ? `${formatPercent(metrics.remainingPercent)}٪` : '—'}</strong></div>
            <div className="option-payment"><span>المتبقي بعد القسط</span><strong data-testid={`text-whatif-remaining-${option.id}`}>{metrics ? <Money fils={metrics.remainingAfterNewInstallmentFils} /> : '—'}</strong></div>
            {result.rating && <p className="option-explanation" data-testid={`text-whatif-reason-${option.id}`}>{RATING_BANDS[result.rating].explanation} أثر الخيار: يُطرح القسط شهريًا لمدة {option.termMonths} شهرًا.</p>}
            {finalMonth && <div className="option-final-month"><span>المتبقي في الشهر الأخير</span><strong><Money fils={finalMonth.remainingFils ?? 0} /></strong><RatingBadge rating={finalMonth.rating} />{finalMonth.rating && <small className="rating-explanation">{RATING_BANDS[finalMonth.rating].explanation}</small>}</div>}
          </>}
          <div className="row-actions"><button type="button" className="text-button" onClick={() => edit(option.id)} data-testid={`button-edit-whatif-${option.id}`}>تعديل</button><button type="button" className="text-button danger-text" onClick={() => { budget.removeWhatIfOption(option.id); if (editingId === option.id) { setEditingId(undefined); setName(''); setAmount(''); setTerm(''); } }} data-testid={`button-remove-whatif-${option.id}`}>إزالة</button></div></article>;
      })}</div></>}
    </section></div>
  </Shell>;
}
