import type { LotteryOutlet } from './lotteryOutlets';

export type AudienceProfile = {
  radius: number;
  start: string;
  end: string;
  count: number;
  groups: Partial<Record<'age' | 'sex' | 'occupation', { label: string; count: number }[]>>;
};

const mockProfile: AudienceProfile = {
  radius: 500,
  start: '20261214', end: '20261220', count: 12480,
  groups: {
    age: [
      { label: '18–29 岁', count: 2246 }, { label: '30–39 岁', count: 3994 },
      { label: '40–49 岁', count: 3370 }, { label: '50–59 岁', count: 1872 }, { label: '其他', count: 998 },
    ],
    sex: [{ label: '男性', count: 6739 }, { label: '女性', count: 5741 }],
    occupation: [
      { label: '企业职员', count: 4867 }, { label: '个体经营', count: 2371 },
      { label: '自由职业', count: 2122 }, { label: '其他', count: 3120 },
    ],
  },
};

type AudienceSnapshot = AudienceProfile & { id: string; location: string };
const snapshots = import.meta.glob<AudienceSnapshot>('./profiles/*.json', { eager: true, import: 'default' });

export function getAudienceProfile(outlet: LotteryOutlet): AudienceProfile {
  const snapshot = snapshots[`./profiles/${outlet.id}.json`];
  return snapshot?.id === outlet.id && snapshot.location === outlet.location.join(',') ? snapshot : mockProfile;
}
