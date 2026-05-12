import {Bot, ChevronRight, Maximize2, Minimize2, Sparkles} from 'lucide-react';
import type {ReactNode} from 'react';
import {
  AiSummary,
  CATEGORY_LABELS,
  formatNumber,
  getPrimaryMetric,
  getSourceLabel,
  HotspotItem,
  TYPE_LABELS,
} from '../types';

interface AgentPanelProps {
  summary?: AiSummary;
  selectedCard?: HotspotItem;
  relatedCards: HotspotItem[];
  mode: 'home' | 'search' | 'detail';
  isLoading: boolean;
  isCollapsed: boolean;
  onToggle: () => void;
  onSelectRelated: (card: HotspotItem) => void;
}

export default function AgentPanel({
  summary,
  selectedCard,
  relatedCards,
  mode,
  isLoading,
  isCollapsed,
  onToggle,
  onSelectRelated,
}: AgentPanelProps) {
  const detail = selectedCard?.detail || {};
  const points = summary?.main_points || detail.main_points || [];
  const title = mode === 'search' ? '搜索摘要' : '热点解释';
  const description = isLoading ? '正在读取数据...' : '基于当前卡片与搜索结果生成';
  const visibleMetrics = buildVisibleMetrics(selectedCard);

  if (isCollapsed) {
    return (
      <button
        className="fixed bottom-6 right-6 z-50 flex w-56 items-center gap-3 rounded-lg border border-secondary/20 bg-white p-3 text-left shadow-lg transition-transform hover:-translate-y-0.5"
        onClick={onToggle}
        aria-label="展开 AI 分析浮窗"
      >
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-secondary">
          <Bot className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-secondary">AI 分析</p>
          <p className="truncate text-xs text-on-surface-variant">{selectedCard?.title || '点击展开分析面板'}</p>
        </div>
        <Maximize2 className="h-4 w-4 flex-shrink-0 text-on-surface-variant" />
      </button>
    );
  }

  return (
    <aside className="fixed bottom-0 right-0 top-[var(--spacing-header-height)] z-40 flex w-[var(--spacing-agent-width)] flex-col overflow-hidden border-l border-border-subtle bg-surface-panel shadow-sm">
      <div className="flex items-center justify-between border-b border-border-subtle bg-surface-container-lowest p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-secondary">AI 分析面板</h3>
            <p className="text-[11px] text-on-surface-variant">{description}</p>
          </div>
        </div>
        <button className="rounded p-1 transition-colors hover:bg-surface-container" onClick={onToggle} aria-label="缩小 AI 面板">
          <Minimize2 className="h-4 w-4 text-on-surface-variant" />
        </button>
      </div>

      <div className="hide-scrollbar flex-1 overflow-y-auto bg-surface-bright p-4">
        <PanelSection icon={<Sparkles className="h-3 w-3 text-white" />} title={title}>
          {isLoading ? (
            <p className="text-sm text-on-surface-variant">正在整理当前热点信息...</p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-on-surface">
                {summary?.what || detail.what || selectedCard?.summary || '选择一个热点或发起搜索后，这里会展示后端返回的分析。'}
              </p>
              {(summary?.why_hot || detail.why_hot) && (
                <InsightCard label="为什么值得关注" value={summary?.why_hot || detail.why_hot} tone="info" />
              )}
              {points.length > 0 && (
                <div className="space-y-2">
                  {points.slice(0, 4).map((point, index) => (
                    <div key={`${point}-${index}`} className="contents">
                      <InsightCard label={`观察 ${index + 1}`} value={point} tone="info" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </PanelSection>

        {selectedCard && (
          <PanelSection title="平台指标">
            <div className="grid grid-cols-2 gap-2">
              <Metric label="综合热度" value={formatNumber(selectedCard.hot_score)} />
              <Metric label="核心指标" value={getPrimaryMetric(selectedCard.metrics || {})} />
              <Metric label="来源平台" value={getSourceLabel(selectedCard.source)} />
              <Metric label="来源排名" value={selectedCard.rank ? `#${selectedCard.rank}` : '暂无'} />
              {visibleMetrics.map((metric) => (
                <div key={metric.label} className="contents">
                  <Metric label={metric.label} value={metric.value} />
                </div>
              ))}
            </div>
          </PanelSection>
        )}

        {(summary?.risk || detail.risk || summary?.opportunity || detail.opportunity) && (
          <PanelSection title="风险与机会">
            <div className="space-y-2">
              {(summary?.risk || detail.risk) && <InsightCard label="风险" value={summary?.risk || detail.risk} tone="risk" />}
              {(summary?.opportunity || detail.opportunity) && <InsightCard label="机会" value={summary?.opportunity || detail.opportunity} tone="opportunity" />}
            </div>
          </PanelSection>
        )}

        <PanelSection title="相关热点">
          <div className="space-y-2">
            {relatedCards.length === 0 ? (
              <p className="text-sm text-on-surface-variant">暂无相关热点。</p>
            ) : (
              relatedCards.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  className="flex w-full items-center gap-3 rounded-md border border-border-subtle bg-white p-3 text-left transition-colors hover:border-secondary/50 hover:bg-secondary/5"
                  onClick={() => onSelectRelated(item)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-on-surface">{item.title}</p>
                    <p className="mt-1 truncate text-xs text-on-surface-variant">
                      {CATEGORY_LABELS[item.category]} · {getSourceLabel(item.source)} · {TYPE_LABELS[item.type]}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-on-surface-variant" />
                </button>
              ))
            )}
          </div>
        </PanelSection>
      </div>
    </aside>
  );
}

function PanelSection({title, icon, children}: {title: string; icon?: ReactNode; children: ReactNode}) {
  return (
    <section className="mb-4 rounded-lg border border-secondary/20 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        {icon && <div className="flex h-5 w-5 items-center justify-center rounded bg-secondary">{icon}</div>}
        <h4 className="text-xs font-bold text-secondary">{title}</h4>
      </div>
      {children}
    </section>
  );
}

function InsightCard({label, value, tone}: {label: string; value?: string; tone: 'info' | 'risk' | 'opportunity'}) {
  const toneClass = tone === 'risk'
    ? 'border-risk-high bg-risk-high/5 text-risk-high'
    : tone === 'opportunity'
      ? 'border-trend-up bg-trend-up/5 text-trend-up'
      : 'border-secondary bg-secondary/5 text-secondary';

  return (
    <div className={`rounded border-l-2 p-2 ${toneClass}`}>
      <p className="text-xs font-bold">{label}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{value || '暂无'}</p>
    </div>
  );
}

function Metric({label, value}: {label: string; value: string}) {
  return (
    <div className="rounded-md bg-surface px-3 py-2">
      <p className="text-[11px] text-on-surface-variant">{label}</p>
      <p className="mt-1 truncate text-sm font-bold text-on-surface">{value}</p>
    </div>
  );
}

function buildVisibleMetrics(card?: HotspotItem) {
  const metrics = card?.metrics || {};
  const items = [
    ['浏览', metrics.views],
    ['点赞', metrics.likes],
    ['评论', metrics.comments],
    ['分享', metrics.shares],
    ['Star', metrics.stars],
    ['Fork', metrics.forks],
  ] as const;

  return items
    .filter(([, value]) => typeof value === 'number' && value > 0)
    .map(([label, value]) => ({
      label,
      value: formatNumber(value),
    }));
}
