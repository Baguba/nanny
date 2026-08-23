export const SERVICE_FEE_BPS = 1200;

export interface Quote {
  billableMinutes: number;
  subtotalCents: number;
  feeCents: number;
  totalCents: number;
}

export function quote(input: {
  durationMinutes: number;
  rateCents: number;
}): Quote {
  const halfHours = Math.ceil(input.durationMinutes / 30);
  const billableMinutes = halfHours * 30;
  const subtotalCents = Math.round((billableMinutes / 60) * input.rateCents);
  const feeCents = Math.round((subtotalCents * SERVICE_FEE_BPS) / 10_000);
  return {
    billableMinutes,
    subtotalCents,
    feeCents,
    totalCents: subtotalCents + feeCents,
  };
}

export function formatETB(cents: number, opts?: { decimals?: boolean }): string {
  const birr = cents / 100;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: opts?.decimals ? 2 : 0,
    maximumFractionDigits: opts?.decimals ? 2 : 0,
  }).format(birr);
  return `ETB ${formatted}`;
}
