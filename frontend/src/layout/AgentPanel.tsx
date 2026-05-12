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
  const analysis = buildAnalysis(summary, detail, selectedCard);
  const description = isLoading ? '正在读取数据...' : mode === 'search' ? '基于当前搜索结果生成舆情分析' : '基于当前卡片生成舆情分析';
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
        {isLoading ? (
          <PanelSection icon={<Sparkles className="h-3 w-3 text-white" />} title="AI 舆情分析">
            <p className="text-sm text-on-surface-variant">正在整理当前热点信息...</p>
          </PanelSection>
        ) : (
          <>
            <PanelSection icon={<Sparkles className="h-3 w-3 text-white" />} title="热点总结">
              <p className="text-sm leading-relaxed text-on-surface">{analysis.tldr}</p>
            </PanelSection>

            <PanelSection title="探针">
              <div className="space-y-2">
                <InsightCard label="主要情绪" value={analysis.sentiment.primaryEmotion} tone="info" />
                <InsightCard label="争议焦点" value={analysis.sentiment.focus} tone="info" />
                {analysis.sentiment.opposingViews.map((view, index) => (
                  <div key={`${view.side}-${index}`} className="contents">
                    <InsightCard
                      label={view.side || `观点 ${index + 1}`}
                      value={[view.view, view.estimated_share && `占比：${view.estimated_share}`, view.evidence && `依据：${view.evidence}`]
                        .filter(Boolean)
                        .join('；')}
                      tone="info"
                    />
                  </div>
                ))}
                {analysis.sentiment.dataNote && <p className="text-[11px] leading-relaxed text-on-surface-variant">{analysis.sentiment.dataNote}</p>}
              </div>
            </PanelSection>

            <PanelSection title="关联追踪">
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-on-surface">{analysis.impact.summary}</p>
                <TagList label="影响面" items={analysis.impact.affectedAreas} />
                <TagList label="次生风险" items={analysis.impact.secondaryRisks} tone="risk" />
                {analysis.impact.uncertainty && <p className="text-[11px] leading-relaxed text-on-surface-variant">{analysis.impact.uncertainty}</p>}
              </div>
            </PanelSection>

            {analysis.advice && (
              <PanelSection title="落地建议">
                <div className="space-y-3">
                  {analysis.advice.summary && <p className="text-sm leading-relaxed text-on-surface">{analysis.advice.summary}</p>}
                  <ActionList items={analysis.advice.items} />
                  {analysis.advice.urgency && <Metric label="紧急程度" value={analysis.advice.urgency} />}
                </div>
              </PanelSection>
            )}
          </>
        )}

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

function buildAnalysis(summary: AiSummary | undefined, detail: HotspotItem['detail'], selectedCard?: HotspotItem) {
  const points = summary?.main_points || detail.main_points || [];
  const fallbackTldr = summary?.tldr || summary?.what || detail.what || selectedCard?.summary || '选择一个热点后，这里会展示后端返回的舆情分析。';
  const fallbackFocus = summary?.why_hot || detail.why_hot || points[0] || '当前数据主要来自榜单、标题、摘要和相关卡片，暂不足以还原完整评论区分歧。';
  const fallbackRisk = summary?.risk || detail.risk || '需要结合原始链接、正文和评论区继续复核，避免把榜单热度误判为事实结论。';
  const advice = buildActionAdvice(summary?.action_advice);

  return {
    tldr: fallbackTldr,
    sentiment: {
      primaryEmotion: summary?.sentiment_focus?.primary_emotion || summary?.sentiment || 'unknown',
      focus: summary?.sentiment_focus?.focus || fallbackFocus,
      opposingViews: summary?.sentiment_focus?.opposing_views || [],
      dataNote: summary?.sentiment_focus?.data_note || (!summary?.sentiment_focus ? '缺少评论区或正文语料时，情绪判断仅作低置信参考。' : ''),
    },
    impact: {
      summary: summary?.impact_prediction?.summary || fallbackRisk,
      affectedAreas: nonEmptyList(summary?.impact_prediction?.affected_areas, [
        selectedCard ? CATEGORY_LABELS[selectedCard.category] : '',
        selectedCard ? getSourceLabel(selectedCard.source) : '',
      ]),
      secondaryRisks: nonEmptyList(summary?.impact_prediction?.secondary_risks, fallbackRisk ? [fallbackRisk] : []),
      uncertainty: summary?.impact_prediction?.uncertainty || '',
    },
    advice,
  };
}

function buildActionAdvice(advice: AiSummary['action_advice']) {
  if (!advice) return null;

  const summary = String(advice.summary || '').trim();
  const items = nonEmptyList(advice.items, []).filter(isUsefulAdvice);
  const usefulSummary = isUsefulAdvice(summary) ? summary : '';

  if (!usefulSummary && items.length === 0) return null;

  return {
    summary: usefulSummary,
    items,
    urgency: advice.urgency || '',
  };
}

function isUsefulAdvice(value: string | undefined) {
  const text = String(value || '').trim();
  if (!text) return false;

  const genericPatterns = [
    '这是榜单/热搜信号',
    '不一定对应单篇文章',
    '来源：',
    '后端分类',
    '适合快速补足多平台热点覆盖',
    '进入今日热卡或对应板块页',
    '适合进入今日热卡',
  ];

  return !genericPatterns.some((pattern) => text.includes(pattern));
}

function nonEmptyList(primary: Array<string | undefined> | undefined, fallback: Array<string | undefined>) {
  const values = (primary && primary.length > 0 ? primary : fallback)
    .map((item) => String(item || '').trim())
    .filter(Boolean);

  return [...new Set(values)].slice(0, 5);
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

function TagList({label, items, tone = 'info'}: {label: string; items: string[]; tone?: 'info' | 'risk'}) {
  if (items.length === 0) return null;

  const toneClass = tone === 'risk' ? 'bg-risk-high/5 text-risk-high' : 'bg-secondary/5 text-secondary';

  return (
    <div>
      <p className="mb-2 text-xs font-bold text-on-surface">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className={`rounded px-2 py-1 text-[11px] font-semibold ${toneClass}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function ActionList({items}: {items: string[]}) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      {items.slice(0, 4).map((item, index) => (
        <div key={`${item}-${index}`} className="rounded-md border border-secondary/10 bg-secondary/5 p-2">
          <p className="text-[11px] font-bold text-secondary">行动 {index + 1}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{item}</p>
        </div>
      ))}
    </div>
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
