import React from 'react';

export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_-12px_rgba(7,28,66,0.12)] ${
        hover ? 'transition-all duration-250 hover:-translate-y-1 hover:shadow-[0_18px_40px_-16px_rgba(7,28,66,0.2)] hover:border-[#19A7A0]/40' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-6 pt-6 pb-3 ${className}`}>{children}</div>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-6 py-3 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return <div className={`px-6 pb-6 pt-3 border-t border-slate-100 ${className}`}>{children}</div>;
}
