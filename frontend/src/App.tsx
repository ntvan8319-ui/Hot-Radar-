import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AlertTriangle, BarChart2, Layers, TrendingUp} from 'lucide-react';
import {api} from './api/client';
import HotspotDetailView from './components/HotspotDetailView';
import MetricCard from './components/MetricCard';
import RankingTable from './components/RankingTable';
import SourceFilterButton from './components/SourceFilterButton';
import AgentPanel from './layout/AgentPanel';
import SideNavBar, {SidebarScope} from './layout/SideNavBar';
import TopNavBar from './layout/TopNavBar';
import {
  AiSummary,
  CATEGORY_LABELS,
  CardDetailResponse,
  ContentCategory,
  HomeResponse,
  HotspotItem,
  SearchResponse,
  SourceFilterOption,
  formatNumber,
  getSourceLabel,
} from './types';

type ViewMode = 'home' | 'search' | 'detail';
type RankingScope = SidebarScope;

export default function App() {
  const [home, setHome] = useState<HomeResponse | null>(null);
  const [cards, setCards] = useState<HotspotItem[]>([]);
  const [allCards, setAllCards] = useState<HotspotItem[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<CardDetailResponse | null>(null);
  const [searchResult, setSearchResult] = useState<SearchResponse | null>(null);
  const [mode, setMode] = useState<ViewMode>('home');
  const [rankingScope, setRankingScope] = useState<RankingScope>('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [sourceMenuOpen, setSourceMenuOpen] = useState<'metric' | 'ranking' | null>(null);
  const [isAgentCollapsed, setIsAgentCollapsed] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'refreshing'>('idle');
  const [detailLoading, setDetailLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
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
      const [homeResponse, todayResponse] = await Promise.all([
        api.home(),
        api.todayCards(),
      ]);
      setHome(homeResponse);
      setCards(homeResponse.top_cards || []);
      setAllCards(todayResponse.cards || homeResponse.top_cards || []);
      setSearchResult(null);
      setMode('home');
      setRankingScope('all');
      setSourceFilter('all');
      setSourceMenuOpen(null);

      const firstCard = homeResponse.top_cards?.[0];
      if (firstCard) {
        await loadDetail(firstCard);
        setMode('home');
      } else {
        setSelectedDetail(null);
        setAiLoading(false);
      }
    } catch (requestError) {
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
    setSourceFilter('all');
    setSourceMenuOpen(null);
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
  const agentRelatedCards = mode === 'search'
    ? cards.filter((item) => item.id !== selectedCard?.id).slice(0, 8)
    : selectedDetail?.related_cards || [];
  const isBusy = status === 'loading' || status === 'refreshing';
  const currentScopeCards = useMemo(() => {
    if (mode === 'search') return cards;
    if (rankingScope === 'all') return home?.top_cards || cards;
    if (rankingScope === 'github') {
      const githubCards = allCards.filter((item) => item.source === 'github');
      return githubCards.length > 0 ? githubCards : (home?.top_cards || cards).filter((item) => item.source === 'github');
    }
    const categoryCards = allCards.filter((item) => item.category === rankingScope);
    if (categoryCards.length > 0) return categoryCards;
    return home?.category_rankings.find((item) => item.category === rankingScope)?.top_cards || [];
  }, [allCards, cards, home?.category_rankings, home?.top_cards, mode, rankingScope]);

  const sourceScopeCards = useMemo(() => {
    if (mode === 'search') return cards;
    if (rankingScope === 'all') return allCards.length > 0 ? allCards : home?.top_cards || cards;
    if (rankingScope === 'github') return allCards.filter((item) => item.source === 'github');
    return allCards.filter((item) => item.category === rankingScope);
  }, [allCards, cards, home?.top_cards, mode, rankingScope]);

  const sourceOptions = useMemo(() => buildSourceBuckets(sourceScopeCards), [sourceScopeCards]);
  const selectedSourceBucket = useMemo(() => {
    if (sourceFilter === 'all') return null;
    return sourceOptions.find((item) => item.source === sourceFilter) || null;
  }, [sourceFilter, sourceOptions]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: home?.top_cards?.length || cards.length || 0,
      github: allCards.filter((item) => item.source === 'github').length,
    };
    for (const item of home?.category_rankings || []) {
      counts[item.category] = item.count;
    }
    return counts;
  }, [allCards, cards.length, home?.category_rankings, home?.top_cards?.length]);

  const dashboardMetrics = useMemo(() => {
    const topCards = currentScopeCards;
    const activeCategory = rankingScope === 'all' || rankingScope === 'github'
      ? null
      : home?.category_rankings.find((item) => item.category === rankingScope) || null;
    const categoryRankings = home?.category_rankings || [];
    const sourceDistribution = home?.source_distribution || [];
    const categoryTotal = categoryRankings.reduce((sum, item) => sum + item.count, 0);
    const categoryHotScore = categoryRankings.reduce((sum, item) => sum + item.hot_score, 0);
    const topCardsHotScore = topCards.reduce((sum, item) => sum + item.hot_score, 0);
    const maxTopCardScore = topCards.reduce((max, item) => Math.max(max, item.hot_score), 0);
    const sourceBuckets = buildSourceBuckets(topCards);
    const isSearchMode = mode === 'search';
    const isScopedHome = !isSearchMode && rankingScope !== 'all';
    const totalCards = isScopedHome
      ? pickPositiveNumber(activeCategory?.count, topCards.length)
      : isSearchMode
        ? pickPositiveNumber(searchResult?.total, topCards.length)
      : pickPositiveNumber(metrics?.total_cards, categoryTotal, topCards.length, cards.length);
    const totalHotScore = isScopedHome
      ? pickPositiveNumber(activeCategory?.hot_score, topCardsHotScore)
      : isSearchMode
        ? topCardsHotScore
      : pickPositiveNumber(metrics?.total_hot_score, categoryHotScore, topCardsHotScore);

    return {
      total_cards: totalCards,
      total_hot_score: totalHotScore,
      average_hot_score: pickPositiveNumber(
        isSearchMode
          ? (totalCards > 0 ? topCardsHotScore / totalCards : 0)
          : isScopedHome
            ? activeCategory?.average_hot_score
            : metrics?.average_hot_score,
        totalCards > 0 && totalHotScore > 0 ? totalHotScore / totalCards : 0,
      ),
      max_hot_score: pickPositiveNumber(isScopedHome || isSearchMode ? maxTopCardScore : metrics?.max_hot_score, maxTopCardScore),
      categories: pickPositiveNumber(
        isSearchMode ? new Set(topCards.map((item) => item.category)).size : isScopedHome ? 1 : metrics?.categories,
        categoryRankings.length,
        new Set(topCards.map((item) => item.category)).size,
      ),
      sources: pickPositiveNumber(
        isScopedHome || isSearchMode ? sourceBuckets.length : metrics?.sources,
        sourceDistribution.length,
        new Set(topCards.map((item) => item.source)).size,
      ),
      top_source: selectedSourceBucket || (isScopedHome || isSearchMode ? sourceBuckets[0] : sourceDistribution[0]),
    };
  }, [cards, currentScopeCards, home?.category_rankings, home?.source_distribution, metrics, mode, rankingScope, searchResult?.total, selectedSourceBucket]);
  const rankingCards = useMemo(() => {
    if (sourceFilter === 'all') return currentScopeCards;
    return sortHotCards(sourceScopeCards.filter((item) => item.source === sourceFilter));
  }, [currentScopeCards, sourceFilter, sourceScopeCards]);
  const rankingTitleBase = mode === 'search'
    ? '搜索结果'
    : rankingScope === 'all'
      ? sourceFilter === 'all' ? '综合热点 TOP 10' : '综合热点来源排序'
      : rankingScope === 'github'
        ? 'GitHub 开源热点排序'
        : `${CATEGORY_LABELS[rankingScope]}热点全部排序`;
  const rankingTitle = sourceFilter === 'all'
    ? rankingTitleBase
    : `${rankingTitleBase} · ${getSourceLabel(sourceFilter)}`;
  const pageTitle = mode === 'search' && searchResult
    ? `搜索结果：${searchResult.query}`
    : rankingScope === 'all'
      ? '今日热点总览'
      : rankingScope === 'github'
        ? 'GitHub 开源热点总览'
        : `${CATEGORY_LABELS[rankingScope]}热点总览`;
  const pageSubtitle = mode === 'search'
    ? `返回 ${cards.length} 条相关热点，摘要仅基于当前搜索结果。`
    : rankingScope === 'all'
      ? '按后端统一 hot_score 排序，展示跨平台综合热点。'
      : rankingScope === 'github'
        ? '当前只看 GitHub 开源热点，按热度排序。'
        : `当前只看${CATEGORY_LABELS[rankingScope]}板块，排序、指标和补充信息都围绕该板块。`;

  const handleScopeChange = useCallback((scope: RankingScope) => {
    setMode('home');
    setSearchResult(null);
    setRankingScope(scope);
    setSourceFilter('all');
    setSourceMenuOpen(null);

    const nextCards = scope === 'all'
      ? home?.top_cards || cards
      : scope === 'github'
        ? allCards.filter((item) => item.source === 'github')
        : allCards.filter((item) => item.category === scope);

    if (nextCards[0]) {
      void loadDetail(nextCards[0]).then(() => setMode('home'));
    } else {
      setSelectedDetail(null);
      setAiLoading(false);
    }
  }, [allCards, cards, home?.top_cards, loadDetail]);

  const handleSourceFilterChange = useCallback((source: string) => {
    setSourceFilter(source);
    setSourceMenuOpen(null);

    const nextCards = source === 'all'
      ? currentScopeCards
      : sortHotCards(sourceScopeCards.filter((item) => item.source === source));

    if (nextCards[0]) {
      void loadDetail(nextCards[0]).then(() => setMode(mode === 'search' ? 'search' : 'home'));
    } else {
      setSelectedDetail(null);
      setAiLoading(false);
    }
  }, [currentScopeCards, loadDetail, mode, sourceScopeCards]);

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
      action: (
        <SourceFilterButton
          Icon={BarChart2}
          options={sourceOptions}
          selectedSource={sourceFilter}
          isOpen={sourceMenuOpen === 'metric'}
          align="right"
          ariaLabel="选择来源贡献"
          onToggle={() => setSourceMenuOpen((value) => value === 'metric' ? null : 'metric')}
          onSelect={handleSourceFilterChange}
        />
      ),
    },
  ], [dashboardMetrics, handleSourceFilterChange, selectedCard, sourceFilter, sourceMenuOpen, sourceOptions]);

  return (
    <div className="min-h-screen bg-background-main font-sans text-on-surface">
      <TopNavBar
        onSearch={handleSearch}
        onRefresh={handleRefresh}
        isRefreshing={isBusy}
        currentQuery={searchResult?.query}
      />
      <SideNavBar
        activeScope={rankingScope}
        categoryCounts={categoryCounts}
        onScopeChange={handleScopeChange}
      />
      <AgentPanel
        summary={aiSummary}
        selectedCard={selectedCard}
        relatedCards={agentRelatedCards}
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
            emptyLabel={isBusy ? '正在读取后端数据...' : sourceFilter === 'all' ? '暂无热点数据' : '暂无该来源热点数据'}
            sourceOptions={sourceOptions}
            selectedSource={sourceFilter}
            isSourceMenuOpen={sourceMenuOpen === 'ranking'}
            onToggleSourceMenu={() => setSourceMenuOpen((value) => value === 'ranking' ? null : 'ranking')}
            onSourceChange={handleSourceFilterChange}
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

function sortHotCards(cards: HotspotItem[]): HotspotItem[] {
  return [...cards].sort((a, b) => {
    const scoreDiff = b.hot_score - a.hot_score;
    if (scoreDiff !== 0) return scoreDiff;
    return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
  });
}

function buildSourceBuckets(cards: HotspotItem[]): SourceFilterOption[] {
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
