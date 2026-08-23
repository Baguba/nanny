import React from "react";
import { cn } from "./utils";

export { cn };

// ── Button ───────────────────────────────────────────────────────────────────

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type ButtonSize = "sm" | "md" | "lg";

export type { ButtonVariant, ButtonSize };

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-pine-900 text-cream-50 hover:bg-pine-800 active:bg-pine-950 shadow-sm shadow-pine-950/20",
  secondary: "bg-clay-500 text-white hover:bg-clay-600 active:bg-clay-700",
  ghost: "text-pine-900 hover:bg-pine-100/70",
  danger: "bg-red-700 text-white hover:bg-red-800",
  outline: "border border-pine-900/25 text-pine-900 hover:border-pine-900/60 bg-transparent",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-base rounded-xl gap-2",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cn(
    "inline-flex items-center justify-center font-medium tracking-tight transition-all duration-150 select-none",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/50 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50",
    "disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap",
    buttonVariants[variant],
    buttonSizes[size],
    extra,
  );
}

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }
>(function Button({ className, variant, size, ...props }, ref) {
  return <button ref={ref} className={buttonClasses(variant, size, className)} {...props} />;
});

export function LinkButton({
  href,
  variant,
  size,
  className,
  children,
  target,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
  target?: string;
}) {
  return (
    <a href={href} target={target} className={buttonClasses(variant, size, className)}>
      {children}
    </a>
  );
}

// ── Form fields ──────────────────────────────────────────────────────────────

export const inputClasses =
  "w-full h-10 px-3.5 text-sm rounded-xl border border-pine-900/15 bg-white/80 placeholder:text-pine-900/35 " +
  "focus:outline-none focus:border-pine-600 focus:ring-2 focus:ring-pine-600/15 transition disabled:opacity-60";

export const Field = ({
  label,
  error,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  error?: string | null;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) => (
  <label className={cn("block", className)}>
    <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-pine-950">
      <span>
        {label}
        {required && <span className="ml-0.5 text-clay-600">*</span>}
      </span>
      {hint && <span className="text-xs font-normal text-pine-900/50">{hint}</span>}
    </span>
    {children}
    {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
  </label>
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(inputClasses, className)} {...props} />;
  },
);

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(inputClasses, "h-auto min-h-24 py-2.5 leading-relaxed", className)}
        {...props}
      />
    );
  },
);

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(inputClasses, "appearance-none pr-8 bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%231e4d3b%22 stroke-width=%222%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')] bg-[right_0.75rem_center] bg-no-repeat", className)} {...props}>
        {children}
      </select>
    );
  },
);

// ── Surfaces ─────────────────────────────────────────────────────────────────

export function Card({
  className,
  children,
  as: As = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: keyof React.JSX.IntrinsicElements;
}) {
  return (
    <As className={cn("rounded-2xl border border-pine-900/10 bg-white/85 backdrop-blur-[2px]", className)}>
      {children}
    </As>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-clay-600">{eyebrow}</p>
      )}
      <h2 className="font-display text-3xl leading-tight text-pine-950 sm:text-4xl">{title}</h2>
      {description && <p className="mt-3 text-[15px] leading-relaxed text-pine-900/65">{description}</p>}
    </div>
  );
}

// ── Badges & status ──────────────────────────────────────────────────────────

const badgeTones = {
  neutral: "bg-pine-900/[0.06] text-pine-950 border-pine-900/10",
  green: "bg-emerald-50 text-emerald-800 border-emerald-200/70",
  amber: "bg-amber-50 text-amber-800 border-amber-200/70",
  red: "bg-red-50 text-red-800 border-red-200/70",
  blue: "bg-sky-50 text-sky-800 border-sky-200/70",
  violet: "bg-violet-50 text-violet-800 border-violet-200/70",
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-tight",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, BadgeTone> = {
  REQUESTED: "amber",
  ACCEPTED: "blue",
  PAID: "green",
  IN_PROGRESS: "violet",
  COMPLETED: "green",
  DECLINED: "red",
  CANCELLED: "neutral",
  DISPUTED: "red",
  VERIFIED: "green",
  SUBMITTED: "amber",
  UNDER_REVIEW: "amber",
  DRAFT: "neutral",
  REJECTED: "red",
  PENDING: "amber",
  APPROVED: "green",
  OPEN: "amber",
  INVESTIGATING: "blue",
  RESOLVED: "green",
  DISMISSED: "neutral",
  ACTIVE: "green",
  SUSPENDED: "red",
  SUCCEEDED: "green",
  FAILED: "red",
  REFUNDED: "neutral",
  RELEASED: "green",
  HIRED: "green",
  SHORTLISTED: "blue",
  WITHDRAWN: "neutral",
  FILLED: "green",
  CLOSED: "neutral",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "neutral"}>{status.replace(/_/g, " ")}</Badge>;
}

export function VerifiedTick({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-label="Verified" className={cn("h-4 w-4 text-emerald-600", className)}>
      <path
        fillRule="evenodd"
        d="M10 1.5l2.1 2.02 2.9-.42.86 2.81 2.64 1.29-1.13 2.7 1.13 2.7-2.64 1.29-.86 2.81-2.9-.42L10 18.5l-2.1-2.02-2.9.42-.86-2.81L1.5 12.8l1.13-2.7L1.5 7.4l2.64-1.29.86-2.81 2.9.42L10 1.5zm3.7 6.03a.75.75 0 00-1.07-1.05L9.1 10.08 7.36 8.38a.75.75 0 10-1.05 1.07l2.27 2.22c.3.29.78.29 1.07 0l4.05-4.14z"
        clipRule="evenodd"
      />
    </svg>
  );
}

// ── Avatar with initials fallback ────────────────────────────────────────────

const AVATAR_SIZES = { xs: "h-6 w-6 text-[9px]", sm: "h-8 w-8 text-[11px]", md: "h-10 w-10 text-xs", lg: "h-14 w-14 text-lg", xl: "h-24 w-24 text-3xl" } as const;

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("")
    .toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-pine-700 to-pine-950 font-semibold text-cream-50 ring-1 ring-pine-950/10",
        AVATAR_SIZES[size],
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/files/${src}`} alt={name} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}

// ── Stars ────────────────────────────────────────────────────────────────────

export function Stars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <span className="relative inline-block" style={{ lineHeight: 0 }}>
        <StarsRow color="#d8d2c4" size={size} />
        <span className="absolute inset-0 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>
          <StarsRow color="#d99a2b" size={size} />
        </span>
      </span>
      <span className="text-[13px] font-semibold text-pine-950">{value > 0 ? value.toFixed(1) : "New"}</span>
      {count !== undefined && count > 0 && <span className="text-xs text-pine-900/50">({count})</span>}
    </span>
  );
}

function StarsRow({ color, size }: { color: string; size: number }) {
  return (
    <svg width={size * 5 + 8} height={size} viewBox={`0 0 ${size * 5 + 8} ${size}`} fill={color}>
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          transform={`translate(${i * (size + 2)} 0)`}
          d={`M${size / 2},${size * 0.08} L${size * 0.63},${size * 0.36} L${size * 0.93},${size * 0.39} L${size * 0.71},${size * 0.59} L${size * 0.76},${size * 0.88} L${size / 2},${size * 0.74} L${size * 0.24},${size * 0.88} L${size * 0.29},${size * 0.59} L${size * 0.07},${size * 0.39} L${size * 0.37},${size * 0.36} Z`}
        />
      ))}
    </svg>
  );
}

// ── Misc ─────────────────────────────────────────────────────────────────────

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-pine-900/20 bg-white/50 px-6 py-14 text-center">
      {icon && <div className="mb-3 text-pine-700/60">{icon}</div>}
      <h3 className="font-display text-xl text-pine-950">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-pine-900/60">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  delta,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  delta?: string;
  icon?: React.ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-medium text-pine-900/55">{label}</p>
        {icon && (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg border", badgeTones[tone])}>{icon}</span>
        )}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="font-display text-3xl tracking-tight text-pine-950">{value}</p>
        {delta && <span className="text-xs font-medium text-emerald-700">{delta}</span>}
      </div>
    </Card>
  );
}

export function Divider({ label, className }: { label?: string; className?: string }) {
  if (!label) return <hr className={cn("border-pine-900/10", className)} />;
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <hr className="flex-1 border-pine-900/10" />
      <span className="text-xs font-medium uppercase tracking-wider text-pine-900/40">{label}</span>
      <hr className="flex-1 border-pine-900/10" />
    </div>
  );
}
