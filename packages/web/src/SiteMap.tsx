import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/** Tap or click the map to set the site; the marker follows typed coordinates too. */
export function SiteMap({ lat, lon, onPick }: { lat: number; lon: number; onPick: (lat: number, lon: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const mark = useRef<L.CircleMarker | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const valid = Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0);

  useEffect(() => {
    const start: L.LatLngExpression = valid ? [lat, lon] : [0.2, 37.9]; // Kenya
    const m = L.map(box.current!, { zoomControl: true, attributionControl: true }).setView(start, valid ? 15 : 6);
    const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagery © Esri' });
    sat.addTo(m);
    L.control.layers({ Satellite: sat, Streets: street }, undefined, { position: 'topright' }).addTo(m);
    mark.current = L.circleMarker(start, { radius: 9, color: '#14161a', weight: 3, fillColor: '#ffb800', fillOpacity: 1 }).addTo(m);
    m.on('click', e => pick.current(+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)));
    map.current = m;
    return () => { m.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!valid || !map.current || !mark.current) return;
    mark.current.setLatLng([lat, lon]);
    if (!map.current.getBounds().pad(-0.2).contains([lat, lon])) map.current.setView([lat, lon], Math.max(map.current.getZoom(), 14));
  }, [lat, lon, valid]);

  return <div ref={box} className="map" role="application" aria-label="Map: tap to set the site location" />;
}
