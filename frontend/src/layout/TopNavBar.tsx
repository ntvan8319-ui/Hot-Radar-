import {Bell, RefreshCw, Search, Settings} from 'lucide-react';
import {FormEvent, useState} from 'react';

interface TopNavBarProps {
  onSearch: (query: string) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  currentQuery?: string;
}

export default function TopNavBar({onSearch, onRefresh, isRefreshing, currentQuery = ''}: TopNavBarProps) {
  const [query, setQuery] = useState(currentQuery);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(query.trim());
  }

  return (
    <header className="fixed top-0 z-50 flex h-[var(--spacing-header-height)] w-full items-center justify-between border-b border-border-subtle bg-surface-panel px-6">
      <div className="flex min-w-0 items-center gap-6">
        <span className="whitespace-nowrap text-xl font-bold tracking-tight text-primary">热点雷达</span>
        <form className="relative w-[min(420px,34vw)]" onSubmit={handleSubmit}>
          <div className="flex h-10 items-center rounded-full border border-outline-variant/80 bg-white px-3 shadow-sm transition-all focus-within:border-primary focus-within:bg-surface-container-lowest focus-within:shadow-md focus-within:ring-2 focus-within:ring-primary/10">
            <Search className="mr-2 h-4 w-4 flex-shrink-0 text-outline" />
            <input
              className="min-w-0 flex-1 border-none bg-transparent text-sm placeholder-on-surface-variant focus:outline-none"
              placeholder="搜索热点、平台、标签或关键词"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button className="ml-2 h-7 rounded-full bg-primary px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-container" type="submit">
              搜索
            </button>
          </div>
        </form>
      </div>

      <div className="flex items-center gap-3">
        <button
          className="rounded-full p-2 transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="刷新数据"
          onClick={onRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw className={`h-5 w-5 text-on-surface-variant ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
        <button className="relative rounded-full p-2 transition-colors hover:bg-surface-container" aria-label="通知">
          <Bell className="h-5 w-5 text-on-surface-variant" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-error" />
        </button>
        <button className="rounded-full p-2 transition-colors hover:bg-surface-container" aria-label="设置">
          <Settings className="h-5 w-5 text-on-surface-variant" />
        </button>
        <div className="ml-2 flex items-center gap-2 border-l border-border-subtle pl-4">
          <img
            alt="分析员头像"
            className="h-8 w-8 rounded-full object-cover"
            src="https://ui-avatars.com/api/?name=Radar&background=005c55&color=fff"
          />
          <span className="text-sm font-semibold">分析员</span>
        </div>
      </div>
    </header>
  );
}
