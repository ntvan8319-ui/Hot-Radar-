import {Filter} from 'lucide-react';
import SourceFilterButton from './SourceFilterButton';
import {
  CATEGORY_LABELS,
  formatNumber,
  getPrimaryMetric,
  getSourceLabel,
  HotspotItem,
  SourceFilterOption,
  TYPE_LABELS,
} from '../types';

interface RankingTableProps {
  cards: HotspotItem[];
  selectedId?: string;
  title: string;
  emptyLabel: string;
  tabs?: Array<{
    id: string;
    label: string;
    count?: number;
  }>;
  activeTab?: string;
  sourceOptions?: SourceFilterOption[];
  selectedSource?: string;
  isSourceMenuOpen?: boolean;
  onTabChange?: (tabId: string) => void;
  onToggleSourceMenu?: () => void;
  onSourceChange?: (source: string) => void;
  onSelect: (card: HotspotItem) => void;
}

export default function RankingTable({
  cards,
  selectedId,
  title,
  emptyLabel,
  tabs,
  activeTab,
  sourceOptions = [],
  selectedSource = 'all',
  isSourceMenuOpen = false,
  onTabChange,
  onToggleSourceMenu,
  onSourceChange,
  onSelect,
}: RankingTableProps) {
  return (
    <section className="col-span-5 h-full">
      <div className="flex h-full max-h-[560px] flex-col rounded-lg border border-border-subtle bg-surface-panel shadow-sm">
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
          <h3 className="text-base font-semibold">{title}</h3>
          <SourceFilterButton
            Icon={Filter}
            options={sourceOptions}
            selectedSource={selectedSource}
            isOpen={isSourceMenuOpen}
            ariaLabel="按来源筛选榜单"
            onToggle={onToggleSourceMenu || (() => {})}
            onSelect={onSourceChange || (() => {})}
          />
        </div>
        {tabs && tabs.length > 0 && (
          <div className="hide-scrollbar flex gap-2 overflow-x-auto border-b border-border-subtle px-4 py-2">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'bg-surface text-on-surface-variant hover:bg-primary/10 hover:text-primary'
                  }`}
                  onClick={() => onTabChange?.(tab.id)}
                >
                  {tab.label}
                  {typeof tab.count === 'number' && <span className="ml-1 opacity-70">{tab.count}</span>}
                </button>
              );
            })}
          </div>
        )}
        <div className="hide-scrollbar flex-1 overflow-y-auto">
          {cards.length === 0 ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-on-surface-variant">
              {emptyLabel}
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 border-b border-border-subtle bg-surface">
                <tr>
                  <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">排名</th>
                  <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">话题</th>
                  <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">热度</th>
                  <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">类型</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {cards.map((card, index) => {
                  const isSelected = card.id === selectedId;
                  return (
                    <tr
                      key={card.id}
                      className={`cursor-pointer transition-colors hover:bg-primary/5 ${isSelected ? 'bg-primary/10' : ''}`}
                      onClick={() => onSelect(card)}
                    >
                      <td className={`px-4 py-2 text-sm font-bold ${index === 0 ? 'text-primary' : 'text-on-surface-variant'}`}>
                        {String(index + 1).padStart(2, '0')}
                      </td>
                      <td className="max-w-[180px] px-3 py-2">
                        <p className="truncate text-xs font-semibold text-on-surface" title={card.title}>
                          {card.title}
                        </p>
                        <p className="mt-1 truncate text-[10px] text-on-surface-variant">
                          {CATEGORY_LABELS[card.category]} · {getSourceLabel(card.source)} · {getPrimaryMetric(card.metrics || {})}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-xs font-semibold text-on-surface-variant">{formatNumber(card.hot_score)}</td>
                      <td className="px-4 py-2">
                        <span className="inline-block rounded-full bg-secondary/10 px-1.5 py-0.5 text-[10px] font-bold text-secondary">
                          {TYPE_LABELS[card.type]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
