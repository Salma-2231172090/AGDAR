import { useMemo, useState, type FormEvent } from 'react';
import './agdar.css';

type View = 'home' | 'commitments' | 'check';
type CheckTab = 'assessment' | 'projection' | 'compare';
type Rating = 'green' | 'yellow' | 'red';
type Expense = { id: string; name: string; amount: number };
type Commitment = { id: string; name: string; kind: string; amount: number; finalMonth: string };
type Option = { id: string; name: string; amount: number; months: number };
type Assessment = { remaining: number; percent: number; rating: Rating };

const money = (amount: number) => `${new Intl.NumberFormat('ar-KW', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(amount)} د.ك`;
const num = (amount: number) => new Intl.NumberFormat('ar-KW', { maximumFractionDigits: 1 }).format(amount);
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = (date: Date) => new Intl.DateTimeFormat('ar-KW-u-ca-gregory', { month: 'long', year: 'numeric' }).format(date);
const monthOffset = (offset: number) => { const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() + offset); return date; };
const ratingFor = (percent: number): Rating => percent <= 0 || percent < 20 ? 'red' : percent < 40 ? 'yellow' : 'green';
const ratingLabel: Record<Rating, string> = { green: 'مريح', yellow: 'انتبه', red: 'خطر' };
const kindNames = ['مركبة', 'تمويل شخصي', 'سكن', 'أجهزة واتصالات', 'اشتر الآن وادفع لاحقًا', 'أثاث ومشتريات بالتقسيط', 'أخرى'];
const mkId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function ShieldMark() {
  return <svg className="agdar-mark" viewBox="0 0 48 52" role="img" aria-label="شعار أقدر؟">
    <path d="M24 3.5 42 10v13.2c0 11.5-7.5 20-18 25.3C13.5 43.2 6 34.7 6 23.2V10L24 3.5Z" fill="none" stroke="#15364A" strokeWidth="3.1" strokeLinejoin="round"/>
    <path d="M19.3 19.1c.5-3.1 2.6-4.8 5.4-4.8 3.1 0 5.5 2 5.5 5 0 2.5-1.4 3.8-3.4 5.2-1.8 1.2-2.6 2.1-2.6 4v.7" fill="none" stroke="#249B91" strokeWidth="3.2" strokeLinecap="round"/>
    <circle cx="24.2" cy="34.5" r="1.8" fill="#249B91"/>
  </svg>;
}

function Status({ rating }: { rating: Rating }) {
  return <span className={`agdar-status ${rating}`}><span aria-hidden="true">●</span>{ratingLabel[rating]}</span>;
}

function Field({ label, value, onChange, placeholder, type = 'text', min, max, step, suffix }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string;
  type?: string; min?: number; max?: number; step?: string; suffix?: string;
}) {
  return <label className="agdar-field"><span>{label}</span><div className={suffix ? 'agdar-money' : undefined}>
    <input type={type} value={value} placeholder={placeholder} onChange={event => onChange(event.target.value)} min={min} max={max} step={step} />
    {suffix && <b>{suffix}</b>}
  </div></label>;
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label className="agdar-field"><span>{label}</span><select value={value} onChange={event => onChange(event.target.value)}>{options.map(item => <option key={item}>{item}</option>)}</select></label>;
}

export function AgdarBrandRefresh() {
  const [view, setView] = useState<View>('home');
  const [tab, setTab] = useState<CheckTab>('assessment');
  const [salary, setSalary] = useState('1000');
  const [salaryEdit, setSalaryEdit] = useState('1000');
  const [expenses, setExpenses] = useState<Expense[]>([
    { id: 'rent', name: 'السكن', amount: 180 },
    { id: 'food', name: 'المواد الغذائية', amount: 70 },
    { id: 'transport', name: 'المواصلات', amount: 50 },
  ]);
  const [commitments, setCommitments] = useState<Commitment[]>([
    { id: 'car', name: 'قسط السيارة', kind: 'مركبة', amount: 160, finalMonth: monthKey(monthOffset(7)) },
    { id: 'phone', name: 'هاتف وأجهزة', kind: 'أجهزة واتصالات', amount: 90, finalMonth: monthKey(monthOffset(4)) },
  ]);
  const [expenseName, setExpenseName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseEdit, setExpenseEdit] = useState<string | null>(null);
  const [commitmentName, setCommitmentName] = useState('');
  const [commitmentKind, setCommitmentKind] = useState(kindNames[0]);
  const [commitmentAmount, setCommitmentAmount] = useState('');
  const [commitmentDate, setCommitmentDate] = useState(monthKey(monthOffset(6)));
  const [commitmentEdit, setCommitmentEdit] = useState<string | null>(null);
  const [installmentAmount, setInstallmentAmount] = useState('100');
  const [installmentMonths, setInstallmentMonths] = useState('12');
  const [hasAssessment, setHasAssessment] = useState(true);
  const [options, setOptions] = useState<Option[]>([
    { id: 'opt-a', name: 'الخيار أ', amount: 100, months: 12 },
    { id: 'opt-b', name: 'الخيار ب', amount: 70, months: 24 },
    { id: 'opt-c', name: 'الخيار ج', amount: 50, months: 36 },
  ]);
  const [optionName, setOptionName] = useState('');
  const [optionAmount, setOptionAmount] = useState('');
  const [optionMonths, setOptionMonths] = useState('');
  const [optionEdit, setOptionEdit] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const expensesTotal = useMemo(() => expenses.reduce((sum, item) => sum + item.amount, 0), [expenses]);
  const currentForMonth = (month: string) => commitments.filter(item => item.finalMonth >= month).reduce((sum, item) => sum + item.amount, 0);
  const currentTotal = currentForMonth(monthKey(new Date()));
  const beforeNew = Number(salary || 0) - expensesTotal - currentTotal;
  const assess = (amount: number): Assessment => {
    const remaining = Number(salary || 0) - expensesTotal - currentTotal - amount;
    const percent = Number(salary) > 0 ? remaining / Number(salary) * 100 : 0;
    return { remaining, percent, rating: ratingFor(percent) };
  };
  const result = assess(Number(installmentAmount) || 0);
  const projection = useMemo(() => Array.from({ length: Math.min(Math.max(Number(installmentMonths) || 12, 1), 600) }, (_, index) => {
    const date = monthOffset(index);
    const active = currentForMonth(monthKey(date));
    const remaining = Number(salary || 0) - expensesTotal - active - (Number(installmentAmount) || 0);
    const percent = Number(salary) > 0 ? remaining / Number(salary) * 100 : 0;
    return { date, active, remaining, percent, rating: ratingFor(percent) };
  }), [commitments, salary, expensesTotal, installmentAmount, installmentMonths]);
  const assessment = hasAssessment ? result : null;

  function saveSalary(event: FormEvent) {
    event.preventDefault();
    const parsed = Number(salaryEdit);
    if (!Number.isFinite(parsed) || parsed <= 0) { setError('أدخل راتبًا شهريًا أكبر من صفر.'); return; }
    setSalary(String(parsed)); setError(''); setMessage('تم تحديث الراتب في هذه الجلسة.');
  }
  function saveExpense(event: FormEvent) {
    event.preventDefault();
    const amount = Number(expenseAmount);
    if (!expenseName.trim() || !Number.isFinite(amount) || amount <= 0) { setError('أدخل اسم المصروف ومبلغًا أكبر من صفر.'); return; }
    if (expenseEdit) setExpenses(items => items.map(item => item.id === expenseEdit ? { ...item, name: expenseName.trim(), amount } : item));
    else setExpenses(items => [...items, { id: mkId(), name: expenseName.trim(), amount }]);
    setExpenseName(''); setExpenseAmount(''); setExpenseEdit(null); setError(''); setMessage('تم حفظ المصروف لهذه الجلسة.');
  }
  function saveCommitment(event: FormEvent) {
    event.preventDefault();
    const amount = Number(commitmentAmount);
    if (!commitmentName.trim() || !Number.isFinite(amount) || amount <= 0 || !commitmentDate) { setError('أكمل الاسم والمبلغ وتاريخ الدفعة الأخيرة.'); return; }
    const item = { id: commitmentEdit || mkId(), name: commitmentName.trim(), kind: commitmentKind, amount, finalMonth: commitmentDate };
    setCommitments(items => commitmentEdit ? items.map(row => row.id === commitmentEdit ? item : row) : [...items, item]);
    setCommitmentName(''); setCommitmentAmount(''); setCommitmentDate(monthKey(monthOffset(6))); setCommitmentEdit(null); setError(''); setMessage('تم حفظ الالتزام لهذه الجلسة.');
  }
  function saveOption(event: FormEvent) {
    event.preventDefault();
    const amount = Number(optionAmount), months = Number(optionMonths);
    if (!optionName.trim() || !Number.isFinite(amount) || amount <= 0 || !Number.isInteger(months) || months < 1 || months > 600) { setError('أدخل اسم الخيار وقسطًا أكبر من صفر ومدة من شهر إلى 600 شهر.'); return; }
    const item = { id: optionEdit || mkId(), name: optionName.trim(), amount, months };
    setOptions(items => optionEdit ? items.map(row => row.id === optionEdit ? item : row) : [...items, item]);
    setOptionName(''); setOptionAmount(''); setOptionMonths(''); setOptionEdit(null); setError(''); setMessage('تم حفظ الخيار لهذه الجلسة.');
  }
  function nav(next: View) { setView(next); setMessage(''); setError(''); }
  function beginCommitmentEdit(item: Commitment) {
    setCommitmentEdit(item.id); setCommitmentName(item.name); setCommitmentKind(item.kind); setCommitmentAmount(String(item.amount)); setCommitmentDate(item.finalMonth);
  }
  function beginOptionEdit(item: Option) {
    setOptionEdit(item.id); setOptionName(item.name); setOptionAmount(String(item.amount)); setOptionMonths(String(item.months));
  }

  return <div className="agdar-app" dir="rtl" lang="ar">
    <header className="agdar-top agdar-wrap">
      <div className="agdar-brand"><ShieldMark/><div className="agdar-wordmark"><strong>أقدر؟</strong><span>AGDAR</span></div></div>
      <nav className="agdar-nav" aria-label="التنقل الرئيسي">
        <button className={view === 'home' ? 'active' : ''} onClick={() => nav('home')}>الرئيسية</button>
        <button className={view === 'commitments' ? 'active' : ''} onClick={() => nav('commitments')}>أقساطي</button>
        <button className={view === 'check' ? 'active' : ''} onClick={() => nav('check')}>فحص قسط جديد</button>
      </nav>
      <div className="agdar-top-note"><i/> مساحة شخصية لفهم أهدى</div>
    </header>
    <main className="agdar-main agdar-wrap">
      {view === 'home' && <HomeView
        salary={salary} salaryEdit={salaryEdit} setSalaryEdit={setSalaryEdit} saveSalary={saveSalary}
        expenses={expenses} expensesTotal={expensesTotal} expenseName={expenseName} setExpenseName={setExpenseName}
        expenseAmount={expenseAmount} setExpenseAmount={setExpenseAmount} saveExpense={saveExpense}
        expenseEdit={expenseEdit} setExpenseEdit={setExpenseEdit} setExpenses={setExpenses}
        currentTotal={currentTotal} beforeNew={beforeNew} commitments={commitments} nav={nav}
        message={message} error={error}
      />}
      {view === 'commitments' && <CommitmentsView
        commitments={commitments} setCommitments={setCommitments} commitmentName={commitmentName} setCommitmentName={setCommitmentName}
        commitmentKind={commitmentKind} setCommitmentKind={setCommitmentKind} commitmentAmount={commitmentAmount} setCommitmentAmount={setCommitmentAmount}
        commitmentDate={commitmentDate} setCommitmentDate={setCommitmentDate} saveCommitment={saveCommitment}
        commitmentEdit={commitmentEdit} setCommitmentEdit={setCommitmentEdit} beginEdit={beginCommitmentEdit} message={message} error={error}
        currentTotal={currentTotal}
      />}
      {view === 'check' && <section>
        <div className="agdar-page-head"><div><div className="agdar-eyebrow">قراءة توعوية على أرقامك</div><h1>فحص قسط جديد</h1><p>جرّب أثر القسط على ميزانيتك، ثم راجع الأشهر القادمة أو قارن أكثر من احتمال.</p></div><span className="agdar-demo">بيانات تجريبية قابلة للتعديل</span></div>
        <div className="agdar-subnav" role="tablist" aria-label="تجربة القسط">
          <button role="tab" aria-selected={tab === 'assessment'} className={tab === 'assessment' ? 'active' : ''} onClick={() => setTab('assessment')}>نتيجة الفحص</button>
          <button role="tab" aria-selected={tab === 'projection'} className={tab === 'projection' ? 'active' : ''} onClick={() => setTab('projection')}>التوقع الشهري</button>
          <button role="tab" aria-selected={tab === 'compare'} className={tab === 'compare' ? 'active' : ''} onClick={() => setTab('compare')}>ماذا لو؟</button>
        </div>
        {tab === 'assessment' && <AssessmentView amount={installmentAmount} setAmount={setInstallmentAmount} months={installmentMonths} setMonths={setInstallmentMonths} result={assessment} beforeNew={beforeNew} salary={Number(salary)} expenses={expensesTotal} currentTotal={currentTotal} setHasAssessment={setHasAssessment} />}
        {tab === 'projection' && <ProjectionView rows={projection} term={Number(installmentMonths) || 12} />}
        {tab === 'compare' && <CompareView options={options} setOptions={setOptions} name={optionName} setName={setOptionName} amount={optionAmount} setAmount={setOptionAmount} months={optionMonths} setMonths={setOptionMonths} onSubmit={saveOption} editId={optionEdit} setEditId={setOptionEdit} edit={beginOptionEdit} salary={Number(salary)} expenses={expensesTotal} currentTotal={currentTotal} />}
        {error && view === 'check' && <p className="agdar-error" role="alert">{error}</p>}
        {message && view === 'check' && <p className="agdar-success" role="status">{message}</p>}
      </section>}
    </main>
    <footer className="agdar-footer agdar-wrap"><span>أقدر؟ · مساحة للتوعية المالية الشخصية</span><span>الكويت · الدينار الكويتي</span></footer>
    <nav className="agdar-mobile-nav" aria-label="التنقل الرئيسي">
      <button className={view === 'home' ? 'active' : ''} onClick={() => nav('home')}>الرئيسية</button>
      <button className={view === 'commitments' ? 'active' : ''} onClick={() => nav('commitments')}>أقساطي</button>
      <button className={view === 'check' ? 'active' : ''} onClick={() => nav('check')}>فحص قسط جديد</button>
    </nav>
  </div>;
}

function HomeView(props: {
  salary: string; salaryEdit: string; setSalaryEdit: (v: string) => void; saveSalary: (e: FormEvent) => void;
  expenses: Expense[]; expensesTotal: number; expenseName: string; setExpenseName: (v: string) => void;
  expenseAmount: string; setExpenseAmount: (v: string) => void; saveExpense: (e: FormEvent) => void;
  expenseEdit: string | null; setExpenseEdit: (v: string | null) => void; setExpenses: (fn: (items: Expense[]) => Expense[]) => void;
  currentTotal: number; beforeNew: number; commitments: Commitment[]; nav: (v: View) => void; message: string; error: string;
}) {
  const [pendingExpenseRemoval, setPendingExpenseRemoval] = useState<string | null>(null);
  return <>
    <div className="agdar-page-head"><div><div className="agdar-eyebrow">صورتك المالية، ببساطة</div><h1>خلّ الصورة تبين.</h1><p>ابدأ من دخلك ومصاريفك والتزاماتك الحالية. أرقام المثال هنا للتوضيح فقط.</p></div><span className="agdar-demo">بيانات تجريبية</span></div>
    <div className="agdar-summary" aria-label="ملخص الوضع المالي">
      <Stat label="الراتب الشهري" value={money(Number(props.salary))}/>
      <Stat label="المصاريف الأساسية" value={money(props.expensesTotal)}/>
      <Stat label="الأقساط الحالية" value={money(props.currentTotal)}/>
      <Stat label="المبلغ المتبقي" value={money(props.beforeNew)} note="بعد طرح المصاريف والأقساط"/>
    </div>
    <div className="agdar-layout">
      <div>
        <section className="agdar-home-hero">
          <div className="agdar-eyebrow">قبل لا تلتزم، اعرف إذا تقدر.</div>
          <h2>قرار أوضح يبدأ من أرقامك.</h2>
          <p>شوف أثر الالتزامات على دخلك الشهري، بدون وعود أو أحكام. الحساب للتوعية الشخصية فقط.</p>
          <div className="agdar-hero-actions"><button className="agdar-primary" onClick={() => props.nav('check')}>افحص قسط جديد</button><button className="agdar-inline-link" onClick={() => props.nav('commitments')}>راجع أقساطك الحالية</button></div>
        </section>
        <section className="agdar-panel" style={{ marginTop: 14 }}>
          <div className="agdar-panel-title"><div><h2>كيف وصلنا للمبلغ المتبقي؟</h2><p>الحساب مباشر ويشمل الالتزامات السارية في هذا الشهر.</p></div></div>
          <div className="agdar-equation"><span>الراتب</span><b>{money(Number(props.salary))}</b><em>−</em><span>المصاريف الأساسية</span><b>{money(props.expensesTotal)}</b><em>−</em><span>الأقساط الحالية</span><b>{money(props.currentTotal)}</b><em>=</em><b>{money(props.beforeNew)}</b></div>
          <div className="agdar-notice" style={{ marginTop: 14 }}>أداة للتوعية وفهم الصورة المالية الشخصية. لا تمثل موافقة ائتمانية أو معيارًا رسميًا.</div>
        </section>
      </div>
      <div>
        <section className="agdar-panel">
          <div className="agdar-panel-title"><div><h2>الدخل الشهري</h2><p>عدّل قيمة المثال لتجربة الحساب.</p></div></div>
          <form onSubmit={props.saveSalary}>
            <Field label="الراتب الشهري" type="number" min={0} step="0.001" value={props.salaryEdit} onChange={props.setSalaryEdit} suffix="د.ك"/>
            <div className="agdar-form-actions"><button className="agdar-primary" type="submit">حفظ الراتب</button></div>
          </form>
        </section>
        <section className="agdar-panel" style={{ marginTop: 14 }}>
          <div className="agdar-panel-title"><div><h2>المصاريف الأساسية</h2><p>المجموع الحالي: <b>{money(props.expensesTotal)}</b></p></div></div>
          <form onSubmit={props.saveExpense}>
            <div className="agdar-form-grid">
              <Field label="اسم المصروف" value={props.expenseName} onChange={props.setExpenseName} placeholder="مثال: السكن"/>
              <Field label="المبلغ الشهري" type="number" min={0} step="0.001" value={props.expenseAmount} onChange={props.setExpenseAmount} suffix="د.ك"/>
            </div>
            <div className="agdar-form-actions"><button className="agdar-primary" type="submit">{props.expenseEdit ? 'حفظ التعديل' : 'إضافة مصروف'}</button>{props.expenseEdit && <button type="button" className="agdar-quiet" onClick={() => { props.setExpenseEdit(null); props.setExpenseName(''); props.setExpenseAmount(''); }}>إلغاء</button>}</div>
          </form>
          {props.error && <p className="agdar-error" role="alert">{props.error}</p>}
          {props.message && <p className="agdar-success" role="status">{props.message}</p>}
          <div className="agdar-expense-list">{props.expenses.length ? props.expenses.map(item => <div key={item.id}>
            <div className="agdar-row"><div className="agdar-row-main"><strong>{item.name}</strong><small>مصروف شهري أساسي</small></div><div className="agdar-row-end"><strong>{money(item.amount)}</strong><div className="agdar-actions">
              <button className="agdar-text-button" onClick={() => { props.setExpenseEdit(item.id); props.setExpenseName(item.name); props.setExpenseAmount(String(item.amount)); }}>تعديل</button>
              <button className="agdar-text-button" onClick={() => setPendingExpenseRemoval(item.id)}>إزالة</button>
            </div></div></div>
            {pendingExpenseRemoval === item.id && <InlineConfirm label={`إزالة المصروف «${item.name}»؟`} onCancel={() => setPendingExpenseRemoval(null)} onConfirm={() => { props.setExpenses(rows => rows.filter(row => row.id !== item.id)); setPendingExpenseRemoval(null); }}/>}
          </div>) : <div className="agdar-empty">لا توجد مصاريف مضافة. أضف ما يتكرر كل شهر.</div>}</div>
        </section>
      </div>
    </div>
    <div className="agdar-pill-row"><span className="agdar-pill">{props.commitments.length} التزامات مسجلة</span><span className="agdar-pill">احتساب حتى شهر الدفعة الأخيرة</span></div>
  </>;
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="agdar-stat"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>;
}

function CommitmentsView(props: {
  commitments: Commitment[]; setCommitments: (fn: (items: Commitment[]) => Commitment[]) => void;
  commitmentName: string; setCommitmentName: (v: string) => void; commitmentKind: string; setCommitmentKind: (v: string) => void;
  commitmentAmount: string; setCommitmentAmount: (v: string) => void; commitmentDate: string; setCommitmentDate: (v: string) => void;
  saveCommitment: (e: FormEvent) => void; commitmentEdit: string | null; setCommitmentEdit: (v: string | null) => void;
  beginEdit: (item: Commitment) => void; message: string; error: string; currentTotal: number;
}) {
  const [pendingRemoval, setPendingRemoval] = useState<string | null>(null);
  return <section>
    <div className="agdar-page-head"><div><div className="agdar-eyebrow">الالتزامات القائمة</div><h1>أقساطك، شهر بشهر.</h1><p>أضف التزاماتك الحالية حتى تظهر في الحساب. يبقى القسط محسوبًا خلال شهر الدفعة الأخيرة فقط.</p></div><span className="agdar-demo">بيانات تجريبية قابلة للتعديل</span></div>
    <div className="agdar-summary"><Stat label="الأقساط السارية هذا الشهر" value={money(props.currentTotal)}/><Stat label="عدد الالتزامات" value={num(props.commitments.length)}/></div>
    <div className="agdar-check-grid">
      <section className="agdar-panel">
        <div className="agdar-panel-title"><div><h2>{props.commitmentEdit ? 'تعديل التزام' : 'إضافة التزام قائم'}</h2><p>أدخل المبلغ الشهري وتاريخ آخر دفعة.</p></div></div>
        <form onSubmit={props.saveCommitment} className="agdar-form-grid">
          <Field label="اسم الالتزام" value={props.commitmentName} onChange={props.setCommitmentName} placeholder="مثال: قسط السيارة"/>
          <SelectField label="نوع الالتزام" value={props.commitmentKind} options={kindNames} onChange={props.setCommitmentKind}/>
          <Field label="المبلغ الشهري" type="number" min={0} step="0.001" value={props.commitmentAmount} onChange={props.setCommitmentAmount} suffix="د.ك"/>
          <Field label="شهر الدفعة الأخيرة" type="month" value={props.commitmentDate} onChange={props.setCommitmentDate}/>
          <div className="agdar-form-actions" style={{ gridColumn: '1 / -1', marginTop: 0 }}>
            <button className="agdar-primary" type="submit">{props.commitmentEdit ? 'حفظ التعديل' : 'إضافة الالتزام'}</button>
            {props.commitmentEdit && <button className="agdar-quiet" type="button" onClick={() => { props.setCommitmentEdit(null); props.setCommitmentName(''); props.setCommitmentAmount(''); }}>إلغاء</button>}
          </div>
        </form>
        {props.error && <p className="agdar-error" role="alert">{props.error}</p>}
        {props.message && <p className="agdar-success" role="status">{props.message}</p>}
      </section>
      <section className="agdar-panel">
        <div className="agdar-panel-title"><div><h2>الالتزامات المسجلة</h2><p>المبلغ المحسوب حاليًا: <b>{money(props.currentTotal)}</b></p></div></div>
        {props.commitments.length ? props.commitments.map(item => <div key={item.id}>
          <div className="agdar-row">
            <div className="agdar-row-main"><strong>{item.name}</strong><small>{item.kind} · آخر دفعة: {item.finalMonth}</small></div>
            <div className="agdar-row-end"><strong>{money(item.amount)} شهريًا</strong><div className="agdar-actions">
              <button className="agdar-text-button" onClick={() => props.beginEdit(item)}>تعديل</button>
              <button className="agdar-text-button" onClick={() => setPendingRemoval(item.id)}>إزالة</button>
            </div></div>
          </div>
          {pendingRemoval === item.id && <InlineConfirm label={`إزالة الالتزام «${item.name}»؟`} onCancel={() => setPendingRemoval(null)} onConfirm={() => { props.setCommitments(rows => rows.filter(row => row.id !== item.id)); setPendingRemoval(null); }}/>}
        </div>) : <div className="agdar-empty">لم تضف أي التزامات بعد. أضف ما تدفعه حاليًا كل شهر.</div>}
      </section>
    </div>
  </section>;
}

function AssessmentView(props: {
  amount: string; setAmount: (v: string) => void; months: string; setMonths: (v: string) => void;
  result: Assessment | null; beforeNew: number; salary: number; expenses: number; currentTotal: number;
  setHasAssessment: (v: boolean) => void;
}) {
  const result = props.result;
  return <div className="agdar-check-grid">
    <section className="agdar-panel">
      <div className="agdar-panel-title"><div><h2>تفاصيل القسط المقترح</h2><p>غيّر المبلغ أو المدة وشاهد أثرهما على المتبقي الشهري.</p></div></div>
      <div className="agdar-form-grid">
        <Field label="القسط الشهري" type="number" min={0} step="0.001" value={props.amount} onChange={value => { props.setAmount(value); props.setHasAssessment(true); }} suffix="د.ك"/>
        <Field label="مدة القسط بالأشهر" type="number" min={1} max={600} step="1" value={props.months} onChange={value => { props.setMonths(value); props.setHasAssessment(true); }}/>
      </div>
      <div className="agdar-form-actions"><button className="agdar-primary" onClick={() => props.setHasAssessment(true)}>احسب الأثر</button></div>
      <div className="agdar-equation"><span>المتبقي قبل القسط</span><b>{money(props.beforeNew)}</b><em>−</em><span>القسط المقترح</span><b>{money(Number(props.amount) || 0)}</b></div>
      <p className="agdar-hint">هذا تقييم توعوي للمقارنة الشخصية، وليس حدًا رسميًا أو موافقة ائتمانية.</p>
    </section>
    <section className="agdar-panel">
      <div className="agdar-panel-title"><div><h2>نتيجة الفحص وأسبابها</h2><p>تُحسب النسبة من الراتب بعد المصاريف والأقساط الحالية والقسط المقترح.</p></div></div>
      {props.salary <= 0 ? <div className="agdar-empty">أدخل راتبًا أكبر من صفر في الرئيسية حتى تظهر النسبة.</div> : result ? <>
        <div className={`agdar-result-hero ${result.rating}`}>
          <div className="agdar-result-top"><Status rating={result.rating}/><strong>{num(result.percent)}٪</strong></div>
          <p>يبقى من الراتب بعد المصاريف والالتزامات والقسط المقترح.</p>
        </div>
        <div className="agdar-metrics">
          <Metric label="الراتب الشهري" value={money(props.salary)}/>
          <Metric label="المصاريف الأساسية" value={money(props.expenses)}/>
          <Metric label="الأقساط الحالية" value={money(props.currentTotal)}/>
          <Metric label="المتبقي قبل القسط" value={money(props.beforeNew)}/>
          <Metric label="القسط المقترح" value={money(Number(props.amount) || 0)}/>
          <Metric label="المتبقي بعد القسط" value={money(result.remaining)}/>
          <Metric label="مدة القسط" value={`${num(Number(props.months) || 0)} شهر`}/>
        </div>
        <div className="agdar-reason"><strong>ليش ظهرت هالقراءة؟</strong><p>{result.rating === 'green' ? 'المتبقي ٤٠٪ أو أكثر من الراتب بعد احتساب المصاريف والالتزامات والقسط المقترح.' : result.rating === 'yellow' ? 'المتبقي ٢٠٪ أو أكثر وأقل من ٤٠٪ من الراتب بعد احتساب الالتزامات.' : 'المتبقي أقل من ٢٠٪ من الراتب، أو يساوي صفرًا أو أقل. راجع أثر الأرقام على ميزانيتك.'}</p></div>
      </> : <div className="agdar-empty">أدخل تفاصيل الخيار لعرض نتيجة الحساب.</div>}
    </section>
  </div>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="agdar-metric"><span>{label}</span><strong>{value}</strong></div>;
}

function ProjectionView({ rows, term }: { rows: { date: Date; active: number; remaining: number; percent: number; rating: Rating }[]; term: number }) {
  return <section className="agdar-panel">
    <div className="agdar-panel-title"><div><h2>المتبقي المتوقع شهرًا بعد شهر</h2><p>يعرض كامل مدة القسط ({num(term)} شهرًا) في مساحة قابلة للتمرير. ينتهي الالتزام القائم بعد احتسابه في شهر الدفعة الأخيرة.</p></div></div>
    <div className="agdar-projection-scroll" role="region" aria-label={`التوقع الشهري لمدة ${num(term)} شهرًا`} tabIndex={0}>
    <div className="agdar-projection">
      {rows.map((row, index) => <div className="agdar-month-row" key={monthKey(row.date)}>
        <div><strong>{monthLabel(row.date)}</strong><br/><small>التزامات قائمة {money(row.active)}</small></div>
        <div className="agdar-meter" aria-label={`النسبة المتبقية ${num(row.percent)} بالمئة`}><span style={{ width: `${Math.max(0, Math.min(row.percent, 100))}%`, opacity: index === 0 ? 1 : .82 }}/></div>
        <div className="agdar-month-value"><b>{money(row.remaining)}</b><Status rating={row.rating}/></div>
      </div>)}
    </div>
    </div>
    <p className="agdar-hint">النسبة = (الراتب − المصاريف الأساسية − الأقساط السارية − القسط المقترح) ÷ الراتب.</p>
  </section>;
}

function CompareView(props: {
  options: Option[]; setOptions: (fn: (items: Option[]) => Option[]) => void; name: string; setName: (v: string) => void;
  amount: string; setAmount: (v: string) => void; months: string; setMonths: (v: string) => void;
  onSubmit: (e: FormEvent) => void; editId: string | null; setEditId: (v: string | null) => void; edit: (item: Option) => void;
  salary: number; expenses: number; currentTotal: number;
}) {
  const [pendingRemoval, setPendingRemoval] = useState<string | null>(null);
  return <div className="agdar-check-grid">
    <section className="agdar-panel">
      <div className="agdar-panel-title"><div><h2>{props.editId ? 'تعديل خيار' : 'أضف خيارًا للمقارنة'}</h2><p>قارن أثر كل قسط على الميزانية نفسها.</p></div></div>
      <form onSubmit={props.onSubmit}>
        <div className="agdar-form-grid">
          <Field label="اسم الخيار" value={props.name} onChange={props.setName} placeholder="مثال: قسط أقل"/>
          <Field label="القسط الشهري" type="number" min={0} step="0.001" value={props.amount} onChange={props.setAmount} suffix="د.ك"/>
          <Field label="المدة بالأشهر" type="number" min={1} max={600} step="1" value={props.months} onChange={props.setMonths}/>
        </div>
        <div className="agdar-form-actions"><button type="submit" className="agdar-primary">{props.editId ? 'حفظ التعديل' : 'إضافة خيار'}</button>
          {props.editId && <button type="button" className="agdar-quiet" onClick={() => { props.setEditId(null); props.setName(''); props.setAmount(''); props.setMonths(''); }}>إلغاء</button>}
        </div>
      </form>
      <p className="agdar-hint">مجموع الأقساط = القسط الشهري × المدة. المقارنة لا تتضمن رسومًا أو تكاليف أخرى.</p>
    </section>
    <section className="agdar-panel">
      <div className="agdar-table-head"><div><h2 style={{ margin: 0 }}>أثر الخيارات</h2><p className="agdar-hint" style={{ margin: '4px 0 0' }}>تُعرض القيم على بيانات الميزانية الحالية.</p></div></div>
      {props.options.length ? <div className="agdar-option-grid">{props.options.map(option => {
        const remaining = props.salary - props.expenses - props.currentTotal - option.amount;
        const percent = props.salary > 0 ? remaining / props.salary * 100 : 0;
        const rating = ratingFor(percent);
        return <article className="agdar-option" key={option.id}>
          <h3>{option.name}</h3><div className="agdar-option-duration">لمدة {num(option.months)} شهرًا</div>
          <div className="agdar-option-main">{money(option.amount)}<small> / شهريًا</small></div>
          <div className="agdar-option-line"><span>المتبقي شهريًا</span><b>{money(remaining)}</b></div>
          <div className="agdar-option-line"><span>النسبة المتبقية</span><b>{num(percent)}٪</b></div>
          <div className="agdar-option-line"><span>مجموع الأقساط</span><b>{money(option.amount * option.months)}</b></div>
          <Status rating={rating}/>
          <p className="agdar-hint">المؤشر محسوب من الراتب بعد المصاريف والالتزامات الحالية.</p>
          <div className="agdar-form-actions"><button className="agdar-text-button" onClick={() => props.edit(option)}>تعديل</button><button className="agdar-text-button" onClick={() => setPendingRemoval(option.id)}>إزالة</button></div>
          {pendingRemoval === option.id && <InlineConfirm label={`إزالة «${option.name}» من المقارنة؟`} onCancel={() => setPendingRemoval(null)} onConfirm={() => { props.setOptions(items => items.filter(item => item.id !== option.id)); setPendingRemoval(null); }}/>}
        </article>;
      })}</div> : <div className="agdar-empty">أضف خيارين أو أكثر لتظهر المقارنة.</div>}
    </section>
  </div>;
}

function InlineConfirm({ label, onConfirm, onCancel }: { label: string; onConfirm: () => void; onCancel: () => void }) {
  return <div className="agdar-confirm" role="group" aria-label={label}>
    <span>{label}</span>
    <div className="agdar-actions">
      <button type="button" className="agdar-quiet" onClick={onCancel}>إلغاء</button>
      <button type="button" className="agdar-danger" onClick={onConfirm}>تأكيد الإزالة</button>
    </div>
  </div>;
}
