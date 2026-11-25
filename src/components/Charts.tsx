import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format } from 'date-fns';
import { PARAMS, type ParamKey } from '@core';

export function TrendChart({ data, param }: { data: { t: number; v: number }[]; param: ParamKey }) {
  const spec = PARAMS[param];
  const [lo, hi] = spec.band;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t) => format(t, 'd MMM')} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
        <Tooltip labelFormatter={(t) => format(Number(t), 'd MMM HH:mm')} formatter={(v) => [`${v} ${spec.unit}`, spec.label]} />
        <ReferenceArea y1={lo} y2={hi ?? 15} fill="#10b981" fillOpacity={0.09} ifOverflow="hidden" />
        <Line type="monotone" dataKey="v" stroke="#0d9470" strokeWidth={2.5} dot={{ r: 2.5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
