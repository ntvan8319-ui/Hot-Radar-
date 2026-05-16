import {Bot, BriefcaseBusiness, Clapperboard, Cpu, Github, Globe2, LayoutDashboard, Mail} from 'lucide-react';
import {CATEGORY_LABELS, ContentCategory} from '../types';

export type SidebarScope = 'all' | ContentCategory | 'github';

interface SideNavBarProps {
  activeScope: SidebarScope;
  categoryCounts: Record<string, number>;
  onScopeChange: (scope: SidebarScope) => void;
}

const scopeItems: Array<{
  id: SidebarScope;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  {id: 'all', label: '综合总榜', icon: LayoutDashboard},
  {id: 'finance', label: CATEGORY_LABELS.finance, icon: BriefcaseBusiness},
  {id: 'tech', label: CATEGORY_LABELS.tech, icon: Cpu},
  {id: 'society', label: CATEGORY_LABELS.society, icon: Globe2},
  {id: 'entertainment', label: CATEGORY_LABELS.entertainment, icon: Clapperboard},
  {id: 'ai', label: CATEGORY_LABELS.ai, icon: Bot},
  {id: 'github', label: 'GitHub 开源', icon: Github},
];

export default function SideNavBar({activeScope, categoryCounts, onScopeChange}: SideNavBarProps) {
  return (
    <aside className="fixed bottom-0 left-0 top-[var(--spacing-header-height)] z-40 flex w-[var(--spacing-sidebar-width)] flex-col border-r border-border-subtle bg-surface p-4">
      <nav className="space-y-1">
        {scopeItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeScope === item.id;
          const count = categoryCounts[item.id] || 0;

          return (
            <button
              key={item.id}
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
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-lg border border-primary/15 bg-primary/5 p-3">
        <div className="mb-2 flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-primary shadow-sm">
            <Mail className="h-3.5 w-3.5" />
          </div>
          <span className="text-[11px] font-bold tracking-wider text-primary">建议反馈</span>
        </div>
        <p className="text-[11px] leading-relaxed text-on-surface-variant">
          如果您有功能建议或使用反馈，欢迎发送邮件：
        </p>
        <a
          className="mt-2 block break-all text-[11px] font-semibold text-primary transition-colors hover:text-primary-container"
          href="mailto:lsh3262828502@163.com"
        >
          lsh3262828502@163.com
        </a>
      </div>
    </aside>
  );
}
