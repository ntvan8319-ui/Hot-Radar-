import {LucideIcon} from 'lucide-react';
import {ReactNode} from 'react';

interface MetricCardProps {
  title: string;
  value: string;
  detail: string;
  Icon: LucideIcon;
  iconColorClass: string;
  barsThemeClass: string;
  action?: ReactNode;
}

export default function MetricCard({title, value, detail, Icon, iconColorClass, barsThemeClass, action}: MetricCardProps) {
  const barHeights = [28, 44, 36, 58, 72, 64];

  return (
    <section className="relative rounded-lg border border-border-subtle bg-surface-panel p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-on-surface-variant">{title}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
        </div>
        {action || <Icon className={`h-5 w-5 flex-shrink-0 ${iconColorClass}`} />}
      </div>
      <p className="mt-2 truncate text-xs font-medium text-on-surface-variant">{detail}</p>
      <div className="mt-4 flex h-8 items-end gap-1 rounded bg-surface-container-lowest px-2">
        {barHeights.map((height, index) => (
          <span
            key={index}
            className={`flex-1 rounded-t-sm ${barsThemeClass}`}
            style={{height: `${height}%`, opacity: 0.35 + index * 0.08}}
          />
        ))}
      </div>
    </section>
  );
}
