import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';
import { useLocale } from '@/features/preferences/LocaleProvider';

export default function NotFound() {
  const { locale, dir, t } = useLocale();
  return (
    <main className="not-found-page min-h-screen w-full flex items-center justify-center bg-background text-foreground" lang={locale} dir={dir}>
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold">
              {t('404 Page Not Found')}
            </h1>
          </div>

          <p className="mt-4 text-sm">
            {t('Did you forget to add the page to the router?')}
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
