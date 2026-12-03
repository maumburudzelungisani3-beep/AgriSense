import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

export interface Farm {
  id: string;
  name: string;
  registration_number?: string;
  province: string;
  district: string;
  ward?: string;
  address?: string;
  latitude: number;
  longitude: number;
  total_area_hectares: number;
  farm_type: string;
  description?: string;
  status?: string;
}

interface FarmContextType {
  farms: Farm[];
  currentFarm: Farm | null;
  setCurrentFarm: (farm: Farm) => void;
  loading: boolean;
  refreshFarms: (selectFarmId?: string) => Promise<void>;
}

const FarmContext = createContext<FarmContextType | undefined>(undefined);

export const FarmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [currentFarm, setCurrentFarm] = useState<Farm | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchFarms = async (selectFarmId?: string) => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.get('/farms');
      if (res.data?.success) {
        const list: Farm[] = res.data.farms || [];
        setFarms(list);
        if (list.length > 0) {
          const targetId = selectFarmId || localStorage.getItem('agrisense_selected_farm_id');
          const matched = list.find((f: Farm) => f.id === targetId);
          const selected = matched || list[0];
          setCurrentFarm(selected);
          localStorage.setItem('agrisense_selected_farm_id', selected.id);
        } else {
          setCurrentFarm(null);
          localStorage.removeItem('agrisense_selected_farm_id');
        }
      }
    } catch (err) {
      console.warn('Could not fetch farms (offline or error):', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setFarms([]);
      setCurrentFarm(null);
      return;
    }
    fetchFarms();
  }, [user]);

  const handleSetCurrentFarm = (farm: Farm) => {
    setCurrentFarm(farm);
    localStorage.setItem('agrisense_selected_farm_id', farm.id);
  };

  return (
    <FarmContext.Provider value={{
      farms,
      currentFarm,
      setCurrentFarm: handleSetCurrentFarm,
      loading,
      refreshFarms: fetchFarms
    }}>
      {children}
    </FarmContext.Provider>
  );
};

export const useFarm = () => {
  const context = useContext(FarmContext);
  if (!context) throw new Error('useFarm must be used within a FarmProvider');
  return context;
};
