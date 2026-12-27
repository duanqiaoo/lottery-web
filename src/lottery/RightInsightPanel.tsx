import { useMemo } from 'react';
import {
  LuBadgeCheck,
  LuChartSpline,
  LuFileText,
  LuMapPin,
  LuRoute,
  LuStore,
  LuUsersRound,
  LuWallet,
} from 'react-icons/lu';
import type { LotteryOutlet } from './lotteryOutlets';
import { getOutletInsightMock } from './outletInsightMock';
import { getAudienceProfile } from './audienceProfiles';
import { OutletAudience } from './OutletAudience';
import { regionalAnalysisMock } from './regionalAnalysisMock';

type RightInsightPanelProps = {
  outlets: LotteryOutlet[];
  selectedOutlet?: LotteryOutlet;
  onClearSelected: () => void;
};

type DistributionItem = {
  color: string;
  label: string;
  value: number;
};

const numberFormatter = new Intl.NumberFormat('zh-CN');
const welfareTypeOrder = ['双彩专营', '福彩专营', '福彩兼营', '双彩兼营'] as const;
const welfareTypeColors = ['#4f7df3', '#35b7ad', '#fb5b86', '#f59e0b'];

function formatSales(value: number) {
  return value >= 10_000 ? `${(value / 10_000).toFixed(1)}万` : numberFormatter.format(value);
}

function PopulationDensityValue({ value }: { value: string }) {
  const [amount, unit] = value.split('/');

  return (
    <>
      {amount}
      {unit && (
        <span className="ml-1.5 whitespace-nowrap text-[11px] font-medium tracking-tight text-slate-500">
          /<span className="ml-0.5">{unit}</span>
        </span>
      )}
    </>
  );
}

function AnalysisSection({
  title,
  children,
  description,
}: {
  title: string;
  children: React.ReactNode;
  description?: string;
}) {
  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
        {description && <span className="text-[10px] text-slate-400">{description}</span>}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function DistributionDonut({
  items,
  total,
  centerLabel,
}: {
  items: DistributionItem[];
  total: number;
  centerLabel: string;
}) {
  let currentPercent = 0;
  const gradient = items
    .map((item) => {
      const start = currentPercent;
      currentPercent += total ? (item.value / total) * 100 : 0;
      return `${item.color} ${start}% ${currentPercent}%`;
    })
    .join(', ');

  return (
    <div
      className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
      style={{ background: `conic-gradient(${gradient || '#e2e8f0 0 100%'})` }}
    >
      <div className="flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full bg-white/95 text-center shadow-inner">
        <strong className="text-lg tracking-tight text-slate-800">{numberFormatter.format(total)}</strong>
        <span className="mt-0.5 text-[10px] text-slate-400">{centerLabel}</span>
      </div>
    </div>
  );
}

function DistributionRows({ items, total }: { items: DistributionItem[]; total: number }) {
  return (
    <div className="min-w-0 flex-1 space-y-2.5">
      {items.map((item) => {
        const ratio = total ? Math.round((item.value / total) * 1000) / 10 : 0;
        return (
          <div key={item.label}>
            <div className="flex items-baseline justify-between gap-2 text-xs text-slate-600">
              <span className="flex min-w-0 items-center gap-1.5">
                <i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: item.color }} />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 font-semibold text-slate-700">
                {numberFormatter.format(item.value)}{' '}
                <em className="ml-0.5 not-italic font-normal text-slate-400">{ratio}%</em>
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full" style={{ width: `${ratio}%`, background: item.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SalesTrendChart() {
  const { salesTrend } = regionalAnalysisMock;
  const maxSales = Math.max(...salesTrend.map((item) => item.sales));
  const maxGrowth = Math.max(...salesTrend.map((item) => item.growth));
  const minGrowth = Math.min(...salesTrend.map((item) => item.growth));
  const chartWidth = 270;
  const chartHeight = 118;
  const left = 8;
  const top = 12;
  const baseline = 93;
  const step = (chartWidth - left * 2) / salesTrend.length;
  const barWidth = 20;
  const growthRange = Math.max(maxGrowth - minGrowth, 1);
  const points = salesTrend
    .map((item, index) => {
      const x = left + step * index + step / 2;
      const y = top + ((maxGrowth - item.growth) / growthRange) * 58;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
      className="h-36 w-full overflow-visible"
      aria-label="2026年1月至6月销售额与环比趋势"
    >
      {[0, 1, 2].map((index) => {
        const y = top + index * 29;
        return <line key={y} x1={left} x2={chartWidth - left} y1={y} y2={y} stroke="#e7edf5" strokeWidth="1" />;
      })}
      {salesTrend.map((item, index) => {
        const x = left + step * index + step / 2;
        const height = (item.sales / maxSales) * 66;
        const y = baseline - height;
        return (
          <g key={item.month}>
            <rect x={x - barWidth / 2} y={y} width={barWidth} height={height} rx="4" fill="#4f7df3" opacity="0.86" />
            <text x={x} y={baseline + 16} textAnchor="middle" fill="#94a3b8" fontSize="10">
              {item.month}
            </text>
            <text x={x} y={y - 5} textAnchor="middle" fill="#4f7df3" fontSize="9" fontWeight="600">
              {item.sales.toFixed(1)}
            </text>
          </g>
        );
      })}
      <polyline
        points={points}
        fill="none"
        stroke="#ef476f"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {salesTrend.map((item, index) => {
        const x = left + step * index + step / 2;
        const y = top + ((maxGrowth - item.growth) / growthRange) * 58;
        return <circle key={`${item.month}-growth`} cx={x} cy={y} r="3" fill="#fff" stroke="#ef476f" strokeWidth="2" />;
      })}
    </svg>
  );
}

function ProfileRows({
  items,
  total,
}: {
  items: readonly { label: string; value: number; color: string }[];
  total: number;
}) {
  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const ratio = Math.round((item.value / total) * 1000) / 10;
        return (
          <div key={item.label}>
            <div className="flex items-baseline justify-between gap-2 text-xs text-slate-600">
              <span>{item.label}</span>
              <span className="font-semibold text-slate-700">
                {item.value} <em className="ml-0.5 not-italic font-normal text-slate-400">{ratio}%</em>
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full" style={{ width: `${ratio}%`, background: item.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AreaInsight({ outlets }: Pick<RightInsightPanelProps, 'outlets'>) {
  const welfareTypeItems = useMemo(() => {
    const welfareOutlets = outlets.filter((outlet) => outlet.type === 'welfare' && outlet.status === 'operating');
    return welfareTypeOrder.map((label, index) => ({
      label,
      value: welfareOutlets.filter((outlet) => outlet.outletType === label).length,
      color: welfareTypeColors[index],
    }));
  }, [outlets]);
  const welfareTypeTotal = welfareTypeItems.reduce((total, item) => total + item.value, 0);
  const { traditional, salesCounter } = regionalAnalysisMock.channelStructure;
  const channelItems: DistributionItem[] = [
    { label: '传统网点', value: traditional, color: '#4f7df3' },
    { label: '销售专柜', value: salesCounter, color: '#35b7ad' },
  ];
  const channelTotal = traditional + salesCounter;
  const { audienceProfile } = regionalAnalysisMock;

  return (
    <>
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-slate-800">
          <LuChartSpline className="text-lg text-blue-600" />
          <span className="font-semibold">区域分析</span>
        </div>
      </div>

      <AnalysisSection title="半年销售走势" description="2026年1–6月 · 亿元 / 环比">
        <div className="mb-1 flex items-center gap-3 text-[10px] text-slate-500">
          <span className="flex items-center gap-1">
            <i className="h-2 w-2 rounded-sm bg-[#4f7df3]" />
            销售额（亿元）
          </span>
          <span className="flex items-center gap-1">
            <i className="h-2 w-2 rounded-full bg-[#ef476f]" />
            环比（%）
          </span>
        </div>
        <SalesTrendChart />
      </AnalysisSection>

      <AnalysisSection title="网点类型结构">
        <div className="flex items-center gap-4">
          <DistributionDonut items={welfareTypeItems} total={welfareTypeTotal} centerLabel="四类网点" />
          <DistributionRows items={welfareTypeItems} total={welfareTypeTotal} />
        </div>
      </AnalysisSection>

      <AnalysisSection title="渠道结构">
        <div className="flex items-center gap-4">
          <DistributionDonut items={channelItems} total={channelTotal} centerLabel="样本网点" />
          <DistributionRows items={channelItems} total={channelTotal} />
        </div>
      </AnalysisSection>

      <AnalysisSection title="彩民画像" description="模拟数据">
        <div className="grid grid-cols-1 gap-5">
          <div>
            <div className="mb-3 text-xs font-semibold text-slate-600">年龄分布</div>
            <ProfileRows items={audienceProfile.ageGroups} total={audienceProfile.sampleSize} />
          </div>
          <div>
            <div className="mb-3 text-xs font-semibold text-slate-600">职业分布</div>
            <ProfileRows items={audienceProfile.occupations} total={audienceProfile.sampleSize} />
          </div>
        </div>
      </AnalysisSection>
      <div className="h-5 shrink-0" aria-hidden="true" />
    </>
  );
}

function OutletDetail({ outlet, outlets, onClearSelected }: { outlet: LotteryOutlet; outlets: LotteryOutlet[]; onClearSelected: () => void }) {
  const typeLabel = outlet.type === 'welfare' ? '福彩网点' : '体彩网点';
  const typeClassName =
    outlet.type === 'welfare' ? 'border-rose-100 bg-rose-50 text-rose-600' : 'border-sky-100 bg-sky-50 text-sky-600';
  const sameTypeOutlets = outlets.filter((item) => item.type === outlet.type && item.status === 'operating');
  const insight = getOutletInsightMock(outlet, sameTypeOutlets.length);
  const scoreClassName =
    insight.potentialScore >= 90
      ? 'border-emerald-100 bg-emerald-50 text-emerald-600'
      : 'border-blue-100 bg-blue-50 text-blue-600';
  const competitionLabel =
    insight.competitionCount <= 2 ? '竞争较低' : insight.competitionCount <= 4 ? '竞争适中' : '竞争偏高';
  const sameTypeTotal = Math.max(sameTypeOutlets.length, 1);
  const topPercent = Math.max(1, Math.ceil((insight.sameTypeRank / sameTypeTotal) * 100));
  const operatingSummary = `该网点位于${insight.businessDistrict}，周边人口密度${insight.populationDensity}、消费水平${insight.spendingLevel}。500m 内有 ${insight.competitionCount} 家同类竞品，公共交通约 ${insight.transitDistance}m 可达，具备${insight.targetProgress >= 92 ? '较强' : '稳定'}经营潜力。`;
  const environmentItems = [
    {
      icon: LuStore,
      label: '500m 同类竞品',
      meta: '市场竞争强度',
      value: `${insight.competitionCount} 家`,
      detail: competitionLabel,
      iconClassName: 'bg-rose-50 text-rose-500',
      detailClassName: 'text-amber-600',
    },
    {
      icon: LuMapPin,
      label: '商圈类型',
      meta: '周边商业氛围',
      value: insight.businessDistrict,
      iconClassName: 'bg-violet-50 text-violet-500',
    },
    {
      icon: LuUsersRound,
      label: '人口密度',
      meta: '常住人口密集度',
      value: <PopulationDensityValue value={insight.populationDensity} />,
      iconClassName: 'bg-sky-50 text-sky-500',
    },
    {
      icon: LuWallet,
      label: '消费水平',
      meta: '区域消费能力',
      value: insight.spendingLevel,
      iconClassName: 'bg-amber-50 text-amber-600',
    },
    {
      icon: LuUsersRound,
      label: '潜在社区客群',
      meta: '步行可达范围',
      value: `${numberFormatter.format(insight.nearbyHouseholds)} 户`,
      iconClassName: 'bg-blue-50 text-blue-500',
    },
    {
      icon: LuRoute,
      label: '公共交通触达',
      meta: '最近公交或轨道站点',
      value: `${insight.transitDistance}m`,
      iconClassName: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto pb-5 pr-1">
        <section className="pb-5">
          <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-start gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-slate-800">
                <LuMapPin className="text-base text-blue-600" />
                <button type="button" className="cursor-pointer text-xs text-blue-700 hover:underline" onClick={onClearSelected}>区域分析</button>
                <span className="text-slate-400">/</span>
                <span className="text-sm font-semibold">网点详情</span>
              </div>
              <h2 className="mt-2 truncate text-lg font-semibold text-slate-800">{outlet.name}</h2>
              <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-slate-500">
                <LuMapPin className="mt-0.5 shrink-0 text-sm" />
                {outlet.address || '地址信息待补充'}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-600">
                  <LuBadgeCheck className="text-sm" />
                  在营
                </span>
                <span className={`rounded-full border px-2 py-1 text-xs font-medium ${typeClassName}`}>
                  {typeLabel}
                </span>
              </div>
            </div>
            <div
              className={`flex h-[5.5rem] w-[5.5rem] flex-col items-center justify-center rounded-2xl border ${scoreClassName}`}
            >
              <strong className="text-3xl leading-7">{insight.potentialScore}</strong>
              <span className="mt-1 text-xs font-medium">潜力分 · 模拟</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm font-semibold text-slate-700">
            经营表现<span className="text-[11px] font-normal text-slate-500">模拟数据</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            <div>
              <div className="text-[11px] text-slate-400">近 30 日销量</div>
              <div className="mt-1 text-lg font-semibold text-emerald-600">{formatSales(insight.monthlySales)}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">环比增长</div>
              <div className="mt-1 text-lg font-semibold text-emerald-600">+{insight.monthlyGrowth}%</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">同类表现</div>
              <div className="mt-1 text-lg font-semibold text-blue-600">TOP {topPercent}%</div>
            </div>
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>月度目标达成</span>
              <strong className="text-blue-600">{insight.targetProgress}%</strong>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                style={{ width: `${insight.targetProgress}%` }}
              />
            </div>
          </div>
        </section>
        <OutletAudience profile={getAudienceProfile(outlet)} />
        <section className="border-t border-slate-200/60 pt-5">
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-slate-800">选址环境</div>
            <span className="text-xs text-slate-400">{outlet.district} · 模拟数据</span>
          </div>
          <div className="mt-3 space-y-2">
            {environmentItems.map(({ icon: Icon, label, meta, value, detail, iconClassName, detailClassName }) => (
              <div key={label} className="flex items-center gap-3 rounded-lg bg-slate-50/75 px-3 py-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconClassName}`}>
                  <Icon className="text-base" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-slate-700">{label}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{meta}</div>
                </div>
                <div className="text-right">
                  <strong className="text-sm text-slate-800">{value}</strong>
                  {detail && <div className={`mt-0.5 text-[11px] ${detailClassName}`}>{detail}</div>}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-slate-200/60 pt-3">
            <div className="relative overflow-hidden rounded-xl p-px shadow-[0_12px_30px_rgba(37,99,235,0.08)]">
              <div className="pointer-events-none absolute -inset-[110%] animate-[spin_8s_linear_infinite] bg-[conic-gradient(from_30deg,transparent_0deg,transparent_52deg,#60a5fa_78deg,#c4b5fd_106deg,transparent_142deg,transparent_360deg)]" />
              <div className="relative overflow-hidden rounded-[11px] border border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white/90 to-indigo-50/90 p-4">
                <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full border border-sky-300/30" />
                <div className="absolute -right-2 -top-3 h-16 w-16 rounded-full border border-indigo-300/35" />
                <div className="relative">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <LuChartSpline className="text-base text-blue-600" />
                    经营网点总结
                  </div>
                  <p className="mt-3 text-xs leading-5 text-slate-600">{operatingSummary}</p>
                  <div className="mt-3 flex items-center gap-2 text-[11px] text-blue-600">
                    <i className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.65)]" />
                    综合潜力 {insight.potentialScore} 分 · 建议持续关注
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <div className="shrink-0 border-slate-200/70 backdrop-blur-md">
        <button
          type="button"
          disabled
          title="报告导出功能待接入"
          className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-500 px-4 py-3 text-sm font-semibold text-white opacity-75 shadow-lg shadow-rose-500/20"
        >
          <LuFileText className="text-base" />
          生成网点报告
        </button>
      </div>
    </div>
  );
}

export function RightInsightPanel({ outlets, selectedOutlet, onClearSelected }: RightInsightPanelProps) {
  return (
    <aside className="pointer-events-auto hidden h-full min-h-0 w-[min(21rem,32vw)] min-w-64 flex-col overflow-hidden rounded-2xl border border-white/45 bg-white/45 p-4 shadow-[0_18px_50px_rgba(15,23,42,0.1)] backdrop-blur-2xl sm:flex sm:p-5">
      <div className="flex min-h-0 flex-1 flex-col">
        {selectedOutlet ? (
          <OutletDetail key={selectedOutlet.id} outlet={selectedOutlet} outlets={outlets} onClearSelected={onClearSelected} />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <AreaInsight outlets={outlets} />
          </div>
        )}
      </div>
    </aside>
  );
}
