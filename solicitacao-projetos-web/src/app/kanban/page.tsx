import type { Metadata } from 'next';
import { TechBoard } from '@/components/tech-board/tech-board';

export const metadata: Metadata = {
  title: 'Kanban · Time de Tecnologia',
  robots: { index: false, follow: false },
};

/** Kanban do time de tecnologia (senha do time) */
export default function KanbanPage() {
  return <TechBoard />;
}
