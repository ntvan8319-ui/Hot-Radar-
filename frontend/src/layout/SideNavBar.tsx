import {Bot, BriefcaseBusiness, Clapperboard, Cpu, Globe2, LayoutDashboard, Sparkles} from 'lucide-react';
import {CATEGORY_LABELS, ContentCategory} from '../types';

interface SideNavBarProps {
  healthLabel: string;
  apiBaseUrl: string;
  activeScope: 'all' | ContentCategory;
  categoryCounts: Record<string, number>;
  onScopeChange: (scope: 'all' | ContentCategory) => void;
}

const scopeItems: Array<{
  id: 'all' | ContentCategory;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  {id: 'all', label: '综合总榜', icon: LayoutDashboard},
  {id: 'finance', label: CATEGORY_LABELS.finance, icon: BriefcaseBusiness},
  {id: 'tech', label: CATEGORY_LABELS.tech, icon: Cpu},
  {id: 'society', label: CATEGORY_LABELS.society, icon: Globe2},
  {id: 'entertainment', label: CATEGORY_LABELS.entertainment, icon: Clapperboard},
  {id: 'ai', label: CATEGORY_LABELS.ai, icon: Bot},
];

export default function SideNavBar({healthLabel, apiBaseUrl, activeScope, categoryCounts, onScopeChange}: SideNavBarProps) {
  return (
    <aside className="fixed bottom-0 left-0 top-[var(--spacing-header-height)] z-40 flex w-[var(--spacing-sidebar-width)] flex-col border-r border-border-subtle bg-surface p-4">
      <nav className="space-y-1">
        {scopeItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeScope === item.id;
          const count = item.id === 'all' ? categoryCounts.all : categoryCounts[item.id];
          return (
            <button
              key={item.label}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-all ${
                isActive
                  ? 'bg-primary-container font-semibold text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-high'
              }`}
              onClick={() => onScopeChange(item.id)}
            >
              <Icon className="h-5 w-5" />
              <span className="min-w-0 flex-1 text-sm">{item.label}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${isActive ? 'bg-white/25' : 'bg-surface-container'}`}>
                {count || 0}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-lg border border-outline-variant/40 bg-surface-container p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">系统状态</span>
          <span className="h-2 w-2 rounded-full bg-trend-up" />
        </div>
        <p className="break-all text-[11px] leading-relaxed text-on-surface-variant">
          后端：{healthLabel}
          <br />
          API：{apiBaseUrl}
        </p>
      </div>
    </aside>
  );
}
