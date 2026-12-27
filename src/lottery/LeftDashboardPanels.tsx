import { useMemo, useState } from 'react';
import { LuMedal, LuTrendingUp } from 'react-icons/lu';
import { getOutletCountRanking, type RankingScope } from './regionalRanking';
import type { LotteryOutlet } from './lotteryOutlets';

type LeftDashboardPanelsProps = {
  outlets: LotteryOutlet[];
  scope: RankingScope;
};

type LotteryCategory = 'sports' | 'welfare';

const numberFormatter = new Intl.NumberFormat('zh-CN');

const overviewMockData: Record<LotteryCategory, {
  averageSales: number;
  averageSalesGrowth: string;
  monthlySales: number;
  monthlySalesGrowth: string;
  targetOutletCount: number;
  targetRate: number;
}> = {
  welfare: {
    monthlySales: 72_600_000,
    monthlySalesGrowth: '较上月 +7.8%',
    averageSales: 5_240,
    averageSalesGrowth: '较上月 +2.9%',
    targetRate: 81.6,
    targetOutletCount: 11_312,
  },
  sports: {
    monthlySales: 53_400_000,
    monthlySalesGrowth: '较上月 +9.6%',
    averageSales: 5_660,
    averageSalesGrowth: '较上月 +4.1%',
    targetRate: 84.2,
    targetOutletCount: 7_940,
  },
};

function formatSales(value: number) {
  return value >= 10_000 ? `${(value / 10_000).toFixed(1)}万` : numberFormatter.format(value);
}

function MetricCard({
  label,
  value,
  meta,
  tone = 'slate',
}: {
  label: string;
  value: string;
  meta: string;
  tone?: 'blue' | 'emerald' | 'rose' | 'slate';
}) {
  const toneClassName = {
    blue: 'text-blue-600',
    emerald: 'text-emerald-600',
    rose: 'text-rose-500',
    slate: 'text-slate-800',
  }[tone];

  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/55 px-3 py-2.5">
      <div className="text-[11px] font-medium tracking-[0.08em] text-slate-400">{label}</div>
      <div className={`mt-1 text-xl font-semibold tracking-tight ${toneClassName}`}>{value}</div>
      <div className="mt-1 truncate text-[11px] text-slate-500">{meta}</div>
    </div>
  );
}

function LotteryCategoryTab({
  active,
  children,
  onClick,
  category,
}: {
  active: boolean;
  children: string;
  onClick: () => void;
  category: LotteryCategory;
}) {
  const activeClassName = category === 'welfare'
    ? 'bg-rose-500 text-white shadow-sm'
    : 'bg-sky-500 text-white shadow-sm';

  return (
    <button
      type="button"
      aria-pressed={active}
      className={`rounded-md px-2 py-1 text-xs transition-colors ${active ? activeClassName : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function LeftDashboardPanels({ outlets, scope }: LeftDashboardPanelsProps) {
  const [overviewCategory, setOverviewCategory] = useState<LotteryCategory>('welfare');
  const [rankingCategory, setRankingCategory] = useState<LotteryCategory>('welfare');

  const operatingOutlets = outlets.filter((outlet) => outlet.status === 'operating' && outlet.type === overviewCategory);
  const overview = overviewMockData[overviewCategory];
  const categoryTone = overviewCategory === 'welfare' ? 'rose' : 'blue';
  const categoryIconTone = overviewCategory === 'welfare' ? 'text-rose-500' : 'text-sky-500';
  const rankingItems = useMemo(
    () => getOutletCountRanking(outlets, scope, rankingCategory),
    [outlets, rankingCategory, scope],
  );
  const maxRankingValue = rankingItems[0]?.value ?? 1;

  return (
    <div className="pointer-events-auto flex h-full min-h-0 w-full max-w-sm flex-col gap-4 sm:w-[min(21rem,32vw)] sm:min-w-64">
      <section className="rounded-2xl border border-white/45 bg-white/45 p-4 shadow-[0_18px_50px_rgba(15,23,42,0.1)] backdrop-blur-2xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-800">
            <LuTrendingUp className={`text-lg ${categoryIconTone}`} />
            <span className="font-semibold">经营概览</span>
          </div>
          <div className="flex rounded-lg bg-slate-100/80 p-0.5" aria-label="彩票类型">
            <LotteryCategoryTab active={overviewCategory === 'welfare'} category="welfare" onClick={() => setOverviewCategory('welfare')}>福彩</LotteryCategoryTab>
            <LotteryCategoryTab active={overviewCategory === 'sports'} category="sports" onClick={() => setOverviewCategory('sports')}>体彩</LotteryCategoryTab>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <MetricCard
            label="在营网点"
            value={`${numberFormatter.format(operatingOutlets.length)} 家`}
            meta={overviewCategory === 'welfare' ? '江苏福彩在营网点' : '江苏体彩在营网点'}
            tone={categoryTone}
          />
          <MetricCard
            label="本月销量"
            value={formatSales(overview.monthlySales)}
            meta={overview.monthlySalesGrowth}
            tone="emerald"
          />
          <MetricCard
            label="单店月均"
            value={formatSales(overview.averageSales)}
            meta={overview.averageSalesGrowth}
            tone="slate"
          />
          <MetricCard
            label="达标网点率"
            value={`${overview.targetRate}%`}
            meta={`${numberFormatter.format(overview.targetOutletCount)} 家网点达标`}
            tone={categoryTone}
          />
        </div>
      </section>

      <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/45 bg-white/45 p-4 shadow-[0_18px_50px_rgba(15,23,42,0.1)] backdrop-blur-2xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-800">
            <LuMedal className="text-lg text-blue-600" />
            <div className="font-semibold">区域排行</div>
          </div>
          <div className="flex rounded-lg bg-slate-100/80 p-0.5" aria-label="区域排行彩票类型">
            <LotteryCategoryTab active={rankingCategory === 'welfare'} category="welfare" onClick={() => setRankingCategory('welfare')}>福彩</LotteryCategoryTab>
            <LotteryCategoryTab active={rankingCategory === 'sports'} category="sports" onClick={() => setRankingCategory('sports')}>体彩</LotteryCategoryTab>
          </div>
        </div>

        <div className="mt-4 min-h-0 space-y-3 overflow-y-auto pr-1">
          {rankingItems.map((item, index) => {
            const ratio = Math.max((item.value / maxRankingValue) * 100, 8);
            const rankTone = index === 0 ? 'bg-amber-400 text-amber-950' : index === 1 ? 'bg-slate-300 text-slate-700' : index === 2 ? 'bg-orange-200 text-orange-800' : 'bg-slate-100 text-slate-500';

            return (
              <div key={item.name} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold ${rankTone}`}>{index + 1}</span>
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2 text-sm text-slate-700">
                    <span className="truncate">{item.name}</span>
                    <span className="shrink-0 text-xs font-medium text-slate-500">
                      {`${numberFormatter.format(item.value)} 家`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200/70">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400" style={{ width: `${ratio}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
