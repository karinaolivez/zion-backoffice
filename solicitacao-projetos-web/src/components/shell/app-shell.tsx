'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardList, KanbanSquare, Lightbulb, LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/solicitar', key: 'solicitar', icon: Lightbulb },
  { href: '/moderacao', key: 'moderacao', icon: ClipboardList },
  { href: '/kanban', key: 'kanban', icon: KanbanSquare },
] as const;

/** Moldura das páginas (mesmo fundo e largura do backoffice, com barra no topo no lugar da sidebar) */
export function AppShell({
  children,
  onLogout,
  userLabel,
}: {
  children: React.ReactNode;
  onLogout?: () => void;
  userLabel?: string;
}) {
  const t = useTranslations('access');
  const pathname = usePathname();

  return (
    <div className="min-h-svh bg-[#09101C] text-white flex flex-col">
      <header className="glass bg-white/5 backdrop-blur-xl border-b border-white/10 px-4 md:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3">
          <span className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
            <Lightbulb className="w-5 h-5 text-white" />
          </span>
          <span className="font-bold text-lg">Zion</span>
          <span className="text-xs text-white/60 bg-white/10 px-2 py-0.5 rounded-full">Projetos</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          {NAV.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white transition-colors',
                pathname?.startsWith(href) && 'bg-white/10 text-white'
              )}
            >
              <Icon className="w-4 h-4" />
              {t(`nav.${key}`)}
            </Link>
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
      <main className="flex-1 p-4 md:p-10">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="pb-10">
      <h1 className="text-3xl font-bold text-white mb-2">{title}</h1>
      {description && <p className="text-white/60">{description}</p>}
    </header>
  );
}
