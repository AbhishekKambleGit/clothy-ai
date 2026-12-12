import React, { useEffect } from 'react';
import { useToastStore } from '../../store/useToastStore';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { ApiError } from '../../api/api';

// --- Button ---
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  children,
  ...props
}) => {
  const base =
    'typo-button inline-flex items-center justify-center gap-2 rounded-full transition-all duration-150 active:translate-y-[0.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A85238] disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none whitespace-nowrap';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#A85238] text-[#FFFFFF] border border-[#A85238] hover:bg-[#91442F] hover:border-[#91442F] shadow-xs',
    secondary:
      'bg-[#E7EDDE] text-[#526344] border border-[#D8E1CD] hover:bg-[#D8E1CD]',
    outline:
      'bg-[#FFFFFF] text-[#40382F] border border-[#EAE1D7] hover:border-[#40382F] hover:bg-[#F5F0E9]',
    ghost:
      'bg-transparent text-[#756B61] border border-transparent hover:text-[#40382F] hover:bg-[#F5F0E9]',
    danger:
      'bg-[#B42335] text-[#FFFFFF] border border-[#B42335] hover:bg-[#961B2B]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-[13px]',
    lg: 'h-12 px-7 text-sm',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {isLoading && (
        <span
          className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
};

// --- Input ---
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  id,
  className = '',
  ...props
}) => {
  const inputId = id || `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={inputId} className="typo-label">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={`h-10 w-full rounded-[5px] border bg-[#FFFFFF] px-3.5 text-sm text-[#40382F] placeholder-[#756B61] transition-colors duration-150 focus:border-[#A85238] focus:outline-none ${
          error ? 'border-[#B42335] bg-[#FCEEEF]' : 'border-[#EAE1D7] hover:border-[#D4C3B4]'
        } ${className}`}
        {...props}
      />
      {helperText && !error && (
        <p id={helperId} className="typo-caption">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#B42335]">
          {error}
        </p>
      )}
    </div>
  );
};

// --- Select ---
export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  error?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  options,
  error,
  id,
  className = '',
  ...props
}) => {
  const selectId = id || `select-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={selectId} className="typo-label">
        {label}
      </label>
      <select
        id={selectId}
        className={`h-10 w-full rounded-[5px] border border-[#EAE1D7] bg-[#FFFFFF] px-3.5 text-sm text-[#40382F] transition-colors duration-150 hover:border-[#D4C3B4] focus:border-[#A85238] focus:outline-none ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="text-xs font-medium text-[#B42335]">
          {error}
        </p>
      )}
    </div>
  );
};

// --- StatusBadge ---
export const StatusBadge: React.FC<{
  status:
    | 'queued'
    | 'processing'
    | 'completed'
    | 'failed'
    | 'valid'
    | 'invalid'
    | 'active'
    | 'inactive'
    | 'demo'
    | 'live';
  label?: string;
}> = ({ status, label }) => {
  const styles: Record<string, string> = {
    queued: 'bg-[#FDF6EB] text-[#94631B] border-[#E8CFA6]',
    processing: 'bg-[#FBEAE1] text-[#A85238] border-[#D8B8C2]',
    completed: 'bg-[#EBF5EF] text-[#286746] border-[#B8DFC8]',
    valid: 'bg-[#EBF5EF] text-[#286746] border-[#B8DFC8]',
    active: 'bg-[#EBF5EF] text-[#286746] border-[#B8DFC8]',
    live: 'bg-[#EBF5EF] text-[#286746] border-[#B8DFC8]',
    failed: 'bg-[#FCEEEF] text-[#B42335] border-[#E9B8BE]',
    invalid: 'bg-[#FCEEEF] text-[#B42335] border-[#E9B8BE]',
    inactive: 'bg-[#F5F0E9] text-[#756B61] border-[#EAE1D7]',
    demo: 'bg-[#A85238] text-[#FFFFFF] border-[#A85238]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${
        styles[status] || styles.inactive
      }`}
    >
      {(status === 'processing' || status === 'queued') && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />
      )}
      {label || status}
    </span>
  );
};

// --- MatchScore ---
export const MatchScore: React.FC<{ score?: number }> = ({ score }) => {
  if (typeof score !== 'number') return null;
  return (
    <div
      className="inline-flex items-center gap-2 rounded-[4px] border border-[#EAE1D7] bg-[#FBEAE1] px-2.5 py-1 text-xs"
      title="Catalog Similarity Index computed against the selected store's inventory (not a statistical probability)."
    >
      <span className="font-semibold uppercase tracking-wider text-[#A85238]">AI Catalog Match</span>
      <span className="font-mono-code font-bold text-[#40382F] tabular-nums">{score}/100</span>
    </div>
  );
};

// --- PageHeader ---
export const PageHeader: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, actions }) => (
  <header className="flex flex-col justify-between gap-4 border-b border-[#EAE1D7] pb-6 md:flex-row md:items-end">
    <div className="min-w-0 space-y-1.5">
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A85238]">
          {eyebrow}
        </p>
      )}
      <h1 className="typo-page-title">{title}</h1>
      {subtitle && <p className="typo-secondary max-w-2xl">{subtitle}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
  </header>
);

// --- LoadingSkeleton ---
export const LoadingSkeleton: React.FC<{ rows?: number; className?: string }> = ({
  rows = 3,
  className = '',
}) => (
  <div role="status" aria-live="polite" aria-label="Loading content" className={`space-y-4 ${className}`}>
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="h-24 w-full animate-pulse rounded-[6px] border border-[#EAE1D7] bg-[#F5F0E9]"
      />
    ))}
    <span className="sr-only">Loading...</span>
  </div>
);

// --- EmptyState ---
export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center rounded-[6px] border border-dashed border-[#EAE1D7] bg-[#FFFFFF] px-6 py-12 text-center">
    <h3 className="typo-card-heading">{title}</h3>
    <p className="typo-secondary mt-2 max-w-md">{description}</p>
    {actionLabel && onAction && (
      <div className="mt-5">
        <Button variant="outline" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);

// --- ErrorState ---
export const ErrorState: React.FC<{
  title?: string;
  error: unknown;
  onRetry?: () => void;
}> = ({ title = 'Unable to Complete Live Backend Request', error, onRetry }) => {
  const { mode, setMode } = useAppConfigStore();
  const apiErr = error instanceof ApiError ? error : null;
  const message =
    apiErr?.message ||
    (error instanceof Error ? error.message : 'An unexpected service communication error occurred.');

  return (
    <div
      role="alert"
      className="rounded-[6px] border border-[#E9B8BE] bg-[#FCEEEF] p-6 text-[#40382F]"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#B42335]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#B42335]">
              {apiErr?.isMissingContract ? 'Backend Endpoint Contract Unavailable' : title}
            </h3>
          </div>
          <p className="text-sm text-[#40382F]">{message}</p>
          {apiErr?.endpoint && (
            <p className="font-mono-code text-xs text-[#756B61]">
              Endpoint: {apiErr.endpoint} • Code: {apiErr.code}
            </p>
          )}
          <p className="text-xs text-[#756B61]">
            Live Mode never fabricates responses or switches to Demo Mode automatically.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry Live Request
            </Button>
          )}
          {mode === 'live' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMode('demo')}
              title="Explicitly switch to labeled Demo Mode fixtures"
            >
              Switch to Demo Mode Explicitly
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// --- Modal ---
export const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#40382F]/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="animate-modal-enter max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[8px] border border-[#EAE1D7] bg-[#FFFFFF] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EAE1D7] pb-4">
          <h2 id="modal-title" className="typo-section-heading">
            {title}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close modal">
            ✕ Close
          </Button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
};

// --- Drawer ---
export const Drawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#40382F]/40"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-modal-enter h-full w-full max-w-lg overflow-y-auto border-l border-[#EAE1D7] bg-[#FFFFFF] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EAE1D7] pb-4">
          <h2 className="typo-section-heading">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕ Close
          </Button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
};

// --- ConfirmDialog ---
export const ConfirmDialog: React.FC<{
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ isOpen, title, description, confirmLabel = 'Confirm', onConfirm, onCancel }) => (
  <Modal isOpen={isOpen} onClose={onCancel} title={title}>
    <p className="typo-secondary">{description}</p>
    <div className="mt-6 flex justify-end gap-3">
      <Button variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button variant="primary" onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

// --- ToastContainer ---
export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-modal-enter flex items-start justify-between gap-3 rounded-[6px] border border-[#EAE1D7] bg-[#FFFCF8] px-4 py-3 text-xs text-[#40382F] shadow-lg"
        >
          <div>
            <p className="font-semibold tracking-wide">{t.title}</p>
            {t.description && <p className="mt-1 text-[#756B61]">{t.description}</p>}
          </div>
          <button
            onClick={() => removeToast(t.id)}
            className="text-[#756B61] hover:text-[#A85238] cursor-pointer"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
};

// --- Pagination ---
export const Pagination: React.FC<{
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}> = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between border-t border-[#EAE1D7] pt-4 text-xs">
      <span className="text-[#756B61] tabular-nums">
        Page <strong className="text-[#40382F]">{currentPage}</strong> of{' '}
        <strong className="text-[#40382F]">{totalPages}</strong>
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
};

// --- DataTable ---
export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  emptyMessage = 'No records found.',
}: {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
}) {
  if (data.length === 0) {
    return <EmptyState title="No Records Found" description={emptyMessage} />;
  }
  return (
    <div className="overflow-x-auto rounded-[6px] border border-[#EAE1D7] bg-[#FFFFFF] shadow-xs">
      <table className="typo-table w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[#EAE1D7] bg-[#F5F0E9] text-[11px] font-semibold uppercase tracking-wider text-[#756B61]">
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-3 whitespace-nowrap">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EAE1D7]">
          {data.map((row) => (
            <tr key={rowKey(row)} className="transition-colors duration-150 hover:bg-[#FFFCF8]/70">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3.5 align-middle text-[#40382F]">
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
