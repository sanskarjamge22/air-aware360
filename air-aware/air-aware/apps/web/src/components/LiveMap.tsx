'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import Link from 'next/link';
import { Search, Layers, Filter, ArrowUpRight, AlertTriangle } from 'lucide-react';
import {
  HEALTH_RISK_CATEGORIES,
  classifyAqiCategory,
  type MonitoringStation
} from '@air-aware/shared';
import type { CityWithReading } from '@/lib/api';
import { AqiBadge } from '@/components/AqiBadge';

export type MapLayerType =
  | 'aqi'
  | 'pm25'
  | 'pm10'
  | 'population'
  | 'health_risk'
  | 'stations';

const LAYER_LABELS: Record<MapLayerType, string> = {
  aqi: '1. AQI Index',
  pm25: '2. PM2.5 (µg/m³)',
  pm10: '3. PM10 (µg/m³)',
  population: '4. Population',
  health_risk: '5. Health Risk',
  stations: '6. Monitoring Stations'
};

// Offline-safe vector-free dark grid fallback style in case external basemap tiles are blocked
const OFFLINE_FALLBACK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#071020' }
    }
  ]
};

export function LiveMap({
  items,
  stations,
  selectedCityId,
  onSelectCity
}: {
  items: CityWithReading[];
  stations: MonitoringStation[];
  selectedCityId: string;
  onSelectCity: (id: string) => void;
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const [activeLayer, setActiveLayer] = useState<MapLayerType>('aqi');
  const [searchTerm, setSearchTerm] = useState('');
  const [aqiFilter, setAqiFilter] = useState<'all' | 'moderate_plus' | 'unhealthy_plus'>('all');
  const [pollutantFilter, setPollutantFilter] = useState<'all' | 'pm25' | 'pm10' | 'no2' | 'o3'>('all');

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter(({ city, reading }) => {
      if (q) {
        const matches =
          city.name.toLowerCase().includes(q) ||
          (city.alternateName?.toLowerCase().includes(q) ?? false) ||
          city.state.toLowerCase().includes(q);
        if (!matches) return false;
      }
      const aqi = reading?.aqi ?? 0;
      if (aqiFilter === 'moderate_plus' && aqi < 51) return false;
      if (aqiFilter === 'unhealthy_plus' && aqi < 101) return false;
      if (pollutantFilter !== 'all' && reading?.dominantPollutant !== pollutantFilter) return false;
      return true;
    });
  }, [items, searchTerm, aqiFilter, pollutantFilter]);

  const geojsonData = useMemo(() => {
    if (activeLayer === 'stations') {
      const allowedCityIds = new Set(filteredItems.map((i) => i.city.id));
      const filteredStations = stations.filter((s) => allowedCityIds.has(s.cityId));
      return {
        type: 'FeatureCollection' as const,
        features: filteredStations.map((st) => {
          const cat = HEALTH_RISK_CATEGORIES[classifyAqiCategory(st.lastAqi)];
          return {
            type: 'Feature' as const,
            geometry: { type: 'Point' as const, coordinates: [st.longitude, st.latitude] },
            properties: {
              id: st.id,
              cityId: st.cityId,
              title: st.name,
              subtitle: `${st.operator} · ${st.status}`,
              metricValue: st.lastAqi,
              metricLabel: `AQI ${st.lastAqi}`,
              color: cat.colorHex,
              categoryLabel: cat.label
            }
          };
        })
      };
    }

    return {
      type: 'FeatureCollection' as const,
      features: filteredItems.map(({ city, reading }) => {
        const aqi = reading?.aqi ?? 75;
        const cat = HEALTH_RISK_CATEGORIES[classifyAqiCategory(aqi)];
        let metricValue = aqi;
        let metricLabel = `AQI ${aqi}`;
        let color = cat.colorHex;

        if (activeLayer === 'pm25') {
          metricValue = Math.round(reading?.pollutants.pm25 ?? 0);
          metricLabel = `${reading?.pollutants.pm25 ?? 0} µg/m³`;
        } else if (activeLayer === 'pm10') {
          metricValue = Math.round(reading?.pollutants.pm10 ?? 0);
          metricLabel = `${reading?.pollutants.pm10 ?? 0} µg/m³`;
        } else if (activeLayer === 'population') {
          metricValue = Math.round(city.estimated2025Population / 100000);
          metricLabel = `${(city.estimated2025Population / 1_000_000).toFixed(2)}M est.`;
          color = city.populationDensityPerSqKm > 15000 ? '#f43f5e' : '#38bdf8';
        } else if (activeLayer === 'health_risk') {
          metricLabel = cat.label;
        }

        return {
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: [city.longitude, city.latitude] },
          properties: {
            id: city.id,
            cityId: city.id,
            title: city.name,
            subtitle: `${city.state} · ${city.role === 'comparison' ? 'Comparison City' : 'Maharashtra'}`,
            metricValue,
            metricLabel,
            color,
            categoryLabel: cat.label
          }
        };
      })
    };
  }, [activeLayer, filteredItems, stations]);

  // Initialize MapLibre instance
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        center: [75.5, 19.5], // Centered on Maharashtra
        zoom: 5.2,
        attributionControl: false
      });
    } catch {
      setMapError('Interactive WebGL map could not initialize on this device. Use the accessible table below.');
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), 'top-right');

    const attachLayers = () => {
      if (map.getSource('airaware-points')) return;
      map.addSource('airaware-points', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        cluster: true,
        clusterMaxZoom: 9,
        clusterRadius: 42
      });

      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'airaware-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#0ea5e9',
          'circle-radius': ['step', ['get', 'point_count'], 18, 5, 24, 10, 30],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#bae6fd'
        }
      });

      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'airaware-points',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-size': 12
        },
        paint: { 'text-color': '#ffffff' }
      });

      map.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: 'airaware-points',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': 11,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#0f172a'
        }
      });

      map.addLayer({
        id: 'unclustered-label',
        type: 'symbol',
        source: 'airaware-points',
        filter: ['!', ['has', 'point_count']],
        layout: {
          'text-field': ['concat', ['get', 'title'], ' · ', ['get', 'metricLabel']],
          'text-offset': [0, 1.5],
          'text-size': 11,
          'text-anchor': 'top'
        },
        paint: {
          'text-color': '#f1f5f9',
          'text-halo-color': '#020617',
          'text-halo-width': 1.5
        }
      });

      map.on('click', 'unclustered-point', (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== 'Point') return;
        const props = feature.properties as {
          cityId: string;
          title: string;
          subtitle: string;
          metricLabel: string;
          categoryLabel: string;
        };
        const coords = feature.geometry.coordinates as [number, number];
        onSelectCity(props.cityId);

        new maplibregl.Popup({ closeButton: true, maxWidth: '260px' })
          .setLngLat(coords)
          .setHTML(
            `<div style="color:#0f172a;font-family:sans-serif;font-size:12px;">
              <strong>${props.title}</strong><br/>
              <span style="color:#475569">${props.subtitle}</span><br/>
              <div style="margin-top:4px;font-weight:700">${props.metricLabel} (${props.categoryLabel})</div>
              <a href="/cities/${props.cityId}" style="color:#0284c7;text-decoration:underline;display:inline-block;margin-top:4px;">Open City Intelligence →</a>
            </div>`
          )
          .addTo(map);
      });

      map.on('mouseenter', 'unclustered-point', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'unclustered-point', () => {
        map.getCanvas().style.cursor = '';
      });

      setMapReady(true);
    };

    map.on('load', attachLayers);

    // If external CARTO style fails (offline environment), fall back to dark canvas style
    map.on('error', () => {
      if (!map.getSource('airaware-points')) {
        try {
          map.setStyle(OFFLINE_FALLBACK_STYLE);
          map.once('styledata', attachLayers);
        } catch {
          setMapError('Basemap tiles unreachable; showing offline spatial coordinates.');
        }
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [onSelectCity]);

  // Update GeoJSON source whenever filters or active layer change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const source = map.getSource('airaware-points') as maplibregl.GeoJSONSource | undefined;
    if (source) {
      source.setData(geojsonData as unknown as GeoJSON.FeatureCollection);
    }
  }, [geojsonData, mapReady]);

  // Fly to selected city when clicked in the side list
  const focusCityOnMap = (cityId: string, lon: number, lat: number) => {
    onSelectCity(cityId);
    mapRef.current?.flyTo({ center: [lon, lat], zoom: 8.5, speed: 1.2 });
  };

  return (
    <div className="space-y-4">
      {/* Controls Toolbar */}
      <div className="glass-panel grid gap-3 rounded-2xl p-4 md:grid-cols-4">
        <label className="block text-xs text-slate-300">
          <span className="mb-1 flex items-center gap-1 font-semibold">
            <Search className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Search City
          </span>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Mumbai, Pune, Nashik..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white placeholder-slate-500"
          />
        </label>

        <label className="block text-xs text-slate-300">
          <span className="mb-1 flex items-center gap-1 font-semibold">
            <Layers className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Map Layer
          </span>
          <select
            value={activeLayer}
            onChange={(e) => setActiveLayer(e.target.value as MapLayerType)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white"
          >
            {Object.entries(LAYER_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs text-slate-300">
          <span className="mb-1 flex items-center gap-1 font-semibold">
            <Filter className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            AQI Filter
          </span>
          <select
            value={aqiFilter}
            onChange={(e) => setAqiFilter(e.target.value as typeof aqiFilter)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white"
          >
            <option value="all">All AQI Levels</option>
            <option value="moderate_plus">AQI &ge; 51 (Moderate+)</option>
            <option value="unhealthy_plus">AQI &ge; 101 (Sensitive+)</option>
          </select>
        </label>

        <label className="block text-xs text-slate-300">
          <span className="mb-1 flex items-center gap-1 font-semibold">
            <Filter className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Dominant Pollutant
          </span>
          <select
            value={pollutantFilter}
            onChange={(e) => setPollutantFilter(e.target.value as typeof pollutantFilter)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white"
          >
            <option value="all">All Pollutants</option>
            <option value="pm25">PM2.5</option>
            <option value="pm10">PM10</option>
            <option value="no2">NO₂</option>
            <option value="o3">O₃</option>
          </select>
        </label>
      </div>

      {/* Map + Accessible City Selector */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="relative h-[460px] overflow-hidden rounded-2xl border border-slate-700/80 bg-[#071020] lg:col-span-2">
          {mapError ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-slate-300">
              <AlertTriangle className="mb-2 h-6 w-6 text-amber-400" aria-hidden="true" />
              <p>{mapError}</p>
            </div>
          ) : (
            <div ref={mapContainerRef} className="h-full w-full" aria-label="Interactive air quality map" />
          )}
        </div>

        <div className="glass-panel flex h-[460px] flex-col rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Accessible City Directory ({filteredItems.length})
            </h2>
            <span className="text-[11px] text-slate-400">Keyboard navigable</span>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No cities match the active filters.
              </p>
            ) : (
              filteredItems.map(({ city, reading }) => {
                const aqi = reading?.aqi ?? 0;
                const active = city.id === selectedCityId;
                return (
                  <div
                    key={city.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-950/30'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => focusCityOnMap(city.id, city.longitude, city.latitude)}
                        className="text-left"
                      >
                        <div className="font-semibold text-slate-100">
                          {city.name}
                          {city.role === 'comparison' && (
                            <span className="ml-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                              Comparison
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">{city.state}</div>
                      </button>
                      <AqiBadge aqi={aqi} size="sm" />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                      <span>
                        PM2.5: {reading?.pollutants.pm25 ?? '—'} µg/m³ · PM10: {reading?.pollutants.pm10 ?? '—'}
                      </span>
                      <Link
                        href={`/cities/${city.id}`}
                        className="inline-flex items-center gap-0.5 font-medium text-cyan-300 hover:underline"
                      >
                        Details <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
