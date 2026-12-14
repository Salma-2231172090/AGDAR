import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

function Home() {
  return (
    <main className="aqdar-page" dir="rtl" lang="ar">
      <header className="page-shell topbar">
        <div className="brand" aria-label="أقدر؟">
          <span className="brand-mark" aria-hidden="true">؟</span>
          <span className="brand-name">أقدر؟</span>
        </div>
        <div className="top-note">
          <span className="top-note-dot" aria-hidden="true" />
          <span>مساحة مالية لك، وبس</span>
        </div>
      </header>

      <section className="page-shell hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow">على قدّ يومك، وعلى قدّ دخلك</div>
          <h1 id="hero-title">
            راتبك له <span className="highlight">أكثر من وجه.</span>
            <br />
            خلّك عارفهم.
          </h1>
          <p className="hero-description">
            أول راتب يفتح لك أبواب وايد. «أقدر؟» يساعدك تشوف مصاريفك والتزاماتك
            مثل ما هي، عشان تكون قراراتك أقرب لواقعك.
          </p>
          <div className="hero-actions">
            <a className="main-cta" href="#start" data-testid="link-start-guide">
              <span>خلّنا نبدأ بهدوء</span>
              <span className="cta-arrow" aria-hidden="true">←</span>
            </a>
            <span className="microcopy">خطوة بسيطة لفهم أوضح</span>
          </div>
        </div>

        <div className="hero-art" aria-label="تصوّر بسيط لتفاصيل الشهر" role="img">
          <div className="art-orbit" aria-hidden="true" />
          <div className="art-sun" aria-hidden="true" />
          <div className="art-shape" aria-hidden="true" />
          <div className="art-index" aria-hidden="true">MONTHLY NOTES · 01</div>
          <div className="floating-note" aria-hidden="true">
            مو كل اللي ينزل بالحساب
            <br />
            يكون متاح للصرف.
          </div>
          <div className="ledger-card" aria-hidden="true">
            <div className="ledger-top">
              <span className="ledger-label">ملاحظات الشهر</span>
              <span className="ledger-month">KUWAIT · KD</span>
            </div>
            <div className="ledger-title">خلّ الصورة تبين</div>
            <div className="ledger-row">
              <span>الدخل الشهري</span>
              <span className="ledger-amount">د.ك ـــــ</span>
            </div>
            <div className="ledger-row">
              <span>مصاريف ثابتة</span>
              <span className="ledger-amount muted">د.ك ـــــ</span>
            </div>
            <div className="ledger-row">
              <span>أقساط قائمة</span>
              <span className="ledger-amount muted">د.ك ـــــ</span>
            </div>
            <div className="ledger-bottom">كل شهر له ظروفه. ابدأ من أرقامك أنت.</div>
          </div>
        </div>
      </section>

      <section className="intro-band" aria-label="عن أقدر">
        <div className="page-shell intro-inner">
          <div>
            <div className="section-kicker">A LITTLE CLARITY</div>
            <h2>مو مطلوب منك تعرف كل شي من أول يوم.</h2>
          </div>
          <p>
            بس لما تعرف شنو يدخل، وشنو يطلع، وشنو مرتبط عليك كل شهر، تصير
            الصورة أهدى. «أقدر؟» مساحة شخصية للتوعية المالية، مو دعوة للاقتراض
            ولا وعد بنتيجة معيّنة.
          </p>
        </div>
      </section>

      <section className="page-shell start-section" id="start" aria-labelledby="start-title">
        <div className="start-heading">
          <div>
            <div className="section-kicker">START WHERE YOU ARE</div>
            <h2 id="start-title">خلّها واضحة، مو معقّدة.</h2>
          </div>
          <p>
            فهم وضعك يبدأ من تفاصيل تعرفها أصلًا. خذها وحدة وحدة، وعلى راحتك.
          </p>
        </div>

        <div className="guide-row">
          <article className="guide-item">
            <span className="guide-number">01 / IN</span>
            <span className="guide-mark" aria-hidden="true">＋</span>
            <h3>اعرف دخلك</h3>
            <p>ابدأ بالمبلغ اللي ينزل لك بالشهر، بعد أي استقطاعات ثابتة.</p>
          </article>
          <article className="guide-item">
            <span className="guide-number">02 / OUT</span>
            <span className="guide-mark" aria-hidden="true">−</span>
            <h3>لاحظ مصاريفك</h3>
            <p>فرّق بين الأشياء الضرورية، والمبالغ اللي تتغير من شهر لي شهر.</p>
          </article>
          <article className="guide-item">
            <span className="guide-number">03 / COMMITMENTS</span>
            <span className="guide-mark" aria-hidden="true">＝</span>
            <h3>تذكّر التزاماتك</h3>
            <p>حط الأقساط والدفعات القائمة في بالك، قبل أي قرار مالي جديد.</p>
          </article>
        </div>

        <aside className="quiet-note">
          «أقدر؟» للتوعية وفهم الصورة المالية الشخصية فقط. لا يقدّم توصية
          ائتمانية، ولا يضمن قبول طلب أو نتيجة مالية.
        </aside>
      </section>

      <footer className="page-shell footer">
        <span className="footer-brand">أقدر؟</span>
        <span className="footer-note">مساحتك لفهم أهدى لفلوسك.</span>
        <span>الكويت · الدينار الكويتي</span>
      </footer>
    </main>
  );
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
