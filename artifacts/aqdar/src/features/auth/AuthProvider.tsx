import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { AuthField, AuthView } from './AuthPanel';
import { supabaseClient, supabaseConfigured } from '@/lib/supabase';

type AuthMessage = { kind: 'error' | 'success'; text: string };

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  busy: boolean;
  view: AuthView;
  email: string;
  message: AuthMessage | null;
  fieldErrors: Partial<Record<AuthField, string>>;
  setView: (view: AuthView) => void;
  continueAsGuest: () => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string) => Promise<boolean>;
  startGuestEmailVerification: (email: string) => Promise<boolean>;
  setPassword: (password: string, expectedEmail: string) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<boolean>;
  signOut: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function authCallbackUrl(flow?: 'signup' | 'guest-link' | 'recovery', userId?: string) {
  const basePath = new URL(import.meta.env.BASE_URL, window.location.origin).pathname.replace(/\/$/, '');
  const url = new URL(`${basePath}/auth/callback`, window.location.origin);
  if (flow) url.searchParams.set('flow', flow);
  if (userId) url.searchParams.set('uid', userId);
  return url.toString();
}

function readableAuthError(error: unknown): { text: string; field?: AuthField } {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (message.includes('supabase') && message.includes('غير مكتمل')) {
    return { text: 'إعداد اتصال الحسابات غير مكتمل. تحقق من متغيرات البيئة في التطبيق.' };
  }
  if (
    message.includes('already registered') ||
    message.includes('already been registered') ||
    message.includes('already exists') ||
    message.includes('identity_already_exists') ||
    message.includes('user_already_exists')
  ) {
    return {
      text: 'هذا البريد مرتبط بحساب موجود. سجّل الدخول إلى الحساب الموجود؛ لن ننقل بيانات الضيف تلقائيًا.',
      field: 'email',
    };
  }
  if (message.includes('invalid login credentials') || message.includes('invalid credentials')) {
    return { text: 'البريد الإلكتروني أو كلمة المرور غير صحيحين.' };
  }
  if (message.includes('email not confirmed') || message.includes('email_not_confirmed')) {
    return { text: 'أكّد بريدك الإلكتروني من الرسالة التي وصلتك، ثم سجّل الدخول.' };
  }
  if (message.includes('password') && (message.includes('weak') || message.includes('short') || message.includes('least'))) {
    return { text: 'كلمة المرور لا تحقق الحد المطلوب. استخدم ٨ أحرف على الأقل.', field: 'password' };
  }
  if (message.includes('rate limit') || message.includes('too many')) {
    return { text: 'وصلت إلى حد المحاولات مؤقتًا. انتظر قليلًا ثم حاول مرة أخرى.' };
  }
  if (
    (message.includes('anonymous') || message.includes('anonymous sign-in')) &&
    (message.includes('disabled') || message.includes('not enabled'))
  ) {
    return { text: 'دخول الضيف غير مفعّل في إعدادات Supabase. فعّل Anonymous Sign-Ins ثم حاول مرة أخرى.' };
  }
  if (
    (message.includes('identity linking') || message.includes('manual linking')) &&
    (message.includes('disabled') || message.includes('not enabled'))
  ) {
    return { text: 'ربط حساب الضيف غير مفعّل في إعدادات Supabase. فعّل Manual Linking لإكمال التحويل.' };
  }
  if (message.includes('captcha')) {
    return { text: 'تعذر إكمال التحقق الأمني. حاول مرة أخرى أو راجع إعدادات الحماية.' };
  }
  if (message.includes('not anonymous')) {
    return { text: 'لا يمكن ربط البريد بهذه الجلسة. سجّل الدخول أو ابدأ تجربة ضيف جديدة.' };
  }
  if (message.startsWith('app:')) {
    return { text: error instanceof Error ? error.message.slice(4).trim() : 'تعذر إكمال الطلب.' };
  }
  return { text: 'تعذر إكمال الطلب. تحقق من اتصالك وإعدادات البريد، ثم حاول مرة أخرى.' };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [guestLinkUserId, setGuestLinkUserId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('uid'),
  );
  const callbackFlow = useRef<string | null>(
    new URLSearchParams(window.location.search).get('flow'),
  );
  const callbackUserId = useRef<string | null>(
    new URLSearchParams(window.location.search).get('uid'),
  );
  const [view, setViewState] = useState<AuthView>(() => {
    const flow = new URLSearchParams(window.location.search).get('flow');
    return flow === 'recovery' ? 'set-password' : 'welcome';
  });
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<AuthMessage | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AuthField, string>>>({});

  const setView = useCallback((nextView: AuthView) => {
    setViewState(nextView);
    setMessage(null);
    setFieldErrors({});
  }, []);

  useEffect(() => {
    if (!supabaseClient || !supabaseConfigured) {
      setLoading(false);
      setMessage({
        kind: 'error',
        text: 'إعداد اتصال الحسابات غير مكتمل. أضف عنوان Supabase ومفتاح Publishable في بيئة التطبيق.',
      });
      return;
    }

    let active = true;
    const flow = callbackFlow.current;
    const flowUserId = callbackUserId.current;
    const { data } = supabaseClient.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setLoading(false);

      if (event === 'SIGNED_OUT') {
        callbackFlow.current = null;
        setGuestLinkUserId(null);
        setViewState('welcome');
        return;
      }
      if (event === 'PASSWORD_RECOVERY' || callbackFlow.current === 'recovery') {
        callbackFlow.current = null;
        setViewState('set-password');
        return;
      }
      if (callbackFlow.current === 'guest-link' && nextSession) {
        if (!flowUserId || nextSession.user.id !== flowUserId) {
          callbackFlow.current = null;
          setGuestLinkUserId(null);
          setViewState('sign-in');
          setMessage({
            kind: 'error',
            text: 'لم تطابق جلسة الدخول هوية الضيف التي بدأت التحويل. لم نغيّر كلمة المرور أو ننقل البيانات.',
          });
          return;
        }
        if (nextSession.user.email_confirmed_at) {
          callbackFlow.current = null;
          setGuestLinkUserId(flowUserId);
          setEmail(nextSession.user.email ?? '');
          setViewState('set-password');
          setMessage({
            kind: 'success',
            text: 'تم التحقق من البريد. عيّن كلمة مرور لإكمال تحويل حساب الضيف.',
          });
          return;
        }
        callbackFlow.current = null;
        setGuestLinkUserId(flowUserId);
        setEmail(nextSession.user.email ?? '');
        setViewState('check-email');
        setMessage({
          kind: 'error',
          text: 'لم يكتمل التحقق من البريد بعد. افتح رسالة التأكيد ثم عُد إلى هذه الصفحة.',
        });
        return;
      }
      if (event === 'SIGNED_IN' && nextSession) {
        callbackFlow.current = null;
        setViewState('account');
      }
    });

    void supabaseClient.auth.getSession().then(({ data: result, error }) => {
      if (!active) return;
      if (error) {
        setMessage({ kind: 'error', text: 'تعذر استعادة جلسة الدخول. حاول تحديث الصفحة.' });
      }
      setSession(result.session);
      setLoading(false);
      if (flow === 'recovery') {
        callbackFlow.current = null;
        if (result.session) {
          setViewState('set-password');
        } else {
          setViewState('password-reset');
          setMessage({
            kind: 'error',
            text: 'لم نجد جلسة استعادة صالحة. قد يكون الرابط منتهيًا؛ اطلب رسالة إعادة تعيين جديدة.',
          });
        }
      } else if (flow === 'guest-link') {
        if (
          result.session &&
          (!flowUserId || result.session.user.id !== flowUserId)
        ) {
          callbackFlow.current = null;
          setGuestLinkUserId(null);
          setMessage({
            kind: 'error',
            text: 'لم تطابق جلسة الدخول هوية الضيف التي بدأت التحويل. لم نغيّر البيانات.',
          });
          setViewState('sign-in');
        } else if (result.session?.user.email_confirmed_at) {
          callbackFlow.current = null;
          setGuestLinkUserId(flowUserId);
          setEmail(result.session.user.email ?? '');
          setViewState('set-password');
        } else if (result.session) {
          callbackFlow.current = null;
          setGuestLinkUserId(flowUserId);
          setEmail(result.session.user.email ?? '');
          setViewState('check-email');
          setMessage({
            kind: 'error',
            text: 'لم يكتمل التحقق من البريد بعد. افتح رسالة التأكيد ثم عُد إلى هذه الصفحة.',
          });
        } else if (!result.session) {
          callbackFlow.current = null;
          setGuestLinkUserId(null);
          setMessage({
            kind: 'error',
            text: 'لم نجد جلسة الضيف لإكمال التحويل. افتح رسالة التحقق على الجهاز والمتصفح اللذين بدأت منهما التجربة.',
          });
          setViewState('sign-in');
        }
      } else if (flow === 'signup' && !result.session) {
        callbackFlow.current = null;
        setViewState('sign-in');
        setMessage({
          kind: 'success',
          text: 'تم تأكيد البريد. سجّل الدخول للمتابعة إلى بيانات حسابك.',
        });
      } else if (result.session) {
        callbackFlow.current = null;
        setViewState('account');
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const runAction = useCallback(
    async (action: () => Promise<void>, successText?: string) => {
      setBusy(true);
      setMessage(null);
      setFieldErrors({});
      try {
        await action();
        if (successText) setMessage({ kind: 'success', text: successText });
        return true;
      } catch (error) {
        const readable = readableAuthError(error);
        setMessage({ kind: 'error', text: readable.text });
        if (readable.field) setFieldErrors({ [readable.field]: readable.text });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const continueAsGuest = useCallback(
    () =>
      runAction(async () => {
        if (!supabaseClient) throw new Error('إعداد اتصال Supabase غير مكتمل.');
        const { data, error } = await supabaseClient.auth.signInAnonymously();
        if (error) throw error;
        if (!data.session) throw new Error('لم يتم إنشاء جلسة ضيف.');
        setSession(data.session);
        setGuestLinkUserId(null);
        setViewState('account');
      }),
    [runAction],
  );

  const signIn = useCallback(
    (address: string, password: string) =>
      runAction(async () => {
        if (!supabaseClient) throw new Error('إعداد اتصال Supabase غير مكتمل.');
        const normalizedEmail = address.trim().toLowerCase();
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        setEmail(normalizedEmail);
        setSession(data.session);
        setGuestLinkUserId(null);
        setViewState('account');
      }, 'تم تسجيل الدخول إلى حسابك.'),
    [runAction],
  );

  const register = useCallback(
    (address: string, password: string) =>
      runAction(async () => {
        if (!supabaseClient) throw new Error('إعداد اتصال Supabase غير مكتمل.');
        const normalizedEmail = address.trim().toLowerCase();
        const { data, error } = await supabaseClient.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: authCallbackUrl('signup') },
        });
        if (error) throw error;
        setEmail(normalizedEmail);
        setSession(data.session);
        setGuestLinkUserId(null);
        setViewState(data.session ? 'account' : 'check-email');
      }, 'إذا كان تأكيد البريد مفعّلًا، اتبع الرسالة التي وصلتك لإكمال التسجيل.'),
    [runAction],
  );

  const startGuestEmailVerification = useCallback(
    (address: string) =>
      runAction(async () => {
        if (!supabaseClient) throw new Error('إعداد اتصال Supabase غير مكتمل.');
        const { data: userData, error: userError } = await supabaseClient.auth.getUser();
        if (userError) throw userError;
        if (!userData.user?.is_anonymous) {
          throw new Error('APP:هذه الخطوة مخصصة لجلسة ضيف نشطة.');
        }
        const normalizedEmail = address.trim().toLowerCase();
        const { data, error } = await supabaseClient.auth.updateUser(
          { email: normalizedEmail },
          { emailRedirectTo: authCallbackUrl('guest-link', userData.user.id) },
        );
        if (error) throw error;
        if (data.user?.id !== userData.user.id) {
          throw new Error('APP:تعذر التأكد من بقاء هوية حساب الضيف نفسها.');
        }
        setGuestLinkUserId(userData.user.id);
        setEmail(normalizedEmail);
        setViewState('check-email');
      }, 'أرسلنا طلب التحقق. افتح الرسالة على الجهاز نفسه لإكمال ربط الحساب.'),
    [runAction],
  );

  const setPassword = useCallback(
    (password: string, expectedEmail: string) =>
      runAction(async () => {
        if (!supabaseClient) throw new Error('إعداد اتصال Supabase غير مكتمل.');
        const originalId = session?.user.id;
        if (!originalId) throw new Error('APP:لا توجد جلسة نشطة لإكمال الطلب.');

        const { data: userData, error: userError } = await supabaseClient.auth.getUser();
        if (userError) throw userError;
        if (!userData.user || userData.user.id !== originalId) {
          throw new Error('APP:تغيّرت الجلسة. سجّل الدخول مجددًا قبل تعيين كلمة المرور.');
        }
        if (guestLinkUserId && originalId !== guestLinkUserId) {
          throw new Error('APP:جلسة الحساب لا تطابق هوية الضيف التي بدأت التحويل.');
        }
        if (!userData.user.email_confirmed_at) {
          throw new Error('APP:أكّد البريد الإلكتروني أولًا من الرسالة التي وصلتك.');
        }
        if (
          expectedEmail.trim() &&
          userData.user.email?.toLowerCase() !== expectedEmail.trim().toLowerCase()
        ) {
          throw new Error('APP:البريد المؤكد لا يطابق البريد المفتوح في هذه الجلسة.');
        }

        const { error } = await supabaseClient.auth.updateUser({ password });
        if (error) throw error;
        const { data: refreshed, error: refreshError } =
          await supabaseClient.auth.refreshSession();
        if (refreshError) throw refreshError;
        if (refreshed.session?.user.id !== originalId) {
          throw new Error('APP:لم نتمكن من تأكيد استمرار الجلسة نفسها بعد التحديث.');
        }
        setSession(refreshed.session);
        setGuestLinkUserId(null);
        callbackFlow.current = null;
        setViewState('account');
      }, 'تم تحديث كلمة المرور وحفظ الحساب بالهوية نفسها.'),
    [runAction, session?.user.id, guestLinkUserId],
  );

  const requestPasswordReset = useCallback(
    (address: string) =>
      runAction(async () => {
        if (!supabaseClient) throw new Error('إعداد اتصال Supabase غير مكتمل.');
        const normalizedEmail = address.trim().toLowerCase();
        const { error } = await supabaseClient.auth.resetPasswordForEmail(
          normalizedEmail,
          { redirectTo: authCallbackUrl('recovery') },
        );
        if (error) throw error;
        setEmail(normalizedEmail);
        setViewState('check-email');
      }, 'إذا كان البريد مرتبطًا بحساب، فستصلك تعليمات إعادة تعيين كلمة المرور.'),
    [runAction],
  );

  const signOut = useCallback(
    () =>
      runAction(async () => {
        if (!supabaseClient) throw new Error('إعداد اتصال Supabase غير مكتمل.');
        const { error } = await supabaseClient.auth.signOut();
        if (error) throw error;
        setSession(null);
        setGuestLinkUserId(null);
        callbackFlow.current = null;
        setViewState('welcome');
        setMessage(null);
      }),
    [runAction],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      busy,
      view,
      email,
      message,
      fieldErrors,
      setView,
      continueAsGuest,
      signIn,
      register,
      startGuestEmailVerification,
      setPassword,
      requestPasswordReset,
      signOut,
    }),
    [
      session,
      loading,
      busy,
      view,
      email,
      message,
      fieldErrors,
      setView,
      continueAsGuest,
      signIn,
      register,
      startGuestEmailVerification,
      setPassword,
      requestPasswordReset,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
