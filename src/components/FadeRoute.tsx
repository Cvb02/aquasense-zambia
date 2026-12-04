import { type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

export function FadeRoute({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="animate-fade-in">
      {children}
    </div>
  );
}
