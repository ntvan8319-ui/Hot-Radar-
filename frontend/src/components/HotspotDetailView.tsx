import {ExternalLink, Eye, GitFork, Heart, MessageCircle, Share2, Star} from 'lucide-react';
import type {ReactNode} from 'react';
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

export default function HotspotDetailView({card, relatedCards, isLoading, error, onSelectRelated}: HotspotDetailViewProps) {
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
  const visibleMetrics = buildVisibleMetrics(card.metrics || {});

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

      <div className="hide-scrollbar grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-2">
        <div className="space-y-5">
          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">热点解释</h4>
            <div className="space-y-3 text-sm leading-relaxed text-on-surface">
              <p>{detail.what || card.summary || '暂无结构化说明。'}</p>
              {detail.why_hot && (
                <p>
                  <span className="font-semibold text-primary">为什么热：</span>
                  {detail.why_hot}
                </p>
              )}
            </div>
          </section>

          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">主要观点</h4>
            {points.length > 0 ? (
              <ul className="space-y-2">
                {points.map((point, index) => (
                  <li key={`${point}-${index}`} className="rounded-md bg-surface px-3 py-2 text-sm text-on-surface">
                    {point}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-on-surface-variant">后端暂未提供观点拆解。</p>
            )}
          </section>

          <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Insight label="风险" value={detail.risk} tone="risk" />
            <Insight label="机会" value={detail.opportunity} tone="opportunity" />
          </section>
        </div>

        <div className="space-y-5">
          <section>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">平台指标</h4>
            <div className="grid grid-cols-2 gap-3">
              <Metric label="综合热度" value={formatNumber(card.hot_score)} />
              <Metric label="核心指标" value={getPrimaryMetric(card.metrics || {})} />
              {visibleMetrics.map((metric) => (
                <div key={metric.label} className="contents">
                  <Metric label={metric.label} value={metric.value} icon={metric.icon} />
                </div>
              ))}
              {visibleMetrics.length === 0 && (
                <div className="col-span-2 rounded-md bg-surface px-3 py-2 text-xs leading-relaxed text-on-surface-variant">
                  当前来源暂未提供点赞、评论、分享等互动指标。
                </div>
              )}
              <Metric label="来源排名" value={card.rank ? `#${card.rank}` : '暂无'} />
            </div>
          </section>

          <section>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">相关热点</h4>
            <div className="space-y-2">
              {relatedCards.length === 0 ? (
                <p className="text-sm text-on-surface-variant">暂无相关热点。</p>
              ) : (
                relatedCards.map((item) => (
                  <button
                    key={item.id}
                    className="w-full rounded-md border border-border-subtle bg-surface p-3 text-left transition-colors hover:border-primary/50 hover:bg-primary/5"
                    onClick={() => onSelectRelated(item)}
                  >
                    <p className="truncate text-sm font-semibold text-on-surface">{item.title}</p>
                    <p className="mt-1 truncate text-xs text-on-surface-variant">
                      {CATEGORY_LABELS[item.category]} · {getSourceLabel(item.source)} · {formatNumber(item.hot_score)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}

function buildVisibleMetrics(metrics: HotspotItem['metrics']) {
  const items = [
    {label: '浏览', value: metrics.views, icon: <Eye className="h-3.5 w-3.5" />},
    {label: '点赞', value: metrics.likes, icon: <Heart className="h-3.5 w-3.5" />},
    {label: '评论', value: metrics.comments, icon: <MessageCircle className="h-3.5 w-3.5" />},
    {label: '分享', value: metrics.shares, icon: <Share2 className="h-3.5 w-3.5" />},
    {label: 'Star', value: metrics.stars, icon: <Star className="h-3.5 w-3.5" />},
    {label: 'Fork', value: metrics.forks, icon: <GitFork className="h-3.5 w-3.5" />},
  ];

  return items
    .filter((item) => typeof item.value === 'number' && item.value > 0)
    .map((item) => ({
      label: item.label,
      value: formatNumber(item.value),
      icon: item.icon,
    }));
}

function Insight({label, value, tone}: {label: string; value?: string; tone: 'risk' | 'opportunity'}) {
  return (
    <div className={`rounded-md border px-3 py-3 ${tone === 'risk' ? 'border-risk-high/20 bg-risk-high/5' : 'border-trend-up/20 bg-trend-up/5'}`}>
      <p className={`mb-1 text-xs font-bold ${tone === 'risk' ? 'text-risk-high' : 'text-trend-up'}`}>{label}</p>
      <p className="text-sm leading-relaxed text-on-surface-variant">{value || '暂无'}</p>
    </div>
  );
}

function Metric({label, value, icon}: {label: string; value: string; icon?: ReactNode}) {
  return (
    <div className="rounded-md bg-surface px-3 py-2">
      <p className="text-[11px] text-on-surface-variant">{label}</p>
      <p className="mt-1 flex items-center gap-1 text-sm font-bold text-on-surface">
        {icon}
        {value}
      </p>
    </div>
  );
}
