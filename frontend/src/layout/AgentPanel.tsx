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
  const fallbackTldr = buildFallbackTldr(summary, detail, selectedCard);
  const fallbackFocus = buildFallbackFocus(selectedCard, detail, points);
  const fallbackRisk = buildFallbackImpact(selectedCard, detail);
  const advice = buildActionAdvice(summary?.action_advice);
  const primaryEmotion = usefulPanelText(summary?.sentiment_focus?.primary_emotion || summary?.sentiment) || inferPrimaryEmotion(selectedCard);
  const focus = usefulPanelText(summary?.sentiment_focus?.focus) || fallbackFocus;
  const dataNote = usefulPanelText(summary?.sentiment_focus?.data_note) || buildDataNote(selectedCard, detail, summary);

  return {
    tldr: fallbackTldr,
    sentiment: {
      primaryEmotion,
      focus,
      opposingViews: summary?.sentiment_focus?.opposing_views || [],
      dataNote,
    },
    impact: {
      summary: usefulPanelText(summary?.impact_prediction?.summary) || fallbackRisk,
      affectedAreas: nonEmptyList(summary?.impact_prediction?.affected_areas, [
        selectedCard ? CATEGORY_LABELS[selectedCard.category] : '',
        selectedCard ? getSourceLabel(selectedCard.source) : '',
      ]),
      secondaryRisks: nonEmptyList(summary?.impact_prediction?.secondary_risks, buildFallbackRisks(selectedCard, detail)),
      uncertainty: usefulPanelText(summary?.impact_prediction?.uncertainty) || '',
    },
    advice,
  };
}

function buildFallbackTldr(summary: AiSummary | undefined, detail: HotspotItem['detail'], card?: HotspotItem) {
  const candidates = [summary?.tldr, summary?.what, detail.what, card?.summary, card?.title];
  const candidate = candidates.map((item) => usefulPanelText(item)).find(Boolean) || '选择一个热点后，这里会展示后端返回的舆情分析。';

  if (candidate.length > 140 && card?.title) {
    return `${clipText(card.title, 54)}正在${getSourceLabel(card.source)}热榜发酵，当前更适合作为热点信号跟踪。`;
  }

  return clipText(candidate, 120);
}

function buildFallbackFocus(card: HotspotItem | undefined, detail: HotspotItem['detail'], points: string[]) {
  if (!card) return '请选择一个热点后查看争议线索。';

  const title = clipText(card.title, 42);
  const source = getSourceLabel(card.source);
  const category = CATEGORY_LABELS[card.category];
  const hasQuestionTone = /[?？吗何为何|如何|是否|合理|原因|怎么|为什么]/.test(card.title);
  const hasInteractiveSignal = hasPositiveNumber(card.metrics.comments) || hasPositiveNumber(card.metrics.shares) || hasPositiveNumber(card.metrics.likes);

  if (hasQuestionTone || card.type === 'qa') {
    return `争议线索集中在“${title}”这个问题本身，适合继续核对事实依据、不同立场和后续影响。`;
  }

  if (hasInteractiveSignal) {
    return `该热点已有可见互动指标，重点观察讨论是否围绕“${title}”继续分化或向其它平台扩散。`;
  }

  if (card.source === 'weibo' || card.source === 'baidu' || card.source === 'toutiao') {
    return `这是${source}榜单信号，当前重点是确认事件事实、热度来源和跨平台扩散，不直接判断支持或反对比例。`;
  }

  if (points[0]) return clipText(points[0], 96);
  if (detail.why_hot) return clipText(detail.why_hot, 96);

  return `关注点主要落在${category}板块中的“${title}”，需要更多正文或评论样本才能判断真实争议。`;
}

function buildDataNote(card: HotspotItem | undefined, detail: HotspotItem['detail'], summary?: AiSummary) {
  if (usefulPanelText(summary?.sentiment_focus?.data_note)) return String(summary?.sentiment_focus?.data_note);
  if (!card) return '';

  const hasTextAnchor = Boolean(getTextAnchor(card, detail));
  const hasInteraction = hasPositiveNumber(card.metrics.comments) || hasPositiveNumber(card.metrics.shares) || hasPositiveNumber(card.metrics.likes);

  if (hasInteraction) {
    return '已使用公开互动指标辅助判断，但未抓取完整评论区；不输出情绪占比。';
  }

  if (hasTextAnchor) {
    return '已使用标题、摘要和热榜描述作为文本锚点；未接入完整评论区，情绪仅作低置信线索。';
  }

  return '当前只有榜单、标题和热度数据，不能判断真实舆论立场，只展示关注点线索。';
}

function buildFallbackImpact(card: HotspotItem | undefined, detail: HotspotItem['detail']) {
  const risk = usefulPanelText(detail.risk);
  if (risk && !isGenericHotlistText(risk)) return clipText(risk, 120);
  if (!card) return '需要结合原始链接、正文和评论区继续复核，避免把榜单热度误判为事实结论。';

  const category = CATEGORY_LABELS[card.category];
  const source = getSourceLabel(card.source);
  return `短期影响主要体现在${category}板块关注度上升；是否外溢，需要继续观察${source}之外的相关报道和讨论。`;
}

function buildFallbackRisks(card: HotspotItem | undefined, detail: HotspotItem['detail']) {
  const risks = [];
  const risk = usefulPanelText(detail.risk);
  if (risk && !isGenericHotlistText(risk)) risks.push(risk);

  if (card) {
    if (!getTextAnchor(card, detail)) risks.push('缺少正文或评论样本，情绪判断置信度有限。');
    if (card.source === 'weibo' || card.source === 'douyin' || card.source === 'bilibili-hot-search') risks.push('平台榜单变化较快，需要复核原始链接。');
    if (hasPositiveNumber(card.metrics.comments)) risks.push('评论互动已出现，后续可重点观察争议是否扩大。');
  }

  return risks.length > 0 ? risks : ['需要结合原始链接和更多平台信号继续复核。'];
}

function inferPrimaryEmotion(card?: HotspotItem) {
  if (!card) return '观望';

  const text = `${card.title} ${card.summary} ${card.tags.join(' ')}`.toLowerCase();
  if (/通报|调查|曝光|偷拍|造谣|辟谣|道歉|处罚|封禁|争议|质疑|回应/.test(text)) return '质疑/关注';
  if (/事故|地震|遇难|去世|病毒|灾|受伤|风险|危机/.test(text)) return '关切';
  if (/cpi|通胀|股|基金|债|汇率|关税|涨停|下跌|暴涨|暴跌|并购/.test(text)) return '观望/焦虑';
  if (/发布|首款|突破|ai|模型|机器人|机甲|芯片|开源/.test(text)) return '好奇/观望';
  if (card.category === 'entertainment') return '吃瓜/好奇';
  return '关注/观望';
}

function getTextAnchor(card: HotspotItem, detail: HotspotItem['detail']) {
  const rawItem = isRecord(card.raw?.item) ? card.raw.item : null;
  const extra = isRecord(rawItem?.extra) ? rawItem.extra : null;
  return usefulPanelText(extra?.hover) || usefulPanelText(detail.what) || usefulPanelText(card.summary);
}

function usefulPanelText(value: unknown) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  if (/^(unknown|none|null|暂无|未知|不确定)$/i.test(text)) return '';
  return text;
}

function clipText(value: string, maxLength: number) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1)}…`;
}

function hasPositiveNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isGenericHotlistText(value: string) {
  return [
    '榜单',
    '热搜信号',
    '第三方聚合源',
    '不能直接等同全网舆情',
  ].some((item) => value.includes(item));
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
