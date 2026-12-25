export type PillColor = 'blue' | 'yellow' | 'green' | 'red' | 'gray';

export const PILL_CLASS: Record<PillColor, string> = {
  blue: 'bg-pill-blue text-on-pill-blue',
  yellow: 'bg-pill-yellow text-on-pill-yellow',
  green: 'bg-pill-green text-on-pill-green',
  red: 'bg-pill-red text-on-pill-red',
  gray: 'bg-pill-gray text-on-pill-gray',
};

export const PILL_DOT: Record<PillColor, string> = {
  blue: 'bg-on-pill-blue',
  yellow: 'bg-on-pill-yellow',
  green: 'bg-on-pill-green',
  red: 'bg-on-pill-red',
  gray: 'bg-on-pill-gray',
};

export function Pill({ color, children, className = '' }: { color: PillColor; children: React.ReactNode; className?: string }) {
  return (
    <span className={`px-gutter-sm py-0.5 rounded-pill font-label text-label-md ${PILL_CLASS[color]} ${className}`}>
      {children}
    </span>
  );
}

export const STATUS_LABEL: Record<string, string> = {
  evaluated: 'Evaluated',
  reviewed: 'Review',
  applying: 'Mengirim…',
  needs_action: 'Perlu tindakan',
  failed: 'Gagal',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  skipped: 'Skip',
  discarded: 'Skip',
  rejected: 'Reject',
};

export const STATUS_COLOR: Record<string, PillColor> = {
  evaluated: 'blue',
  reviewed: 'green',
  applying: 'yellow',
  needs_action: 'yellow',
  failed: 'red',
  applied: 'blue',
  interview: 'green',
  offer: 'green',
  skipped: 'gray',
  discarded: 'gray',
  rejected: 'red',
};

export function StatusPill({ status, className = '' }: { status: string; className?: string }) {
  return (
    <Pill color={STATUS_COLOR[status] || 'gray'} className={className}>
      {STATUS_LABEL[status] || status}
    </Pill>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <article className={`bg-surface border border-border rounded-card p-gutter-xl shadow-sm flex flex-col gap-gutter-md h-full ${className}`}>
      {children}
    </article>
  );
}

export function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-surface border border-border rounded-panel shadow-sm p-gutter-lg md:p-gutter-2xl flex flex-col gap-gutter-xl ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-gutter-md pb-gutter-lg border-b border-border">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-md text-text">{title}</h1>
        <p className="font-body text-body-md text-muted text-pretty">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-control bg-primary text-on-primary font-label text-body-medium transition-colors duration-state-change ease-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`px-gutter-md py-gutter-xs rounded-control text-muted font-label text-label-md hover:bg-inset hover:text-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function OutlineButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function PillTab({
  active,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-pill font-label text-label-md transition-colors duration-state-change ${
        active ? 'bg-active text-on-active' : 'bg-inset text-muted hover:text-text'
      }`}
      {...props}
    >
      {children}
    </button>
  );
}

export function ScoreBar({ score, threshold = 4 }: { score: number; threshold?: number }) {
  const pct = Math.max(0, Math.min(100, (score / 5) * 100));
  const thresholdPct = Math.max(0, Math.min(100, (threshold / 5) * 100));
  const color = score >= threshold ? 'bg-on-pill-blue' : 'bg-on-pill-yellow';
  return (
    <div className="flex flex-col gap-gutter-xs">
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-md text-muted">Kecocokan</span>
        <span className="font-label text-label-md text-text tabular-nums">
          {score.toFixed(1).replace('.', ',')} / 5 · ambang {threshold}
        </span>
      </div>
      <div className="relative h-2 w-full rounded-pill bg-pill-gray overflow-hidden">
        <div className={`h-full rounded-pill ${color}`} style={{ width: `${pct}%` }}></div>
        <div className="absolute top-0 bottom-0 w-0.5 bg-surface" style={{ left: `${thresholdPct}%` }} aria-hidden="true"></div>
      </div>
    </div>
  );
}

export function Initials({ name }: { name: string }) {
  const parts = (name || '?').trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] || '?').slice(0, 2);
  return letters.toUpperCase();
}

export function formatDateID(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTimeID(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mm}`;
}
