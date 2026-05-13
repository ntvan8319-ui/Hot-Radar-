import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AlertTriangle, BarChart2, Layers, TrendingUp} from 'lucide-react';
import {api} from './api/client';
import HotspotDetailView from './components/HotspotDetailView';
import MetricCard from './components/MetricCard';
import RankingTable from './components/RankingTable';
import AgentPanel from './layout/AgentPanel';
import SideNavBar from './layout/SideNavBar';
import TopNavBar from './layout/TopNavBar';
import {
  AiSummary,
  CATEGORY_LABELS,
  CardDetailResponse,
  ContentCategory,
  HomeResponse,
  HotspotItem,
  SearchResponse,
  formatNumber,
  getSourceLabel,
} from './types';

type ViewMode = 'home' | 'search' | 'detail';
type RankingScope = 'all' | ContentCategory;

export default function App() {
  const [home, setHome] = useState<HomeResponse | null>(null);
  const [cards, setCards] = useState<HotspotItem[]>([]);
  const [allCards, setAllCards] = useState<HotspotItem[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<CardDetailResponse | null>(null);
  const [searchResult, setSearchResult] = useState<SearchResponse | null>(null);
  const [mode, setMode] = useState<ViewMode>('home');
  const [rankingScope, setRankingScope] = useState<RankingScope>('all');
  const [isAgentCollapsed, setIsAgentCollapsed] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'refreshing'>('idle');
  const [detailLoading, setDetailLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [healthLabel, setHealthLabel] = useState('检查中');
  const detailRequestId = useRef(0);

  const loadDetail = useCallback(async (card: HotspotItem) => {
    const requestId = detailRequestId.current + 1;
    detailRequestId.current = requestId;
    setMode((currentMode) => (currentMode === 'search' ? 'search' : 'detail'));
    setSelectedDetail({card, related_cards: []});
    setDetailLoading(false);
    setAiLoading(true);
    setDetailError(null);

    void api.cardDetail(card.id, {includeAi: true})
      .then((detail) => {
        if (detailRequestId.current !== requestId) return;
        setSelectedDetail((current) => {
          if (current?.card.id !== card.id) return current;
          return {
            ...current,
            card: detail.card,
            related_cards: detail.related_cards,
            ai_summary: detail.ai_summary,
            ai_meta: detail.ai_meta,
            ai_prompt: detail.ai_prompt,
          };
        });
      })
      .catch(() => {
        if (detailRequestId.current !== requestId) return;
        setSelectedDetail((current) => current?.card.id === card.id ? {...current, ai_summary: undefined, ai_meta: {status: 'error'}} : current);
      })
      .finally(() => {
        if (detailRequestId.current === requestId) setAiLoading(false);
      });

    try {
      const detail = await api.cardDetail(card.id, {includeAi: false});
      if (detailRequestId.current !== requestId) return;
      setSelectedDetail((current) => {
        if (current?.card.id !== card.id) return current;
        return {
          ...current,
          card: detail.card,
          related_cards: detail.related_cards,
          ai_prompt: current.ai_prompt || detail.ai_prompt,
        };
      });
    } catch (requestError) {
      if (detailRequestId.current !== requestId) return;
      setDetailError(getErrorMessage(requestError, '热点详情加载失败'));
      setSelectedDetail({
        card,
        related_cards: [],
      });
    } finally {
      if (detailRequestId.current === requestId) setDetailLoading(false);
    }
  }, []);

  const loadHome = useCallback(async (intent: 'loading' | 'refreshing' = 'loading') => {
    setStatus(intent);
    setError(null);
    try {
      const [health, homeResponse, todayResponse] = await Promise.all([
        api.health().catch(() => null),
        api.home(),
        api.todayCards(),
      ]);
      setHealthLabel(health?.ok ? '正常' : '未知');
      setHome(homeResponse);
      setCards(homeResponse.top_cards || []);
      setAllCards(todayResponse.cards || homeResponse.top_cards || []);
      setSearchResult(null);
      setMode('home');
      setRankingScope('all');

      const firstCard = homeResponse.top_cards?.[0];
      if (firstCard) {
        await loadDetail(firstCard);
        setMode('home');
      } else {
        setSelectedDetail(null);
        setAiLoading(false);
      }
    } catch (requestError) {
      setHealthLabel('异常');
      setError(getErrorMessage(requestError, '首页数据加载失败'));
    } finally {
      setStatus('idle');
    }
  }, [loadDetail]);

  useEffect(() => {
    void loadHome();
  }, [loadHome]);

  const handleSearch = useCallback(async (query: string) => {
    if (!query) {
      await loadHome('refreshing');
      return;
    }

    setStatus('loading');
    setError(null);
    setMode('search');
    setRankingScope('all');
    try {
      const result = await api.search(query);
      setSearchResult(result);
      setCards(result.cards || []);
      if (result.cards?.[0]) {
        await loadDetail(result.cards[0]);
        setMode('search');
      } else {
        setSelectedDetail(null);
        setAiLoading(false);
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, '搜索失败'));
    } finally {
      setStatus('idle');
    }
  }, [loadDetail, loadHome]);

  const handleRefresh = useCallback(async () => {
    if (mode === 'search' && searchResult?.query) {
      await handleSearch(searchResult.query);
      return;
    }
    await loadHome('refreshing');
  }, [handleSearch, loadHome, mode, searchResult?.query]);

  const metrics = home?.metrics;
  const selectedCard = selectedDetail?.card;
  const aiSummary: AiSummary | undefined = searchResult?.ai_summary || selectedDetail?.ai_summary;
  const isBusy = status === 'loading' || status === 'refreshing';
  const currentScopeCards = useMemo(() => {
    if (mode === 'search') return cards;
    if (rankingScope === 'all') return home?.top_cards || cards;
    const categoryCards = allCards.filter((item) => item.category === rankingScope);
    if (categoryCards.length > 0) return categoryCards;
    return home?.category_rankings.find((item) => item.category === rankingScope)?.top_cards || [];
  }, [allCards, cards, home?.category_rankings, home?.top_cards, mode, rankingScope]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: home?.top_cards?.length || cards.length || 0,
    };
    for (const item of home?.category_rankings || []) {
      counts[item.category] = item.count;
    }
    return counts;
  }, [cards.length, home?.category_rankings, home?.top_cards?.length]);

  const dashboardMetrics = useMemo(() => {
    const topCards = currentScopeCards;
    const activeCategory = rankingScope === 'all'
      ? null
      : home?.category_rankings.find((item) => item.category === rankingScope) || null;
    const categoryRankings = home?.category_rankings || [];
    const sourceDistribution = home?.source_distribution || [];
    const categoryTotal = categoryRankings.reduce((sum, item) => sum + item.count, 0);
    const categoryHotScore = categoryRankings.reduce((sum, item) => sum + item.hot_score, 0);
    const topCardsHotScore = topCards.reduce((sum, item) => sum + item.hot_score, 0);
    const maxTopCardScore = topCards.reduce((max, item) => Math.max(max, item.hot_score), 0);
    const sourceBuckets = buildSourceBuckets(topCards);
    const isScopedHome = mode !== 'search' && rankingScope !== 'all';
    const totalCards = isScopedHome
      ? pickPositiveNumber(activeCategory?.count, topCards.length)
      : pickPositiveNumber(metrics?.total_cards, categoryTotal, topCards.length, cards.length);
    const totalHotScore = isScopedHome
      ? pickPositiveNumber(activeCategory?.hot_score, topCardsHotScore)
      : pickPositiveNumber(metrics?.total_hot_score, categoryHotScore, topCardsHotScore);

    return {
      total_cards: totalCards,
      total_hot_score: totalHotScore,
      average_hot_score: pickPositiveNumber(
        isScopedHome ? activeCategory?.average_hot_score : metrics?.average_hot_score,
        totalCards > 0 && totalHotScore > 0 ? totalHotScore / totalCards : 0,
      ),
      max_hot_score: pickPositiveNumber(isScopedHome || mode === 'search' ? maxTopCardScore : metrics?.max_hot_score, maxTopCardScore),
      categories: pickPositiveNumber(
        isScopedHome ? 1 : metrics?.categories,
        categoryRankings.length,
        new Set(topCards.map((item) => item.category)).size,
      ),
      sources: pickPositiveNumber(
        isScopedHome ? sourceBuckets.length : metrics?.sources,
        sourceDistribution.length,
        new Set(topCards.map((item) => item.source)).size,
      ),
      top_source: isScopedHome || mode === 'search' ? sourceBuckets[0] : sourceDistribution[0],
    };
  }, [cards, currentScopeCards, home?.category_rankings, home?.source_distribution, metrics, mode, rankingScope]);
  const rankingCards = useMemo(() => {
    return currentScopeCards;
  }, [currentScopeCards]);
  const rankingTitle = mode === 'search'
    ? '搜索结果'
    : rankingScope === 'all'
      ? '综合热点 TOP 10'
      : `${CATEGORY_LABELS[rankingScope]}热点全部排序`;
  const pageTitle = mode === 'search' && searchResult
    ? `搜索结果：${searchResult.query}`
    : rankingScope === 'all'
      ? '今日热点总览'
      : `${CATEGORY_LABELS[rankingScope]}热点总览`;
  const pageSubtitle = mode === 'search'
    ? `返回 ${cards.length} 条相关热点，摘要仅基于当前搜索结果。`
    : rankingScope === 'all'
      ? '按后端统一 hot_score 排序，展示跨平台综合热点。'
      : `当前只看${CATEGORY_LABELS[rankingScope]}板块，排序、指标和补充信息都围绕该板块。`;

  const handleScopeChange = useCallback((scope: RankingScope) => {
    setMode('home');
    setSearchResult(null);
    setRankingScope(scope);

    const nextCards = scope === 'all'
      ? home?.top_cards || cards
      : allCards.filter((item) => item.category === scope);

    if (nextCards[0]) {
      void loadDetail(nextCards[0]).then(() => setMode('home'));
    } else {
      setSelectedDetail(null);
      setAiLoading(false);
    }
  }, [allCards, cards, home?.top_cards, loadDetail]);

  const metricCards = useMemo(() => [
    {
      title: '热点概览',
      value: formatNumber(dashboardMetrics.total_cards),
      detail: `来源 ${dashboardMetrics.sources} 个，分类 ${dashboardMetrics.categories} 个`,
      Icon: Layers,
      iconColorClass: 'text-primary',
      barsThemeClass: 'bg-primary',
    },
    {
      title: '综合热度',
      value: formatNumber(dashboardMetrics.total_hot_score),
      detail: `平均热度 ${formatNumber(dashboardMetrics.average_hot_score)}`,
      Icon: TrendingUp,
      iconColorClass: 'text-secondary',
      barsThemeClass: 'bg-secondary',
    },
    {
      title: '最高热度',
      value: formatNumber(dashboardMetrics.max_hot_score),
      detail: selectedCard ? `当前位置：${getSourceLabel(selectedCard.source)}` : '等待选择热点',
      Icon: AlertTriangle,
      iconColorClass: 'text-heat-warning',
      barsThemeClass: 'bg-heat-warning',
    },
    {
      title: '来源贡献',
      value: formatNumber(dashboardMetrics.top_source?.hot_score),
      detail: dashboardMetrics.top_source
        ? `${getSourceLabel(dashboardMetrics.top_source.source)} 占比 ${dashboardMetrics.top_source.percentage}%`
        : '暂无来源数据',
      Icon: BarChart2,
      iconColorClass: 'text-trend-up',
      barsThemeClass: 'bg-trend-up',
    },
  ], [dashboardMetrics, selectedCard]);

  return (
    <div className="min-h-screen bg-background-main font-sans text-on-surface">
      <TopNavBar
        onSearch={handleSearch}
        onRefresh={handleRefresh}
        isRefreshing={isBusy}
        currentQuery={searchResult?.query}
      />
      <SideNavBar
        healthLabel={healthLabel}
        apiBaseUrl={api.baseUrl}
        activeScope={rankingScope}
        categoryCounts={categoryCounts}
        onScopeChange={handleScopeChange}
      />
      <AgentPanel
        summary={aiSummary}
        selectedCard={selectedCard}
        relatedCards={selectedDetail?.related_cards || []}
        mode={mode}
        isLoading={aiLoading || (isBusy && !selectedCard)}
        isCollapsed={isAgentCollapsed}
        onToggle={() => setIsAgentCollapsed((value) => !value)}
        onSelectRelated={loadDetail}
      />

      <main className={`ml-[var(--spacing-sidebar-width)] min-h-screen p-[var(--spacing-gutter)] pt-[calc(var(--spacing-header-height)+var(--spacing-gutter))] transition-[margin] duration-200 ${isAgentCollapsed ? 'mr-0' : 'mr-[var(--spacing-agent-width)]'}`}>
        {error && (
          <div className="mb-4 rounded-lg border border-risk-high/20 bg-risk-high/5 px-4 py-3 text-sm text-risk-high">
            {error}
          </div>
        )}

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {metricCards.map((card) => (
            <MetricCard key={card.title} {...card} />
          ))}
        </div>

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {pageTitle}
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">{pageSubtitle}</p>
          </div>
          {status === 'refreshing' && <span className="text-xs font-semibold text-primary">正在刷新...</span>}
        </div>

        <div className="grid h-[560px] grid-cols-12 gap-6">
          <HotspotDetailView
            card={selectedCard}
            relatedCards={selectedDetail?.related_cards || []}
            contextCards={rankingCards}
            isLoading={detailLoading || (isBusy && !selectedCard)}
            error={detailError || undefined}
            onSelectRelated={loadDetail}
          />
          <RankingTable
            cards={rankingCards}
            selectedId={selectedCard?.id}
            title={rankingTitle}
            emptyLabel={isBusy ? '正在读取后端数据...' : '暂无热点数据'}
            onSelect={loadDetail}
          />
        </div>
      </main>
    </div>
  );
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return `${fallback}：${error.message}`;
  return fallback;
}

function pickPositiveNumber(...values: Array<number | null | undefined>): number {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return 0;
}

function buildSourceBuckets(cards: HotspotItem[]) {
  const totalHotScore = cards.reduce((sum, card) => sum + card.hot_score, 0);
  const buckets = new Map<string, {source: string; count: number; hot_score: number; percentage: number}>();

  for (const card of cards) {
    const bucket = buckets.get(card.source) || {
      source: card.source,
      count: 0,
      hot_score: 0,
      percentage: 0,
    };
    bucket.count += 1;
    bucket.hot_score += card.hot_score;
    buckets.set(card.source, bucket);
  }

  return [...buckets.values()]
    .map((bucket) => ({
      ...bucket,
      hot_score: Number(bucket.hot_score.toFixed(2)),
      percentage: totalHotScore > 0 ? Number(((bucket.hot_score / totalHotScore) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.hot_score - a.hot_score);
}
