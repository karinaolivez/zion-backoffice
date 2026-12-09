'use client';

import { useTranslations } from 'next-intl';
import { AccessGate } from '@/components/shell/access-gate';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { ProjectRequestModeration } from '@/components/project-requests/project-request-moderation';

/** Moderação: líder de tecnologia e o head dele (senha da moderação) */
export default function ModeracaoPage() {
  const t = useTranslations('projectRequests');
  const ta = useTranslations('access');
  return (
    <AccessGate role="moderacao" askName>
      {({ name, logout }) => (
        <AppShell onLogout={logout} userLabel={ta('moderatingAs', { name })}>
          <div className="space-y-2">
            <PageHeader title={t('moderation.pageTitle')} description={t('moderation.pageDescription')} />
            <ProjectRequestModeration moderatorName={name} />
          </div>
        </AppShell>
      )}
    </AccessGate>
  );
}
