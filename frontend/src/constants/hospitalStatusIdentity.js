// Hospital availability has one color identity across every presentation.
// Keep verification and other business statuses independent of availability.
export const HOSPITAL_STATUS_IDENTITY = Object.freeze({
  available: {
    label: 'Available', tone: 'clear', accent: 'hsl(160 84% 39%)',
    orb: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
    pill: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
    colorClass: 'text-emerald-600 dark:text-emerald-200',
    activeClass: 'bg-emerald-500/10 text-emerald-800 shadow-e2 dark:text-emerald-100',
  },
  busy: {
    label: 'Busy', tone: 'warning', accent: 'hsl(38 92% 50%)',
    orb: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
    pill: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
    colorClass: 'text-amber-600 dark:text-amber-200',
    activeClass: 'bg-amber-500/10 text-amber-800 shadow-e2 dark:text-amber-100',
  },
  full: {
    label: 'Full', tone: 'danger', accent: 'hsl(var(--destructive))',
    orb: 'bg-destructive/12 text-destructive',
    pill: 'bg-destructive/10 text-destructive',
    colorClass: 'text-destructive',
    activeClass: 'bg-destructive/10 text-destructive shadow-e2',
  },
  unknown: {
    label: 'Unknown', tone: 'muted', accent: 'hsl(var(--muted-foreground))',
    orb: 'bg-muted/40 text-muted-foreground',
    pill: 'bg-muted/40 text-muted-foreground',
    colorClass: 'text-muted-foreground',
    activeClass: 'bg-muted/40 text-muted-foreground shadow-e2',
  },
});

export const hospitalStatusIdentity = status =>
  HOSPITAL_STATUS_IDENTITY[String(status ?? '').trim().toLowerCase()] || HOSPITAL_STATUS_IDENTITY.unknown;
