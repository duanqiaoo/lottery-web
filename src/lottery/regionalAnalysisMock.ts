export const regionalAnalysisMock = {
  salesTrend: [
    { month: '1月', sales: 7.2, growth: 3.8 },
    { month: '2月', sales: 6.8, growth: -1.5 },
    { month: '3月', sales: 8.1, growth: 6.2 },
    { month: '4月', sales: 8.7, growth: 7.4 },
    { month: '5月', sales: 9.3, growth: 6.9 },
    { month: '6月', sales: 10.1, growth: 8.6 },
  ],
  channelStructure: {
    traditional: 1574,
    salesCounter: 124,
  },
  audienceProfile: {
    sampleSize: 1604,
    ageGroups: [
      { label: '18–29岁', value: 236, color: '#4f7df3' },
      { label: '30–39岁', value: 469, color: '#35b7ad' },
      { label: '40–49岁', value: 514, color: '#fb5b86' },
      { label: '50–59岁', value: 293, color: '#f59e0b' },
      { label: '60岁及以上', value: 92, color: '#ef4444' },
    ],
    occupations: [
      { label: '企业职员', value: 514, color: '#4f7df3' },
      { label: '个体经营', value: 342, color: '#35b7ad' },
      { label: '工人技工', value: 286, color: '#fb5b86' },
      { label: '自由职业', value: 254, color: '#f59e0b' },
      { label: '退休及其他', value: 208, color: '#94a3b8' },
    ],
  },
} as const;
