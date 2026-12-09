'use client';

import { NextIntlClientProvider } from 'next-intl';
import { Toaster } from '@/components/ui/sonner';
import messages from '@/messages-pt.json';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextIntlClientProvider locale="pt" messages={messages} timeZone="America/Sao_Paulo">
      {children}
      <Toaster />
    </NextIntlClientProvider>
  );
}
