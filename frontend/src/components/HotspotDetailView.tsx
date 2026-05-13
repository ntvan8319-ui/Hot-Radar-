import {ExternalLink, FileText, Layers} from 'lucide-react';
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
  contextCards?: HotspotItem[];
  isLoading: boolean;
  error?: string;
  onSelectRelated: (card: HotspotItem) => void;
}

export default function HotspotDetailView({card, relatedCards, contextCards = [], isLoading, error, onSelectRelated}: HotspotDetailViewProps) {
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
  const supplementCards = buildSupplementCards(card, contextCards, relatedCards);
  const sourceStats = buildSourceStats([card, ...supplementCards]);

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
              <FileText className="h-4 w-4 text-white" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-secondary">热点原始信息</h4>
              <p className="text-xs text-on-surface-variant">来自标题、摘要、热度和来源指标</p>
            </div>
          </div>

          <p className="text-base leading-relaxed text-on-surface">{detail.what || card.summary || '暂无结构化说明。'}</p>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <Signal label="综合热度" value={formatNumber(card.hot_score)} />
            <Signal label="核心指标" value={getPrimaryMetric(card.metrics || {})} />
            <Signal label="来源排名" value={card.rank ? `#${card.rank}` : '暂无'} />
          </div>
        </section>

        <section className="mt-4 rounded-lg border border-border-subtle bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
              <Layers className="h-4 w-4 text-white" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-primary">板块热度补充</h4>
              <p className="text-xs text-on-surface-variant">同一板块内的其它高热信号和来源覆盖</p>
            </div>
          </div>

          {sourceStats.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {sourceStats.map((item) => (
                <span key={item.source} className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant">
                  {getSourceLabel(item.source)} {item.count} 条
                </span>
              ))}
            </div>
          )}

          {supplementCards.length === 0 ? (
            <p className="rounded-md bg-surface px-3 py-3 text-sm text-on-surface-variant">
              当前板块暂时只有这一条高热数据，后续采集到更多来源后会自动补充。
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {supplementCards.slice(0, 4).map((item, index) => (
                <button
                  key={item.id}
                  className="rounded-md border border-border-subtle bg-surface px-3 py-3 text-left transition-colors hover:border-primary/50 hover:bg-primary/5"
                  onClick={() => onSelectRelated(item)}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-primary">#{index + 2}</span>
                    <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-bold text-secondary">
                      {TYPE_LABELS[item.type]}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm font-semibold text-on-surface">{item.title}</p>
                  <p className="mt-2 truncate text-[11px] text-on-surface-variant">
                    {getSourceLabel(item.source)} · {getPrimaryMetric(item.metrics || {})} · 综合热度 {formatNumber(item.hot_score)}
                  </p>
                </button>
              ))}
            </div>
          )}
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

function buildSupplementCards(card: HotspotItem, contextCards: HotspotItem[], relatedCards: HotspotItem[]) {
  const merged = [...contextCards, ...relatedCards]
    .filter((item) => item.id !== card.id)
    .filter((item) => item.category === card.category || contextCards.some((contextItem) => contextItem.id === item.id));

  const seen = new Set<string>();
  return merged
    .filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .sort((a, b) => b.hot_score - a.hot_score)
    .slice(0, 6);
}

function buildSourceStats(cards: HotspotItem[]) {
  const buckets = new Map<string, {source: string; count: number}>();

  for (const card of cards) {
    const bucket = buckets.get(card.source) || {source: card.source, count: 0};
    bucket.count += 1;
    buckets.set(card.source, bucket);
  }

  return [...buckets.values()].sort((a, b) => b.count - a.count).slice(0, 6);
}
