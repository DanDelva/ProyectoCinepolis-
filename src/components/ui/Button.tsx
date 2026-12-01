import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '../../lib/format';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'club';
type Size = 'sm' | 'md' | 'lg';

const base =
  'relative inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,color,box-shadow,transform,border-color] duration-150 select-none active:scale-[0.98] disabled:opacity-100 whitespace-nowrap';

/**
 * Un solo estilo por función (H-04): primario = avanzar/comprar, secundario = alternativa,
 * fantasma = acciones terciarias. Los deshabilitados se ven claramente distintos y siempre
 * van acompañados de un texto que explica por qué.
 */
const variants: Record<Variant, string> = {
  primary: 'bg-brand-500 text-white shadow-[0_8px_24px_-10px_var(--color-brand-500)] hover:bg-brand-400 disabled:bg-ink-700 disabled:text-subtle disabled:shadow-none',
  secondary: 'bg-ink-800 text-fg border border-line-strong hover:bg-ink-700 hover:border-brand-400/60 disabled:text-subtle disabled:hover:bg-ink-800',
  ghost: 'text-brand-300 hover:bg-ink-800 hover:text-white disabled:text-subtle',
  danger: 'bg-bad-500/10 text-bad-400 border border-bad-500/40 hover:bg-bad-500/20',
  club: 'bg-club-500 text-white hover:bg-club-400',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-[0.95rem]',
  lg: 'h-13 px-6 text-base min-h-[3.25rem]',
};

interface Common {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  block?: boolean;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, Common & ButtonHTMLAttributes<HTMLButtonElement>>(function Button(
  { variant = 'primary', size = 'md', icon, iconRight, loading, block, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(base, variants[variant], sizes[size], block && 'w-full', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children}
      {iconRight && !loading && <Icon name={iconRight} size={size === 'sm' ? 16 : 18} />}
    </button>
  );
});

export function ButtonLink({ variant = 'primary', size = 'md', icon, iconRight, block, className, children, ...rest }: Common & LinkProps) {
  return (
    <Link className={cn(base, variants[variant], sizes[size], block && 'w-full', className)} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 16 : 18} />}
    </Link>
  );
}

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function IconButton({ icon, label, className, size = 40, ...rest }: { icon: IconName; label: string; size?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-ink-800 hover:text-white disabled:opacity-40', className)}
      style={{ width: size, height: size }}
      {...rest}
    >
      <Icon name={icon} size={20} />
    </button>
  );
}
