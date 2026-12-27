import type { Position } from './cameraTour';
import { lotteryOutlets, type LotteryOutlet, type OutletType } from './lotteryOutlets';

export type RankingScope =
  | { level: 'province' }
  | { city: string; level: 'city' };

const JIANGSU_CITIES = ['南京', '无锡', '徐州', '常州', '苏州', '南通', '连云港', '淮安', '盐城', '扬州', '镇江', '泰州', '宿迁'] as const;
const CITY_SCOPE_ZOOM = 11.5;

function distanceSquared([longitude, latitude]: Position, [targetLongitude, targetLatitude]: Position) {
  return (longitude - targetLongitude) ** 2 + (latitude - targetLatitude) ** 2;
}

function getDirectCityName(outlet: LotteryOutlet) {
  return JIANGSU_CITIES.find((city) => outlet.district.includes(city));
}

function createCityCenters() {
  return JIANGSU_CITIES.map((city) => {
    const outlets = lotteryOutlets.filter((outlet) => getDirectCityName(outlet) === city);
    const center = outlets.reduce(
      (result, outlet) => [result[0] + outlet.location[0], result[1] + outlet.location[1]] as Position,
      [0, 0] as Position,
    );

    return {
      city,
      center: [center[0] / outlets.length, center[1] / outlets.length] as Position,
    };
  });
}

const cityCenters = createCityCenters();

export function getOutletCity(outlet: LotteryOutlet) {
  const directCity = getDirectCityName(outlet);
  if (directCity) return directCity;

  return cityCenters.reduce((closest, current) => (
    distanceSquared(outlet.location, current.center) < distanceSquared(outlet.location, closest.center) ? current : closest
  )).city;
}

function getOutletDistrict(outlet: LotteryOutlet, city: string) {
  return outlet.district.replace(new RegExp(`^${city}市`), '') || '未标注区域';
}

export function getOutletCountRanking(
  outlets: LotteryOutlet[],
  scope: RankingScope,
  type: OutletType,
) {
  const counts = new Map<string, number>();

  outlets.forEach((outlet) => {
    if (outlet.status !== 'operating' || outlet.type !== type) return;

    const city = getOutletCity(outlet);
    if (scope.level === 'city' && city !== scope.city) return;

    const name = scope.level === 'province' ? `${city}市` : getOutletDistrict(outlet, city);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  });

  return [...counts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((left, right) => right.value - left.value || left.name.localeCompare(right.name, 'zh-CN'));
}

export function getRankingScopeFromMap(center: Position, zoom: number): RankingScope {
  if (zoom < CITY_SCOPE_ZOOM) return { level: 'province' };

  const nearestCity = cityCenters.reduce((closest, current) => (
    distanceSquared(center, current.center) < distanceSquared(center, closest.center) ? current : closest
  ));

  return { level: 'city', city: nearestCity.city };
}
