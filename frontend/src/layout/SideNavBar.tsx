import {BarChart2, FileText, LayoutDashboard, Network, Search, Sparkles} from 'lucide-react';

interface SideNavBarProps {
  healthLabel: string;
  apiBaseUrl: string;
}

const items = [
  {label: '热点总览', icon: LayoutDashboard, active: true},
  {label: '热点搜索', icon: Search},
  {label: '传播关系', icon: Network},
  {label: 'AI 摘要', icon: Sparkles},
  {label: '来源分布', icon: BarChart2},
  {label: '分析报告', icon: FileText},
];

export default function SideNavBar({healthLabel, apiBaseUrl}: SideNavBarProps) {
  return (
    <aside className="fixed bottom-0 left-0 top-[var(--spacing-header-height)] z-40 flex w-[var(--spacing-sidebar-width)] flex-col border-r border-border-subtle bg-surface p-4">
      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.label}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${
                item.active
                  ? 'bg-primary-container font-semibold text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-high'
              }`}
              href="#"
            >
              <Icon className="h-5 w-5" />
              <span className="text-sm">{item.label}</span>
            </a>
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
