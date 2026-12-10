import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { IntlProvider, useTranslations } from 'use-intl';
import { ArrowRight, ClipboardList, KanbanSquare, Lightbulb, LogOut, RotateCcw } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ProjectRequestForm } from '@/components/project-requests/project-request-form';
import { ProjectRequestModeration } from '@/components/project-requests/project-request-moderation';
import { TechBoard } from '@/components/tech-board/tech-board';
import { AccessGate } from '@/components/shell/access-gate';
import { cn } from '@/lib/utils';
import { resetDemo } from './api-demo';
import messages from '@/messages-pt.json';

type View = 'inicio' | 'solicitar' | 'moderacao' | 'kanban';
const VIEWS: View[] = ['inicio', 'solicitar', 'moderacao', 'kanban'];
const NAV = [
  { view: 'solicitar', icon: Lightbulb },
  { view: 'moderacao', icon: ClipboardList },
  { view: 'kanban', icon: KanbanSquare },
] as const;

const readView = (): View => {
  const h = location.hash.replace('#', '') as View;
  return VIEWS.includes(h) ? h : 'inicio';
};

function DemoBar({ view, onLogout, userLabel }: { view: View; onLogout?: () => void; userLabel?: string }) {
  const t = useTranslations('access');
  return (
    <header className="glass bg-white/5 backdrop-blur-xl border-b border-white/10 px-4 md:px-10 py-3 flex flex-wrap items-center justify-between gap-3 text-white">
      <a href="#inicio" className="flex items-center gap-3">
        <span className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
          <Lightbulb className="w-5 h-5 text-white" />
        </span>
        <span className="font-bold text-lg">Zion</span>
        <span className="text-xs text-amber-200 bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 rounded-full">Demonstração</span>
      </a>
      <nav className="flex flex-wrap items-center gap-1">
        {NAV.map(({ view: v, icon: Icon }) => (
          <a
            key={v}
            href={`#${v}`}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white transition-colors',
              view === v && 'bg-white/10 text-white'
            )}
          >
            <Icon className="w-4 h-4" />
            {t(`nav.${v}`)}
          </a>
        ))}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title={t('logout')}
            className="ml-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/10 hover:text-white"
          >
            {userLabel && <span className="hidden sm:inline">{userLabel}</span>}
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </nav>
    </header>
  );
}

function Page({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <main className="flex-1 p-4 md:p-10">
      <div className="max-w-7xl mx-auto space-y-2">
        <header className="pb-10">
          <h1 className="text-3xl font-bold text-white mb-2">{title}</h1>
          {description && <p className="text-white/60">{description}</p>}
        </header>
        {children}
      </div>
    </main>
  );
}

function Home() {
  const t = useTranslations('home');
  const ta = useTranslations('access');
  const [cleared, setCleared] = useState(false);
  return (
    <Page title={t('title')} description={t('subtitle')}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {NAV.map(({ view, icon: Icon }) => (
          <a key={view} href={`#${view}`} className="group">
            <Card className="glass bg-white/5 backdrop-blur-xl border border-white/10 h-full transition-colors group-hover:bg-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2 text-lg">
                  <Icon className="w-5 h-5 text-[#00b3a6]" />
                  {ta(`nav.${view}`)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-white/70">
                <p>{t(view)}</p>
                <span className="inline-flex items-center gap-1 text-[#00b3a6] group-hover:underline">
                  {t('open')} <ArrowRight className="w-4 h-4" />
                </span>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
      <div className="mt-8 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100 space-y-2">
        <p className="font-medium">Esta é uma demonstração.</p>
        <p className="text-amber-100/80">
          Os dados ficam só neste navegador, e qualquer senha entra na moderação e no Kanban. Já tem alguns exemplos
          para você testar: envie uma solicitação, aprove na moderação e veja o card aparecer no Backlog do Kanban.
        </p>
        <button
          type="button"
          onClick={() => {
            resetDemo();
            setCleared(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-amber-500/40 px-3 py-2 text-amber-100 hover:bg-amber-500/20"
        >
          <RotateCcw className="w-4 h-4" />
          {cleared ? 'Exemplos restaurados' : 'Recomeçar com os exemplos'}
        </button>
      </div>
    </Page>
  );
}

function App() {
  const [view, setView] = useState<View>(readView);
  const t = useTranslations('projectRequests');
  const ta = useTranslations('access');

  useEffect(() => {
    const onHash = () => {
      setView(readView());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div className="min-h-svh bg-[#09101C] text-white flex flex-col">
      {view === 'inicio' && (
        <>
          <DemoBar view={view} />
          <Home />
        </>
      )}
      {view === 'solicitar' && (
        <>
          <DemoBar view={view} />
          <Page title={t('form.pageTitle')} description={t('form.pageDescription')}>
            <ProjectRequestForm />
          </Page>
        </>
      )}
      {view === 'moderacao' && (
        <AccessGate role="moderacao" askName>
          {({ name, logout }) => (
            <>
              <DemoBar view={view} onLogout={logout} userLabel={ta('moderatingAs', { name })} />
              <Page title={t('moderation.pageTitle')} description={t('moderation.pageDescription')}>
                <ProjectRequestModeration moderatorName={name} />
              </Page>
            </>
          )}
        </AccessGate>
      )}
      {view === 'kanban' && (
        <>
          <DemoBar view={view} />
          <TechBoard />
        </>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IntlProvider locale="pt" messages={messages} timeZone="America/Sao_Paulo">
      <App />
      <Toaster />
    </IntlProvider>
  </StrictMode>
);
