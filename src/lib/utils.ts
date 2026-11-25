import clsx, { type ClassValue } from 'clsx';
import { format, formatDistanceToNow } from 'date-fns';

export const cn = (...a: ClassValue[]) => clsx(a);
export const zmw = (n: number | null | undefined) => (n == null || !isFinite(n) ? '-' : `K${Math.round(n).toLocaleString('en-US')}`);
export const num = (n: number | null | undefined, d = 1) => (n == null || !isFinite(n) ? '-' : Number(n).toLocaleString('en-US', { maximumFractionDigits: d }));
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const nowLocalInput = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
export const fmtDate = (s: string) => format(new Date(s), 'd MMM yyyy');
export const fmtTime = (s: string) => format(new Date(s), 'd MMM, HH:mm');
export const ago = (s: string) => formatDistanceToNow(new Date(s), { addSuffix: true });
export const isToday = (s: string) => new Date(s).toDateString() === new Date().toDateString();
export const waNumber = (p: string) => { const d = p.replace(/[^\d+]/g, ''); if (d.startsWith('+')) return d.slice(1); if (d.startsWith('0')) return '260' + d.slice(1); return d.startsWith('260') ? d : '260' + d; };
