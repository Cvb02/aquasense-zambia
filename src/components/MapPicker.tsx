import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import icon2x from 'leaflet/dist/images/marker-icon-2x.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';
import { Crosshair, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { geocode, LUSAKA, type Place } from '../lib/geo';
import { Button, Input } from './ui';

L.Icon.Default.mergeOptions({ iconUrl: icon, iconRetinaUrl: icon2x, shadowUrl: shadow });
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export type LatLng = { lat: number; lng: number };

function Clicker({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
function Fly({ to, zoom = 15 }: { to: LatLng | null; zoom?: number }) {
  const map = useMap();
  useEffect(() => { if (to) map.flyTo([to.lat, to.lng], Math.max(map.getZoom(), zoom)); }, [to?.lat, to?.lng]);
  return null;
}

export function MapPicker({ value, onChange, height = 320, searchable = true }: { value: LatLng | null; onChange: (p: LatLng) => void; height?: number; searchable?: boolean }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);

  const search = async () => {
    if (!q.trim()) return;
    setBusy(true);
    try { const r = await geocode(q); setResults(r); if (!r.length) toast('No places found'); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const locate = () => navigator.geolocation?.getCurrentPosition(
    (p) => onChange({ lat: p.coords.latitude, lng: p.coords.longitude }),
    () => toast.error('Could not get your location. Allow location access or tap the map.'),
    { enableHighAccuracy: true, timeout: 15000 },
  );

  return (
    <div className="space-y-2">
      {searchable && (
        <div className="relative">
          <div className="flex gap-2">
            <Input placeholder="Search a place in Zambia (town, compound, farm)" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }} />
            <Button type="button" variant="secondary" onClick={search} loading={busy}><Search className="h-4 w-4" /></Button>
            <Button type="button" variant="secondary" onClick={locate} title="Use my location"><Crosshair className="h-4 w-4" /></Button>
          </div>
          {results.length > 0 && (
            <ul className="absolute z-[1000] mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
              {results.map((r, i) => (
                <li key={i}><button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => { onChange({ lat: r.lat, lng: r.lng }); setResults([]); }}>{r.name}</button></li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div style={{ height }} className="overflow-hidden rounded-xl border border-slate-200">
        <MapContainer center={value ? [value.lat, value.lng] : [LUSAKA.lat, LUSAKA.lng]} zoom={value ? 15 : 11} style={{ height: '100%', width: '100%' }}>
          <TileLayer attribution={OSM_ATTR} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
          <Clicker onPick={onChange} />
          <Fly to={value} />
          {value && <Marker position={[value.lat, value.lng]} draggable eventHandlers={{ dragend: (e) => { const p = (e.target as L.Marker).getLatLng(); onChange({ lat: p.lat, lng: p.lng }); } }} />}
        </MapContainer>
      </div>
      <p className="text-xs text-slate-400">Tap the map or drag the pin to set the exact spot. Map data from OpenStreetMap.</p>
    </div>
  );
}

export interface MapPoint { id: string; lat: number; lng: number; title: string; subtitle?: string; color: string }
export function PointsMap({ points, center, height = 420, onSelect, me }: { points: MapPoint[]; center?: LatLng | null; height?: number; onSelect?: (id: string) => void; me?: LatLng | null }) {
  const c = center ?? me ?? (points[0] ? { lat: points[0].lat, lng: points[0].lng } : LUSAKA);
  return (
    <div style={{ height }} className="overflow-hidden rounded-xl border border-slate-200">
      <MapContainer center={[c.lat, c.lng]} zoom={points.length ? 8 : 6} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution={OSM_ATTR} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        {me && <CircleMarker center={[me.lat, me.lng]} radius={8} pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.9 }}><Popup>You are here</Popup></CircleMarker>}
        {points.map((p) => (
          <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={10} pathOptions={{ color: '#fff', weight: 2, fillColor: p.color, fillOpacity: 0.95 }}>
            <Popup><div className="space-y-1"><p className="font-semibold">{p.title}</p>{p.subtitle && <p className="text-xs text-slate-500">{p.subtitle}</p>}{onSelect && <button className="text-xs font-semibold text-brand-700 underline" onClick={() => onSelect(p.id)}>View details</button>}</div></Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
