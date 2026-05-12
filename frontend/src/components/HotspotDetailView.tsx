import {ExternalLink, Flame, Sparkles} from 'lucide-react';
import {
  CATEGORY_LABELS,
  formatDateTime,
  formatNumber,
  getPrimaryMetric,
  getSourceLabel,
  HotspotItem,
  TYPE_LABELS,
} from '../types';

interface HotspotDetailViewProps {
  card?: HotspotItem;
  relatedCards: HotspotItem[];
  isLoading: boolean;
  error?: string;
  onSelectRelated: (card: HotspotItem) => void;
}

export default function HotspotDetailView({card, isLoading, error}: HotspotDetailViewProps) {
  if (isLoading) {
    return (
      <section className="col-span-7 flex h-full items-center justify-center rounded-lg border border-border-subtle bg-surface-panel shadow-sm">
        <p className="text-sm text-on-surface-variant">正在加载热点详情...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="col-span-7 flex h-full items-center justify-center rounded-lg border border-border-subtle bg-surface-panel px-6 text-center shadow-sm">
        <p className="text-sm text-risk-high">{error}</p>
      </section>
    );
  }

  if (!card) {
    return (
      <section className="col-span-7 flex h-full items-center justify-center rounded-lg border border-border-subtle bg-surface-panel px-6 text-center shadow-sm">
        <p className="text-sm text-on-surface-variant">暂无可展示的热点，刷新后会自动从后端读取最新数据。</p>
      </section>
    );
  }

  const detail = card.detail || {};
  const points = Array.isArray(detail.main_points) ? detail.main_points : [];

  return (
    <section className="col-span-7 flex h-full flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface-panel shadow-sm">
      <div className="border-b border-border-subtle px-6 py-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">{CATEGORY_LABELS[card.category]}</span>
          <span className="rounded-full bg-secondary/10 px-2 py-1 text-xs font-semibold text-secondary">{TYPE_LABELS[card.type]}</span>
          <span className="text-xs text-on-surface-variant">{getSourceLabel(card.source)}</span>
          <span className="text-xs text-on-surface-variant">{formatDateTime(card.published_at)}</span>
        </div>
        <div className="flex items-start justify-between gap-5">
          <div className="min-w-0">
            <h2 className="line-clamp-2 text-xl font-bold tracking-tight text-on-surface">{card.title}</h2>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-on-surface-variant">{card.summary || '后端暂未提供摘要。'}</p>
          </div>
          <a
            className="inline-flex flex-shrink-0 items-center gap-1 rounded-md border border-border-subtle px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"
            href={card.url}
            target="_blank"
            rel="noreferrer"
          >
            原文
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="hide-scrollbar flex-1 overflow-y-auto p-6">
        <section className="rounded-lg border border-secondary/20 bg-surface-bright p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-secondary">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-secondary">原文火爆核心</h4>
              <p className="text-xs text-on-surface-variant">基于标题、热度、排名与结构化摘要生成</p>
            </div>
          </div>

          <p className="text-base leading-relaxed text-on-surface">{detail.what || card.summary || '暂无结构化说明。'}</p>

          <div className="mt-4 rounded-md border-l-2 border-primary bg-primary/5 p-3">
            <p className="text-xs font-bold text-primary">为什么火</p>
            <p className="mt-1 text-sm leading-relaxed text-on-surface-variant">
              {detail.why_hot || `该内容来自${getSourceLabel(card.source)}，综合热度为 ${formatNumber(card.hot_score)}。`}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <Signal label="综合热度" value={formatNumber(card.hot_score)} />
            <Signal label="核心指标" value={getPrimaryMetric(card.metrics || {})} />
            <Signal label="来源排名" value={card.rank ? `#${card.rank}` : '暂无'} />
          </div>

          {points.length > 0 && (
            <div className="mt-5">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">核心看点</h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {points.slice(0, 4).map((point, index) => (
                  <div key={`${point}-${index}`} className="rounded-md bg-white px-3 py-3 text-sm leading-relaxed text-on-surface shadow-sm">
                    <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded bg-secondary/10 text-xs font-bold text-secondary">
                      {index + 1}
                    </span>
                    {point}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center gap-2 rounded-md bg-heat-warning/10 px-3 py-2 text-sm text-on-surface">
            <Flame className="h-4 w-4 flex-shrink-0 text-heat-warning" />
            <span>风险、机会、平台指标和相关热点已移到右侧 AI 分析面板，便于集中查看。</span>
          </div>
        </section>
      </div>
    </section>
  );
}

function Signal({label, value}: {label: string; value: string}) {
  return (
    <div className="rounded-md bg-white px-3 py-3 shadow-sm">
      <p className="text-[11px] text-on-surface-variant">{label}</p>
      <p className="mt-1 truncate text-base font-bold text-on-surface">{value}</p>
    </div>
  );
}
