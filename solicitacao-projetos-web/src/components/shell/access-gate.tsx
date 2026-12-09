'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ClipboardList, Lightbulb, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AccessRole, sessionService } from '@/lib/api';

const NAME_KEY = 'zion-moderador';

const readName = () => {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch {
    return '';
  }
};

/**
 * Pede a senha do acesso (líderes ou moderação) antes de mostrar a página.
 * Na moderação também pede o nome de quem está moderando.
 */
export function AccessGate({
  role,
  askName = false,
  children,
}: {
  role: Exclude<AccessRole, 'kanban'>;
  askName?: boolean;
  children: (ctx: { name: string; logout?: () => void }) => React.ReactNode;
}) {
  const t = useTranslations('access');
  const [state, setState] = useState<'checking' | 'out' | 'in'>('checking');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(true);

  useEffect(() => {
    const saved = readName();
    setName(saved);
    sessionService
      .check(role)
      .then(async (ok) => {
        if (ok) {
          // Formulário aberto (sem senha de líderes): não mostra "Sair"
          const res = await fetch(`/api/session/${role}`, { cache: 'no-store' }).then((r) => r.json());
          setNeedsPassword(!res?.data?.open);
        }
        setState(ok && (!askName || saved) ? 'in' : 'out');
      })
      .catch(() => setState('out'));
  }, [role, askName]);

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    try {
      await sessionService.login(role, password);
      if (askName) {
        try {
          localStorage.setItem(NAME_KEY, name.trim());
        } catch {
          // sem storage
        }
      }
      setName(name.trim());
      setPassword('');
      setNeedsPassword(true);
      setState('in');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('loginError'));
    } finally {
      setLoggingIn(false);
    }
  };

  const logout = useCallback(async () => {
    await sessionService.logout(role).catch(() => undefined);
    setState('out');
  }, [role]);

  if (state === 'checking') {
    return (
      <div className="min-h-screen bg-[#09101C] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-white/60" />
      </div>
    );
  }

  if (state === 'out') {
    const Icon = role === 'moderacao' ? ClipboardList : Lightbulb;
    return (
      <div className="min-h-screen bg-[#09101C] flex items-center justify-center p-4">
        <Card className="glass w-full max-w-sm border border-white/10">
          <CardHeader className="text-center">
            <Icon className="w-10 h-10 text-[#008980] mx-auto mb-2" />
            <CardTitle className="text-white">{t(`title.${role}`)}</CardTitle>
            <CardDescription className="text-white/60">{t(`hint.${role}`)}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={login} className="space-y-4">
              {askName && (
                <Input
                  autoFocus
                  autoComplete="name"
                  placeholder={t('name')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                />
              )}
              <Input
                type="password"
                autoFocus={!askName}
                autoComplete="current-password"
                placeholder={t('password')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
              <Button
                type="submit"
                className="w-full"
                disabled={loggingIn || !password || (askName && name.trim().length < 2)}
              >
                {loggingIn && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t('enter')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children({ name, logout: needsPassword ? logout : undefined })}</>;
}
