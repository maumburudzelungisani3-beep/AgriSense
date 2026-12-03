import React, { createContext, useContext, useState } from 'react';

interface PrivacyShieldContextType {
  isShieldActive: boolean;
  toggleShield: () => void;
  maskValue: (value: string | number) => string;
}

const PrivacyShieldContext = createContext<PrivacyShieldContextType | undefined>(undefined);

export const PrivacyShieldProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isShieldActive, setIsShieldActive] = useState<boolean>(
    localStorage.getItem('agrisense_privacy_shield') === 'true'
  );

  const toggleShield = () => {
    setIsShieldActive(prev => {
      const next = !prev;
      localStorage.setItem('agrisense_privacy_shield', String(next));
      return next;
    });
  };

  const maskValue = (value: string | number): string => {
    if (isShieldActive) {
      return '••••••';
    }
    return String(value);
  };

  return (
    <PrivacyShieldContext.Provider value={{ isShieldActive, toggleShield, maskValue }}>
      {children}
    </PrivacyShieldContext.Provider>
  );
};

export const usePrivacyShield = () => {
  const context = useContext(PrivacyShieldContext);
  if (!context) throw new Error('usePrivacyShield must be used within a PrivacyShieldProvider');
  return context;
};
