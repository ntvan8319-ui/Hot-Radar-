import {Bot, Maximize2, Sparkles} from 'lucide-react';
import {AiSummary, HotspotItem} from '../types';

interface AgentPanelProps {
  summary?: AiSummary;
  selectedCard?: HotspotItem;
  mode: 'home' | 'search' | 'detail';
  isLoading: boolean;
}

export default function AgentPanel({summary, selectedCard, mode, isLoading}: AgentPanelProps) {
  const detail = selectedCard?.detail || {};
  const points = summary?.main_points || detail.main_points || [];
  const title = mode === 'search' ? '搜索摘要' : mode === 'detail' ? '热点解释' : '今日概览';
  const description = isLoading ? '正在读取后端数据...' : '基于当前卡片与搜索结果生成';

  return (
    <aside className="fixed bottom-0 right-0 top-[var(--spacing-header-height)] z-40 flex w-[var(--spacing-agent-width)] flex-col overflow-hidden border-l border-border-subtle bg-surface-panel shadow-sm">
      <div className="flex items-center justify-between border-b border-border-subtle bg-surface-container-lowest p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-secondary">AI 摘要面板</h3>
            <p className="text-[11px] text-on-surface-variant">{description}</p>
          </div>
        </div>
        <button className="rounded p-1 transition-colors hover:bg-surface-container" aria-label="展开">
          <Maximize2 className="h-4 w-4 text-on-surface-variant" />
        </button>
      </div>

      <div className="border-b border-border-subtle bg-surface-container/30 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">调用链路</span>
          <span className="text-[11px] font-semibold text-secondary">{title}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-1.5 flex-1 rounded-full bg-secondary" />
          <div className="h-1.5 flex-1 rounded-full bg-secondary" />
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary/30">
            <div className={`h-full rounded-full bg-secondary ${isLoading ? 'w-1/2 animate-pulse' : 'w-full'}`} />
          </div>
          <div className={`h-1.5 flex-1 rounded-full ${mode === 'search' ? 'bg-secondary' : 'bg-surface-container-highest'}`} />
        </div>
        <div className="mt-2 flex justify-between px-1">
          <span className="text-[10px] font-bold text-secondary">读取</span>
          <span className="text-[10px] font-bold text-secondary">排序</span>
          <span className="text-[10px] font-bold text-secondary">总结</span>
          <span className="text-[10px] text-on-surface-variant">推荐</span>
        </div>
      </div>

      <div className="hide-scrollbar flex-1 overflow-y-auto bg-surface-bright p-4">
        <div className="mb-2 flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded bg-secondary">
            <Sparkles className="h-3 w-3 text-white" />
          </div>
          <span className="text-[11px] font-bold text-secondary">{title}</span>
        </div>

        {isLoading ? (
          <div className="rounded-lg border border-secondary/20 bg-white p-4 text-sm text-on-surface-variant shadow-sm">
            正在整理当前热点信息...
          </div>
        ) : (
          <div className="space-y-4 rounded-lg border border-secondary/20 bg-white p-4 shadow-sm">
            <p className="text-sm leading-relaxed text-on-surface">
              {summary?.what || detail.what || selectedCard?.summary || '选择一个热点或发起搜索后，这里会展示后端返回的摘要。'}
            </p>

            {(summary?.why_hot || detail.why_hot) && (
              <div className="rounded border-l-2 border-secondary bg-secondary/5 p-2">
                <p className="text-xs font-bold text-secondary">为什么值得关注</p>
                <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{summary?.why_hot || detail.why_hot}</p>
              </div>
            )}

            {points.length > 0 && (
              <div className="space-y-2">
                {points.slice(0, 4).map((point, index) => (
                  <div key={`${point}-${index}`} className="rounded border-l-2 border-secondary bg-secondary/5 p-2">
                    <p className="text-xs font-bold text-secondary">观察 {index + 1}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{point}</p>
                  </div>
                ))}
              </div>
            )}

            {(summary?.risk || detail.risk) && (
              <div className="rounded border-l-2 border-risk-high bg-risk-high/5 p-2">
                <p className="text-xs font-bold text-risk-high">风险</p>
                <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{summary?.risk || detail.risk}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
