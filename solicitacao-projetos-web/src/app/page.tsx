'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, ClipboardList, KanbanSquare, Lightbulb } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const ITEMS = [
  { href: '/solicitar', key: 'solicitar', icon: Lightbulb, color: 'text-yellow-400' },
  { href: '/moderacao', key: 'moderacao', icon: ClipboardList, color: 'text-blue-400' },
  { href: '/kanban', key: 'kanban', icon: KanbanSquare, color: 'text-[#008980]' },
] as const;

export default function HomePage() {
  const t = useTranslations('home');
  const ta = useTranslations('access');
  return (
    <AppShell>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {ITEMS.map(({ href, key, icon: Icon, color }) => (
          <Link key={href} href={href} className="group">
            <Card className="glass bg-white/5 backdrop-blur-xl border border-white/10 h-full transition-colors group-hover:bg-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2 text-lg">
                  <Icon className={`w-5 h-5 ${color}`} />
                  {ta(`nav.${key}`)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-white/70">
                <p>{t(key)}</p>
                <span className="inline-flex items-center gap-1 text-[#00b3a6] group-hover:underline">
                  {t('open')} <ArrowRight className="w-4 h-4" />
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
