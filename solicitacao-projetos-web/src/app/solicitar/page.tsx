'use client';

import { useTranslations } from 'next-intl';
import { AccessGate } from '@/components/shell/access-gate';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { ProjectRequestForm } from '@/components/project-requests/project-request-form';

/** Formulário dos líderes, heads e pastores */
export default function SolicitarPage() {
  const t = useTranslations('projectRequests');
  return (
    <AccessGate role="lider">
      {({ logout }) => (
        <AppShell onLogout={logout}>
          <div className="space-y-2">
            <PageHeader title={t('form.pageTitle')} description={t('form.pageDescription')} />
            <ProjectRequestForm />
          </div>
        </AppShell>
      )}
    </AccessGate>
  );
}
