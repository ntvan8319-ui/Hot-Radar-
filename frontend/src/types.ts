export type ContentCategory = 'finance' | 'tech' | 'society' | 'entertainment' | 'ai';
export type ContentType =
  | 'article'
  | 'brief'
  | 'topic'
  | 'qa'
  | 'media'
  | 'paper'
  | 'repo'
  | 'model'
  | 'discussion';

export interface HotspotMetrics {
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  shares?: number | null;
  hot?: number | null;
  stars?: number | null;
  forks?: number | null;
  stars_delta_24h?: number | null;
  [key: string]: number | null | undefined;
}

export interface HotspotDetail {
  what?: string;
  why_hot?: string;
  main_points?: string[];
  risk?: string;
  opportunity?: string;
  [key: string]: unknown;
}

export interface HotspotItem {
  id: string;
  type: ContentType;
  category: ContentCategory;
  source: string;
  title: string;
  summary: string;
  url: string;
  published_at: string;
  rank?: number | null;
  hot_score: number;
  metrics: HotspotMetrics;
  tags: string[];
  detail: HotspotDetail;
  raw?: Record<string, unknown>;
}

export interface HomeMetrics {
  total_cards: number;
  total_hot_score: number;
  average_hot_score: number;
  max_hot_score: number;
  categories: number;
  sources: number;
  updated_at: string;
}

export interface CategoryRanking {
  category: ContentCategory;
  label?: string;
  count: number;
  hot_score: number;
  average_hot_score: number;
  top_card_ids: string[];
  top_cards: HotspotItem[];
  rank: number;
}

export interface SourceDistribution {
  source: string;
  count: number;
  hot_score: number;
  percentage: number;
}

export interface SourceFilterOption extends SourceDistribution {
  label?: string;
}

export interface TrendPoint {
  time: string;
  count: number;
  hot_score: number;
}

export interface HomeResponse {
  generated_at: string;
  metrics: HomeMetrics;
  top_cards: HotspotItem[];
  category_rankings: CategoryRanking[];
  source_distribution: SourceDistribution[];
  trend: TrendPoint[];
  data_file?: string;
  validation_errors?: unknown[];
}

export interface CardsResponse {
  count: number;
  cards: HotspotItem[];
  data_file?: string;
  validation_errors?: unknown[];
}

export interface AiSummary {
  tldr?: string;
  sentiment_focus?: {
    primary_emotion?: string;
    focus?: string;
    opposing_views?: Array<{
      side?: string;
      view?: string;
      evidence?: string;
      estimated_share?: string;
    }>;
    data_note?: string;
    confidence?: string;
  };
  impact_prediction?: {
    summary?: string;
    affected_areas?: string[];
    secondary_risks?: string[];
    uncertainty?: string;
  };
  action_advice?: {
    summary?: string;
    items?: string[];
    urgency?: string;
  };
  what?: string;
  why_hot?: string;
  sentiment?: string;
  main_points?: string[];
  risk?: string;
  opportunity?: string;
  recommended_card_ids?: string[];
  confidence?: string;
}

export interface CardDetailResponse {
  card: HotspotItem;
  related_cards: HotspotItem[];
  ai_summary?: AiSummary;
  ai_meta?: unknown;
  ai_prompt?: unknown;
}

export interface SearchResponse {
  query: string;
  total: number;
  cards: HotspotItem[];
  top_cards?: HotspotItem[];
  source_coverage?: SourceDistribution[];
  category_coverage?: Array<{
    category: ContentCategory;
    label?: string;
    count: number;
    hot_score: number;
    percentage: number;
  }>;
  type_coverage?: Array<{
    type: ContentType;
    label?: string;
    count: number;
    hot_score: number;
    percentage: number;
  }>;
  related_queries?: string[];
  ranking?: {
    scope: 'collected_cards';
    strategy: string;
    signals: string[];
  };
  ai_summary: AiSummary;
  ai_prompt?: unknown;
}

export interface DigestResponse {
  scope: string;
  cards: HotspotItem[];
  ai_summary?: AiSummary;
  ai_meta?: unknown;
  category_digests?: Array<{
    category: ContentCategory;
    label: string;
    cards: HotspotItem[];
    ai_prompt?: unknown;
  }>;
  ai_prompt?: unknown;
}

export interface SourceAdapter {
  id: string;
  name: string;
  category: ContentCategory;
  source: string;
  defaultEnabled: boolean;
}

export interface SourcesResponse {
  sources: SourceAdapter[];
}

export const CATEGORY_LABELS: Record<ContentCategory, string> = {
  finance: '财经',
  tech: '科技',
  society: '社会',
  entertainment: '娱乐',
  ai: 'AI',
};

export const TYPE_LABELS: Record<ContentType, string> = {
  article: '文章',
  brief: '快讯',
  topic: '主题',
  qa: '问答',
  media: '媒体',
  paper: '论文',
  repo: '项目',
  model: '模型',
  discussion: '讨论',
};

export const SOURCE_LABELS: Record<string, string> = {
  weibo: '微博',
  zhihu: '知乎',
  baidu: '百度热搜',
  toutiao: '今日头条',
  thepaper: '澎湃新闻',
  ifeng: '凤凰网',
  tieba: '贴吧',
  douyin: '抖音',
  bilibili: 'B站',
  'bilibili-popular': 'B站热门',
  'bilibili-hot-search': 'B站热搜',
  'cls-hot': '财联社',
  wallstreetcn: '华尔街见闻',
  'wallstreetcn-hot': '华尔街见闻',
  github: 'GitHub',
  'openai-blog': 'OpenAI',
  'anthropic-blog': 'Anthropic',
  'google-ai-blog': 'Google AI',
  huggingface: 'Hugging Face',
  'hacker-news': 'Hacker News',
  'semantic-scholar': 'Semantic Scholar',
  openalex: 'OpenAlex',
  arxiv: 'arXiv',
  eastmoney: '东方财富',
  'sina-finance': '新浪财经',
  '36kr': '36氪',
  huxiu: '虎嗅',
  sspai: '少数派',
  douban: '豆瓣',
  '36kr-quick': '36氪快讯',
  ithome: 'IT之家',
  juejin: '掘金',
  v2ex: 'V2EX',
  cls: '财联社电报',
  xueqiu: '雪球',
  gelonghui: '格隆汇',
  producthunt: 'Product Hunt',
};

const EXTERNAL_ONLY_SOURCES = new Set([
  'arxiv',
  'github',
  'huggingface',
  'hacker-news',
  'producthunt',
  'reddit',
  'x',
  'twitter',
  'openai-blog',
  'anthropic-blog',
  'google-ai-blog',
  'openalex',
  'semantic-scholar',
]);

export function getSourceLabel(source: string | null | undefined): string {
  const key = String(source || '').trim();
  if (!key) return '未知来源';
  return SOURCE_LABELS[key] || key;
}

export function shouldShowOriginalLink(card: HotspotItem | null | undefined): boolean {
  if (!card?.url) return false;

  const raw = card.raw || {};
  const detail = card.detail || {};
  const source = String(card.source || '').trim().toLowerCase();
  const originRegion = String(raw.origin_region || detail.origin_region || '').trim().toLowerCase();
  const language = String(raw.language || detail.language || '').trim().toLowerCase();

  if (raw.hide_original_url === true || detail.hide_original_url === true) return false;
  if (originRegion === 'global' || originRegion === 'foreign' || originRegion === 'overseas') return false;
  if (language && language !== 'zh' && language !== 'zh-cn') return false;
  if (EXTERNAL_ONLY_SOURCES.has(source)) return false;

  return true;
}

export function formatNumber(value: number | null | undefined): string {
  const number = Number(value || 0);
  if (number >= 100000000) return `${(number / 100000000).toFixed(1)}亿`;
  if (number >= 10000) return `${(number / 10000).toFixed(1)}万`;
  if (number >= 1000) return `${(number / 1000).toFixed(1)}k`;
  return number.toLocaleString('zh-CN');
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '未知时间';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '未知时间';
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getPrimaryMetric(metrics: HotspotMetrics): string {
  const candidates = [
    ['热度', metrics.hot],
    ['浏览', metrics.views],
    ['点赞', metrics.likes],
    ['评论', metrics.comments],
    ['分享', metrics.shares],
    ['Star', metrics.stars],
  ] as const;

  const match = candidates.find(([, value]) => typeof value === 'number' && value > 0);
  return match ? `${match[0]} ${formatNumber(match[1])}` : '暂无平台指标';
}
