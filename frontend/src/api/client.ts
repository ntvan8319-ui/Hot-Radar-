import type {
  CardDetailResponse,
  CardsResponse,
  DigestResponse,
  HomeResponse,
  SearchResponse,
  SourcesResponse,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

async function requestJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(body || `请求失败：${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  baseUrl: API_BASE_URL,
  health: () => requestJson<{ ok: boolean; service: string; time: string }>('/health'),
  home: () => requestJson<HomeResponse>('/api/home'),
  todayCards: (params?: { category?: string; source?: string; type?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.source) query.set('source', params.source);
    if (params?.type) query.set('type', params.type);
    if (params?.limit) query.set('limit', String(params.limit));
    const suffix = query.toString() ? `?${query}` : '';
    return requestJson<CardsResponse>(`/api/cards/today${suffix}`);
  },
  cardDetail: (id: string, options?: { includeAi?: boolean }) => {
    const params = new URLSearchParams();
    if (options?.includeAi === false) params.set('ai', '0');
    const suffix = params.toString() ? `?${params}` : '';
    return requestJson<CardDetailResponse>(`/api/cards/${encodeURIComponent(id)}${suffix}`);
  },
  search: (query: string, limit = 20) => {
    const params = new URLSearchParams({ q: query, limit: String(limit) });
    return requestJson<SearchResponse>(`/api/search?${params}`);
  },
  digest: () => requestJson<DigestResponse>('/api/digest'),
  sources: () => requestJson<SourcesResponse>('/api/sources'),
};
