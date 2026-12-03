import React, { useState } from 'react';
import { MapContainer, TileLayer, Polygon, Popup, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Layers, Crosshair, Navigation } from 'lucide-react';

// Fix leaflet default marker icons in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface ParcelMapItem {
  id: string;
  name: string;
  parcel_code: string;
  area_hectares: number;
  soil_type?: string;
  current_status?: string;
  crop_name?: string;
  variety_name?: string;
  current_stage?: string;
  latest_ndvi?: number;
  latest_ph?: number;
  centroid_lat?: number;
  centroid_lng?: number;
  boundary_geojson?: {
    type: string;
    coordinates: number[][][];
  };
}

interface MapViewerProps {
  center: [number, number];
  zoom?: number;
  parcels: ParcelMapItem[];
  selectedParcelId?: string | null;
  onSelectParcel?: (parcel: ParcelMapItem) => void;
  height?: string;
}

// Map Controller for FlyTo location and farm center updates
const RecenterView: React.FC<{ coords: [number, number] | null; fallbackCenter: [number, number]; zoom: number }> = ({
  coords,
  fallbackCenter,
  zoom
}) => {
  const map = useMap();
  React.useEffect(() => {
    if (coords) {
      map.flyTo(coords, 16, { animate: true, duration: 1.5 });
    }
  }, [coords, map]);

  React.useEffect(() => {
    if (!coords && fallbackCenter && !Number.isNaN(fallbackCenter[0]) && !Number.isNaN(fallbackCenter[1])) {
      map.setView(fallbackCenter, zoom);
    }
  }, [fallbackCenter[0], fallbackCenter[1], zoom, coords, map]);

  return null;
};

export const MapViewer: React.FC<MapViewerProps> = ({
  center,
  zoom = 14,
  parcels,
  selectedParcelId,
  onSelectParcel,
  height = '500px'
}) => {
  const [mapType, setMapType] = useState<'satellite' | 'street'>('satellite');
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  const getNdviColor = (ndvi?: number) => {
    if (!ndvi) return '#22c55e'; // default green
    if (ndvi >= 0.75) return '#15803d'; // deep healthy green
    if (ndvi >= 0.60) return '#65a30d'; // moderate green
    if (ndvi >= 0.45) return '#eab308'; // yellowish stress
    return '#dc2626'; // red bare / severe stress
  };

  const captureUserGPS = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
      },
      (err) => {
        alert('Could not retrieve GPS coordinates: ' + err.message);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm" style={{ height }}>
      {/* Controls Overlay */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col space-y-2">
        {/* Layer Switcher */}
        <button
          onClick={() => setMapType(mapType === 'satellite' ? 'street' : 'satellite')}
          className="bg-white/95 backdrop-blur-sm px-3 py-2 rounded-xl text-xs font-bold text-slate-800 shadow-md border border-slate-200 hover:bg-slate-50 flex items-center space-x-1.5 transition-all"
        >
          <Layers className="w-4 h-4 text-forest-600" />
          <span>{mapType === 'satellite' ? 'Satellite Imagery' : 'Street Map'}</span>
        </button>

        {/* GPS Capture */}
        <button
          onClick={captureUserGPS}
          title="Locate my position in the field"
          className="bg-white/95 backdrop-blur-sm p-2.5 rounded-xl text-forest-700 shadow-md border border-slate-200 hover:bg-forest-50 flex items-center justify-center transition-all"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <RecenterView coords={userLocation} fallbackCenter={center} zoom={zoom} />

        {mapType === 'satellite' ? (
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        ) : (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        )}

        {/* User GPS Marker */}
        {userLocation && (
          <Marker position={userLocation}>
            <Popup>
              <div className="text-xs font-semibold">
                📍 You are here in the field (Lat: {userLocation[0].toFixed(5)}, Lng: {userLocation[1].toFixed(5)})
              </div>
            </Popup>
          </Marker>
        )}

        {/* Parcel Polygons */}
        {parcels.map((parcel) => {
          const ring = parcel.boundary_geojson?.coordinates?.[0];
          if (!Array.isArray(ring) || ring.length < 3) return null;

          // Convert GeoJSON [lng, lat] to Leaflet [lat, lng]
          const positions: [number, number][] = ring
            .filter((coord: any) => Array.isArray(coord) && coord.length >= 2)
            .map((coord: any) => [coord[1], coord[0]]);
          if (positions.length < 3) return null;

          const isSelected = selectedParcelId === parcel.id;
          const ndviColor = getNdviColor(parcel.latest_ndvi);

          return (
            <Polygon
              key={parcel.id}
              positions={positions}
              pathOptions={{
                color: isSelected ? '#ffffff' : ndviColor,
                fillColor: ndviColor,
                fillOpacity: isSelected ? 0.65 : 0.45,
                weight: isSelected ? 3 : 2,
              }}
              eventHandlers={{
                click: () => onSelectParcel && onSelectParcel(parcel),
              }}
            >
              <Popup>
                <div className="p-1 max-w-[220px]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1 mb-1">
                    <span className="font-bold text-xs text-forest-800">{parcel.parcel_code}</span>
                    <span className="text-[10px] bg-forest-100 text-forest-700 px-1.5 py-0.5 rounded font-semibold">
                      {parcel.area_hectares} ha
                    </span>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-800 mb-1">{parcel.name}</h4>
                  
                  <div className="space-y-0.5 text-[11px] text-slate-600">
                    <p><span className="font-medium text-slate-400">Crop:</span> {parcel.crop_name || 'Idle / Fallow'}</p>
                    {parcel.current_stage && (
                      <p><span className="font-medium text-slate-400">Stage:</span> {parcel.current_stage}</p>
                    )}
                    {parcel.latest_ndvi && (
                      <p><span className="font-medium text-slate-400">NDVI:</span> <span className="font-bold text-emerald-700">{parcel.latest_ndvi}</span></p>
                    )}
                    {parcel.latest_ph && (
                      <p><span className="font-medium text-slate-400">Soil pH:</span> {parcel.latest_ph}</p>
                    )}
                  </div>
                </div>
              </Popup>
            </Polygon>
          );
        })}
      </MapContainer>
    </div>
  );
};
