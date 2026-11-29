import type { ReactNode } from 'react';

export const HomePill = ({ children, icon }: { children: ReactNode; icon?: ReactNode }) => (
  <span className="home-pill">{icon}<span>{children}</span></span>
);