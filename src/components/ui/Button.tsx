import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';
type ButtonSize = 'md' | 'sm';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-btn-primary-bg)] text-[var(--color-btn-primary-text)] border border-transparent hover:bg-[var(--color-btn-primary-bg-hover)] active:bg-[var(--color-btn-primary-bg-active)]',
  secondary:
    'bg-[var(--color-btn-secondary-bg)] text-[var(--color-btn-secondary-text)] border border-[var(--color-btn-secondary-border)] hover:bg-[var(--color-btn-secondary-bg-hover)] hover:border-[var(--color-btn-secondary-border-hover)] hover:text-[var(--color-btn-secondary-text-hover)] active:bg-[var(--color-btn-secondary-bg-active)]',
  destructive:
    'bg-[var(--color-btn-destructive-bg)] text-[var(--color-btn-destructive-text)] border border-transparent hover:bg-[var(--color-btn-destructive-bg-hover)] active:bg-[var(--color-btn-destructive-bg-active)]',
  ghost:
    'bg-transparent text-[var(--color-ink-primary)] border border-transparent hover:bg-[var(--color-surface-interactive-hover)] active:bg-[var(--color-surface-interactive-active)]',
};

const DISABLED_CLASSES =
  'disabled:bg-[var(--color-btn-disabled-bg)] disabled:text-[var(--color-btn-disabled-text)] disabled:border-[var(--color-btn-disabled-border)] disabled:cursor-not-allowed';

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[44px] px-4 py-2 text-[0.9375rem]',
  sm: 'min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 text-sm',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 font-medium rounded-[4px] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth = false, className = '', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${DISABLED_CLASSES} ${
          fullWidth ? 'w-full' : ''
        } ${className}`}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? 'w-full' : ''
      } no-underline ${className}`}
      {...props}
    />
  );
}
