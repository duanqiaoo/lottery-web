import welfareDataset from './data/jiangsu_fucai_outlets.json';
import sportsDataset from './data/jiangsu_ticai_outlets.json';

export type OutletStatus = 'operating' | 'candidate' | 'suspended';

export type OutletType = 'welfare' | 'sports';

export type LotteryOutlet = {
  id: string;
  name: string;
  location: [number, number];
  address: string;
  district: string;
  type: OutletType;
  status: OutletStatus;
  outletType?: string;
  /** 当前官方网点数据未提供销量；后续经营数据接入后可补充。 */
  monthlySales?: number;
  locationScore?: number;
  updatedAt: string;
};

type LotteryOutletDataset = {
  generatedAt: string;
  coordinateSystem: 'GCJ-02';
  outlets: LotteryOutlet[];
};

const welfareOutlets = (welfareDataset as unknown as LotteryOutletDataset).outlets;
const sportsOutlets = (sportsDataset as unknown as LotteryOutletDataset).outlets;

export const lotteryOutlets: LotteryOutlet[] = [...welfareOutlets, ...sportsOutlets];

export const lotteryOutletGeoJSON = {
  type: 'FeatureCollection' as const,
  features: lotteryOutlets.map((outlet) => ({
    type: 'Feature' as const,
    properties: outlet,
    geometry: {
      type: 'Point' as const,
      coordinates: outlet.location,
    },
  })),
};
