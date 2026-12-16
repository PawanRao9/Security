import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary: 'bg-[#071C42] text-white hover:bg-[#123D78] focus:ring-[#123D78]',
  secondary: 'bg-[#123D78] text-white hover:bg-[#071C42] focus:ring-[#123D78]',
  accent: 'bg-[#F5C928] text-[#071C42] font-semibold hover:bg-[#e5b91a] focus:ring-[#F5C928]',
  teal: 'bg-[#19A7A0] text-white hover:bg-[#148c86] focus:ring-[#19A7A0]',
  outline:
    'border border-[#123D78]/30 bg-white text-[#071C42] hover:border-[#071C42] hover:bg-[#F7FAFF] focus:ring-[#123D78]',
  ghost: 'text-[#071C42] hover:bg-[#071C42]/5 focus:ring-[#123D78]',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
};

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-xs rounded-lg gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3.5 text-base rounded-xl gap-2.5',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
