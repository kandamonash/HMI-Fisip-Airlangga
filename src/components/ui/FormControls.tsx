import React from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string | null;
  helperText?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  required = false,
  error,
  helperText,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="text-sm font-medium text-[var(--color-ink-primary)] leading-snug"
      >
        {label}
        {required && (
          <span className="text-[var(--color-status-error-text)] ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {helperText && !error && (
        <p id={`${id}-helper`} className="text-[0.8125rem] text-[var(--color-ink-muted)] leading-snug">
          {helperText}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[0.8125rem] font-medium text-[var(--color-status-error-text)] leading-snug"
        >
          {error}
        </p>
      )}
    </div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const TextInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ hasError = false, className = '', ...props }, ref) => {
    return (
      <input
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`w-full min-h-[44px] px-3 py-2 text-base bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] rounded-[4px] border transition-colors ${
          hasError
            ? 'border-[var(--color-status-error-border)]'
            : 'border-[var(--color-border-control)] focus:border-[var(--color-brand-primary)]'
        } disabled:bg-[var(--color-btn-disabled-bg)] disabled:text-[var(--color-btn-disabled-text)] disabled:cursor-not-allowed placeholder:text-[var(--color-ink-muted)] ${className}`}
        {...props}
      />
    );
  }
);

TextInput.displayName = 'TextInput';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ hasError = false, className = '', ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`w-full min-h-[120px] px-3 py-2.5 text-base bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] rounded-[4px] border transition-colors ${
          hasError
            ? 'border-[var(--color-status-error-border)]'
            : 'border-[var(--color-border-control)] focus:border-[var(--color-brand-primary)]'
        } disabled:bg-[var(--color-btn-disabled-bg)] disabled:text-[var(--color-btn-disabled-text)] disabled:cursor-not-allowed placeholder:text-[var(--color-ink-muted)] ${className}`}
        {...props}
      />
    );
  }
);

TextArea.displayName = 'TextArea';

interface SelectInputProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const SelectInput = React.forwardRef<HTMLSelectElement, SelectInputProps>(
  ({ hasError = false, className = '', children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`w-full min-h-[44px] px-3 py-2 text-base bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] rounded-[4px] border cursor-pointer transition-colors ${
          hasError
            ? 'border-[var(--color-status-error-border)]'
            : 'border-[var(--color-border-control)] focus:border-[var(--color-brand-primary)]'
        } disabled:bg-[var(--color-btn-disabled-bg)] disabled:text-[var(--color-btn-disabled-text)] disabled:cursor-not-allowed ${className}`}
        {...props}
      >
        {children}
      </select>
    );
  }
);

SelectInput.displayName = 'SelectInput';
