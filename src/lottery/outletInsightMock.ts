import type { LotteryOutlet } from './lotteryOutlets';

export type OutletInsightMock = {
  businessDistrict: string;
  competitionCount: number;
  monthlyGrowth: number;
  monthlySales: number;
  nearbyHouseholds: number;
  populationDensity: string;
  potentialScore: number;
  sameTypeRank: number;
  spendingLevel: string;
  targetProgress: number;
  transitDistance: number;
};

function createSeed(value: string) {
  return [...value].reduce((seed, character) => ((seed * 31) + character.charCodeAt(0)) >>> 0, 7);
}

export function getOutletInsightMock(outlet: LotteryOutlet, sameTypeOutletCount: number): OutletInsightMock {
  const seed = createSeed(outlet.id);
  const competitionCount = 1 + (seed % 6);
  const businessDistricts = ['社区型商圈', '交通型商圈', '区域商业中心', '生活配套商圈'];
  const populationDensities = ['0.8 万人/km²', '1.1 万人/km²', '1.4 万人/km²', '1.7 万人/km²'];
  const spendingLevels = ['中等', '中高', '较高'];

  return {
    monthlySales: 42_000 + (seed % 62_000),
    monthlyGrowth: Number((2.8 + ((seed >>> 4) % 91) / 10).toFixed(1)),
    targetProgress: 86 + ((seed >>> 9) % 12),
    potentialScore: 78 + ((seed >>> 14) % 18),
    sameTypeRank: 1 + ((seed >>> 18) % Math.max(1, Math.ceil(sameTypeOutletCount * 0.18))),
    competitionCount,
    nearbyHouseholds: 2_400 + ((seed >>> 6) % 4_200),
    transitDistance: 120 + ((seed >>> 11) % 420),
    businessDistrict: businessDistricts[seed % businessDistricts.length],
    populationDensity: populationDensities[(seed >>> 2) % populationDensities.length],
    spendingLevel: spendingLevels[(seed >>> 5) % spendingLevels.length],
  };
}
