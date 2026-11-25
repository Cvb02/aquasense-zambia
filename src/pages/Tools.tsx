import { useState, type ReactNode } from 'react';
import { feedStage, nh3Fraction, unionizedAmmonia } from '@core';
import { Card, Fld, Input, Notice, PageHeader, Select, Tabs } from '../components/ui';
import { num, zmw } from '../lib/utils';

const N = (s: string) => (s === '' ? NaN : Number(s));
const Row = ({ l, v }: { l: string; v: ReactNode }) => <div className="flex justify-between border-b border-slate-100 py-2 text-sm"><span className="text-slate-500">{l}</span><span className="font-bold text-slate-900">{v}</span></div>;
const Grid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-3">{children}</div>;

function Stocking() {
  const [a, setA] = useState('100'), [d, setD] = useState('1.2'), [ae, setAe] = useState('splash'), [w, setW] = useState('350');
  const vol = N(a) * N(d); const dens = ({ none: 2.5, splash: 4, mechanical: 8 } as any)[ae]; const fish = Math.floor(vol * dens);
  return (<div className="space-y-3"><Grid><Fld label="Surface area (m²)"><Input type="number" value={a} onChange={(e) => setA(e.target.value)} /></Fld><Fld label="Water depth (m)"><Input type="number" step="0.1" value={d} onChange={(e) => setD(e.target.value)} /></Fld>
    <Fld label="Aeration"><Select value={ae} onChange={(e) => setAe(e.target.value)}><option value="none">None</option><option value="splash">Splash pipe</option><option value="mechanical">Mechanical</option></Select></Fld><Fld label="Harvest weight (g)"><Input type="number" value={w} onChange={(e) => setW(e.target.value)} /></Fld></Grid>
    {vol > 0 && <><Row l="Water volume" v={`${num(vol, 0)} m³`} /><Row l="Safe number of fingerlings" v={`up to ${num(fish, 0)}`} /><Row l="Expected harvest (80% survival)" v={`${num(fish * 0.8 * N(w) / 1000, 0)} kg`} /><Notice level="caution">Stocking above this without extra aeration raises the risk of oxygen crashes.</Notice></>}</div>);
}

function Liner() {
  const [L, setL] = useState('10'), [W, setW] = useState('6'), [D, setD] = useState('1.2'), [S, setS] = useState('1.5'), [P, setP] = useState('');
  const l = N(L), w = N(W), d = N(D), s = N(S);
  const bl = l - 2 * s * d, bw = w - 2 * s * d; const slope = d * Math.sqrt(1 + s * s);
  const ok = bl > 0 && bw > 0; const ll = bl + 2 * slope + 1, lw = bw + 2 * slope + 1; const area = ll * lw * 1.05;
  return (<div className="space-y-3"><Grid><Fld label="Pond length at top (m)"><Input type="number" value={L} onChange={(e) => setL(e.target.value)} /></Fld><Fld label="Pond width at top (m)"><Input type="number" value={W} onChange={(e) => setW(e.target.value)} /></Fld>
    <Fld label="Depth (m)"><Input type="number" step="0.1" value={D} onChange={(e) => setD(e.target.value)} /></Fld><Fld label="Wall slope (m across per 1 m down)" hint="1.5 is common for earth walls"><Input type="number" step="0.1" value={S} onChange={(e) => setS(e.target.value)} /></Fld>
    <Fld label="Liner price per m² (K, optional)"><Input type="number" value={P} onChange={(e) => setP(e.target.value)} /></Fld></Grid>
    {!ok ? <Notice level="danger">These sizes do not work. The pond bottom would be zero or negative. Reduce depth or slope, or make the pond larger.</Notice> : <><Row l="Pond floor size" v={`${num(bl, 1)} × ${num(bw, 1)} m`} /><Row l="Liner sheet needed" v={`${num(ll, 1)} × ${num(lw, 1)} m`} /><Row l="Area with 5% for overlap" v={`${num(area, 0)} m²`} />{N(P) > 0 && <Row l="Estimated liner cost" v={zmw(area * N(P))} />}<p className="text-xs text-slate-400">Includes 0.5 m on each side for the anchor trench. Ask the shop about seams if one roll is too narrow.</p></>}</div>);
}

function Exchange() {
  const [v, setV] = useState('50'), [tan, setTan] = useState('2'), [ph, setPh] = useState('7.8'), [t, setT] = useState('28');
  const fr = nh3Fraction(N(ph), N(t)); const nh3 = unionizedAmmonia(N(tan), N(ph), N(t)); const target = 0.02 / fr;
  const pct = N(tan) > target ? (1 - target / N(tan)) * 100 : 0;
  return (<div className="space-y-3"><Grid><Fld label="Pond volume (m³)"><Input type="number" value={v} onChange={(e) => setV(e.target.value)} /></Fld><Fld label="Ammonia TAN (mg/L)"><Input type="number" step="0.1" value={tan} onChange={(e) => setTan(e.target.value)} /></Fld><Fld label="pH"><Input type="number" step="0.1" value={ph} onChange={(e) => setPh(e.target.value)} /></Fld><Fld label="Water temp (°C)"><Input type="number" step="0.1" value={t} onChange={(e) => setT(e.target.value)} /></Fld></Grid>
    {isFinite(nh3) && <><Row l="Toxic NH3 now" v={`${num(nh3, 3)} mg/L`} /><Row l="Safe TAN at this pH and temperature" v={`${num(target, 2)} mg/L`} /><Row l="Water to replace" v={pct > 0 ? `${num(pct, 0)}% (${num(N(v) * 1000 * pct / 100, 0)} L)` : 'none needed'} />
      <Notice level={nh3 >= 0.05 ? 'danger' : nh3 >= 0.02 ? 'caution' : 'good'}>{nh3 >= 0.02 ? 'Replace water in steps of no more than 30% at a time with fresh borehole water, stop feeding, and retest after a few hours.' : 'Ammonia is in the safe range.'}</Notice></>}</div>);
}

function FeedCalc() {
  const [g, setG] = useState('50'), [n, setN] = useState('500');
  const st = feedStage(N(g)); const bio = N(g) * N(n) / 1000; const day = bio * st.ratePct / 100;
  return (<div className="space-y-3"><Grid><Fld label="Average fish weight (g)" hint="Weigh 10 random fish"><Input type="number" value={g} onChange={(e) => setG(e.target.value)} /></Fld><Fld label="Number of fish"><Input type="number" value={n} onChange={(e) => setN(e.target.value)} /></Fld></Grid>
    {bio > 0 && <><Row l="Total fish weight" v={`${num(bio, 1)} kg`} /><Row l="Feed type" v={`${st.type} (${st.form})`} /><Row l="Protein" v={st.protein} /><Row l="Daily ration" v={`${num(day, 2)} kg (${st.ratePct}%)`} /><Row l="Per meal" v={`${num(day / st.perDay, 2)} kg × ${st.perDay}`} /><p className="text-xs text-slate-400">Reduce or stop when water is cold, hot, low in oxygen or high in ammonia. The pond Feeding tab does this automatically.</p></>}</div>);
}

function Profit() {
  const [f, setF] = useState({ n: '500', cf: '3', surv: '80', w: '350', fcr: '1.7', fp: '15', other: '1500', price: '45' });
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const n = N(f.n), harvest = n * N(f.surv) / 100 * N(f.w) / 1000, gain = harvest - n * 0.005, feedKg = gain * N(f.fcr);
  const cost = n * N(f.cf) + feedKg * N(f.fp) + N(f.other), rev = harvest * N(f.price);
  return (<div className="space-y-3"><Grid>{[['n', 'Fingerlings'], ['cf', 'Price per fingerling (K)'], ['surv', 'Survival %'], ['w', 'Harvest weight (g)'], ['fcr', 'Feed conversion (FCR)'], ['fp', 'Feed price per kg (K)'], ['other', 'Other costs (K)'], ['price', 'Selling price per kg (K)']].map(([k, l]) => <Fld key={k} label={l}><Input type="number" step="any" value={(f as any)[k]} onChange={set(k)} /></Fld>)}</Grid>
    {harvest > 0 && <><Row l="Expected harvest" v={`${num(harvest, 0)} kg`} /><Row l="Feed needed" v={`${num(feedKg, 0)} kg`} /><Row l="Total cost" v={zmw(cost)} /><Row l="Revenue" v={zmw(rev)} /><Row l="Break-even price" v={`${zmw(cost / harvest)}/kg`} /><Row l="Profit" v={<span className={rev - cost >= 0 ? 'text-emerald-600' : 'text-red-600'}>{zmw(rev - cost)}</span>} /></>}</div>);
}

const TOOLS = [
  { id: 'stock', label: 'Stocking', node: <Stocking /> }, { id: 'liner', label: 'Liner size', node: <Liner /> }, { id: 'exch', label: 'Water change', node: <Exchange /> },
  { id: 'feed', label: 'Feed', node: <FeedCalc /> }, { id: 'profit', label: 'Profit', node: <Profit /> },
];
export default function Tools() {
  const [t, setT] = useState('stock');
  return (<div className="space-y-5"><PageHeader title="Farm tools" subtitle="Quick calculators. They work without any pond data." />
    <Tabs tabs={TOOLS.map((x) => ({ id: x.id, label: x.label }))} value={t} onChange={setT} /><Card className="max-w-2xl">{TOOLS.find((x) => x.id === t)!.node}</Card></div>);
}
