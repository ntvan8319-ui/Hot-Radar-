import {LucideIcon} from 'lucide-react';
import {formatNumber, getSourceLabel, SourceFilterOption} from '../types';

interface SourceFilterButtonProps {
  Icon: LucideIcon;
  options: SourceFilterOption[];
  selectedSource: string;
  isOpen: boolean;
  align?: 'left' | 'right';
  ariaLabel: string;
  onToggle: () => void;
  onSelect: (source: string) => void;
}

export default function SourceFilterButton({
  Icon,
  options,
  selectedSource,
  isOpen,
  align = 'right',
  ariaLabel,
  onToggle,
  onSelect,
}: SourceFilterButtonProps) {
  const selectedLabel = selectedSource === 'all' ? '全部来源' : getSourceLabel(selectedSource);

  return (
    <div className="relative flex-shrink-0">
      <button
        aria-label={ariaLabel}
        title={selectedLabel}
        className={`rounded-full border p-1.5 transition-all ${
          selectedSource === 'all'
            ? 'border-transparent text-outline hover:border-primary/20 hover:bg-primary/5 hover:text-primary'
            : 'border-primary/30 bg-primary/10 text-primary shadow-sm'
        }`}
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
      >
        <Icon className="h-4 w-4" />
      </button>

      {isOpen && (
        <div
          className={`absolute top-9 z-50 w-56 rounded-lg border border-border-subtle bg-white p-2 shadow-lg ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          <button
            className={`mb-1 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
              selectedSource === 'all' ? 'bg-primary text-white' : 'hover:bg-surface-container'
            }`}
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onSelect('all');
            }}
          >
            <span className="font-semibold">全部来源</span>
            <span className="opacity-80">{options.length}</span>
          </button>

          <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
            {options.map((option) => {
              const isActive = selectedSource === option.source;
              return (
                <button
                  key={option.source}
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                    isActive ? 'bg-primary/10 text-primary' : 'hover:bg-surface-container'
                  }`}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(option.source);
                  }}
                >
                  <span className="min-w-0 flex-1 truncate font-semibold">{option.label || getSourceLabel(option.source)}</span>
                  <span className="flex-shrink-0 text-[10px] text-on-surface-variant">
                    {option.count}条 · {formatNumber(option.hot_score)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
