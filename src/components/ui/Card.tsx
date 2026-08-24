import { type ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  selected?: boolean;
  hoverable?: boolean;
}

export function Card({ children, className, onClick, selected, hoverable }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border bg-slate-800/40 backdrop-blur-sm transition-all duration-200 ${
        selected
          ? 'border-teal-500 ring-2 ring-teal-500/30 bg-teal-900/10'
          : 'border-slate-700/60'
      } ${
        hoverable && !selected
          ? 'hover:border-slate-600 hover:bg-slate-800/70 cursor-pointer'
          : ''
      } ${onClick && !hoverable ? 'cursor-pointer' : ''} ${className ?? ''}`}
    >
      {children}
    </div>
  );
}
