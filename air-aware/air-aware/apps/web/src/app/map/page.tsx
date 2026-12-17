'use client';

import React, { useEffect, useState } from 'react';
import { useAirAware } from '@/context/AirAwareContext';
import { apiClient } from '@/lib/api';
import { LiveMap } from '@/components/LiveMap';
import { DataTransparencyBar } from '@/components/DataTransparencyBar';
import type { MonitoringStation } from '@air-aware/shared';

export default function LiveMapPage() {
  const {
    items,
    selectedCityId,
    setSelectedCityId,
    dataMode,
    lastRefreshedAt,
    loading,
    refreshData
  } = useAirAware();
  const [stations, setStations] = useState<MonitoringStation[]>([]);

  useEffect(() => {
    apiClient
      .getPollutants()
      .then((res) => setStations(res.stations))
      .catch(() => setStations([]));
  }, [items]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Live Environmental Map</h1>
        <p className="mt-1 text-sm text-slate-400">
          Interactive MapLibre GL visualization with clustering, station monitoring markers, and 6 toggleable intelligence layers.
        </p>
      </div>

      <DataTransparencyBar
        sourceName="Open-Meteo CAMS + MPCB / CPCB Station Metadata"
        updatedAt={lastRefreshedAt}
        dataMode={dataMode}
        onRefresh={refreshData}
        refreshing={loading}
      />

      <LiveMap
        items={items}
        stations={stations}
        selectedCityId={selectedCityId}
        onSelectCity={setSelectedCityId}
      />
    </div>
  );
}
