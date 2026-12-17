'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CityMetadata, DataMode, PollutionReading } from '@air-aware/shared';
import { apiClient, type CityWithReading } from '@/lib/api';

interface LocationState {
  status: 'idle' | 'requesting' | 'resolved' | 'denied' | 'unsupported' | 'error';
  message?: string;
  distanceKm?: number;
}

interface AirAwareContextValue {
  items: CityWithReading[];
  dataMode: DataMode;
  lastRefreshedAt: string | null;
  loading: boolean;
  error: string | null;
  selectedCityId: string;
  setSelectedCityId: (id: string) => void;
  selectedCity: CityMetadata | null;
  selectedReading: PollutionReading | null;
  locationState: LocationState;
  requestUserLocation: () => void;
  refreshData: () => Promise<void>;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  airaOpen: boolean;
  setAiraOpen: (open: boolean) => void;
}

const AirAwareContext = createContext<AirAwareContextValue | null>(null);

export function AirAwareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CityWithReading[]>([]);
  const [dataMode, setDataMode] = useState<DataMode>('fallback_reference');
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCityId, setSelectedCityId] = useState('mumbai');
  const [locationState, setLocationState] = useState<LocationState>({ status: 'idle' });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [airaOpen, setAiraOpen] = useState(false);

  const loadAll = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.getAllAqi(forceRefresh);
      setItems(res.items);
      setDataMode(res.dataMode);
      setLastRefreshedAt(res.lastRefreshedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Live data is temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll(false);
    if (typeof window !== 'undefined') {
      const pref = window.localStorage.getItem('airaware_reduced_motion');
      const mediaReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const shouldReduce = pref === 'true' || (pref === null && mediaReduce);
      setReducedMotion(shouldReduce);
    }
  }, [loadAll]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('reduced-motion', reducedMotion);
    }
  }, [reducedMotion]);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('airaware_reduced_motion', String(next));
      }
      return next;
    });
  }, []);

  const requestUserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationState({
        status: 'unsupported',
        message: 'Browser geolocation is not supported on this device. Choose a city manually.'
      });
      return;
    }

    setLocationState({
      status: 'requesting',
      message: 'Requesting permission to match your nearest monitoring city (coordinates are not stored)...'
    });

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await apiClient.getNearestCityAqi(pos.coords.latitude, pos.coords.longitude);
          setSelectedCityId(res.nearestCity.id);
          setLocationState({
            status: 'resolved',
            distanceKm: res.distanceKm,
            message: `Matched nearest supported city: ${res.nearestCity.name} (${res.distanceKm} km away). Coordinates were not stored.`
          });
        } catch {
          setLocationState({
            status: 'error',
            message: 'Could not resolve nearest city. Please select a city manually.'
          });
        }
      },
      () => {
        setLocationState({
          status: 'denied',
          message: 'Location access was not granted. Choose a city manually.'
        });
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }, []);

  const selectedItem = items.find((i) => i.city.id === selectedCityId) ?? items[0] ?? null;

  return (
    <AirAwareContext.Provider
      value={{
        items,
        dataMode,
        lastRefreshedAt,
        loading,
        error,
        selectedCityId,
        setSelectedCityId,
        selectedCity: selectedItem?.city ?? null,
        selectedReading: selectedItem?.reading ?? null,
        locationState,
        requestUserLocation,
        refreshData: () => loadAll(true),
        reducedMotion,
        toggleReducedMotion,
        airaOpen,
        setAiraOpen
      }}
    >
      {children}
    </AirAwareContext.Provider>
  );
}

export function useAirAware() {
  const ctx = useContext(AirAwareContext);
  if (!ctx) throw new Error('useAirAware must be used within AirAwareProvider');
  return ctx;
}
