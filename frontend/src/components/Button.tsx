import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  className = '',
  children,
  ...rest
}) => {
  const base =
    variant === 'primary'
      ? 'btn-primary'
      : variant === 'secondary'
        ? 'btn-secondary'
        : 'inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium text-[#243B3B] transition-colors hover:bg-[#F8FAFA]';

  return (
    <button className={`${base} ${className}`} {...rest}>
      {children}
    </button>
  );
};
