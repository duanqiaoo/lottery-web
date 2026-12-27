import { useState } from 'react';
import type { AudienceProfile } from './audienceProfiles';

const dimensions = { age: '年龄', sex: '性别', occupation: '职业' } as const;
const number = new Intl.NumberFormat('zh-CN');
const date = (s: string) => `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6)}`;

export function OutletAudience({ profile }: { profile: AudienceProfile }) {
  const [active, setActive] = useState<keyof typeof dimensions>('age');
  const keys = (Object.keys(dimensions) as (keyof typeof dimensions)[]).filter(key => profile.groups[key]?.length);
  const current = keys.includes(active) ? active : keys[0];
  return (
    <section className="border-t border-slate-200/60 py-5">
      <div className="flex items-center justify-between gap-1">
        <h3 className="text-sm font-semibold text-slate-800">周边到访客群画像</h3>
        <span className="text-xs text-blue-700">高德千舆</span>
      </div>
      <div className="mt-1 text-[11px] text-slate-500">半径 {profile.radius} 米 · {date(profile.start)} – {date(profile.end)}</div>
      <div className="mt-3 flex items-baseline gap-2">
        <strong className="text-2xl leading-7 font-semibold tabular-nums text-blue-700">{number.format(profile.count)}</strong>
        <span className="text-xs text-slate-600">人 · 去重到访</span>
      </div>
      {profile.count > 0 && current && <>
        <div className="my-3 flex gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="客群维度">
          {keys.map(key => (
            <button key={key} type="button" onClick={() => setActive(key)} aria-pressed={key === current}
              className={`flex-1 cursor-pointer rounded-md py-1 text-xs font-medium ${key === current ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'}`}>
              {dimensions[key]}
            </button>
          ))}
        </div>
        <div className="space-y-2.5">
          {profile.groups[current]?.map(({ label, count }) => {
            const percent = Math.round(count / profile.count * 1000) / 10;
            return (
              <div key={label} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-2 text-xs text-slate-600">
                <span className="truncate" title={label}>{label}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100" title={`${number.format(count)} 人`}>
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${percent}%` }} />
                </div>
                <strong className="text-right font-medium tabular-nums">{percent}%</strong>
              </div>
            );
          })}
        </div>
      </>}
      <p className="mt-3 text-[11px] leading-4 text-slate-500">
        统计范围为网点周边，不代表进店或购彩人数。
      </p>
    </section>
  );
}
