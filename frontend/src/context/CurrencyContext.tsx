import React, { createContext, useContext, useState } from 'react';

type CurrencyType = 'USD' | 'ZiG';

interface CurrencyContextType {
  currency: CurrencyType;
  exchangeRateUSDToZiG: number;
  toggleCurrency: () => void;
  setCurrency: (c: CurrencyType) => void;
  formatMoney: (amountInUSD: number | string | undefined | null) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrency] = useState<CurrencyType>(
    (localStorage.getItem('agrisense_currency') as CurrencyType) || 'USD'
  );
  const exchangeRateUSDToZiG = 28.50;

  const toggleCurrency = () => {
    const next = currency === 'USD' ? 'ZiG' : 'USD';
    setCurrency(next);
    localStorage.setItem('agrisense_currency', next);
  };

  const handleSetCurrency = (c: CurrencyType) => {
    setCurrency(c);
    localStorage.setItem('agrisense_currency', c);
  };

  const formatMoney = (amountInUSD: number | string | undefined | null): string => {
    const numeric = typeof amountInUSD === 'string' ? Number(amountInUSD) : amountInUSD;
    if (numeric === undefined || numeric === null || Number.isNaN(numeric)) {
      return currency === 'USD' ? '$0.00' : 'ZiG 0.00';
    }

    if (currency === 'ZiG') {
      const converted = numeric * exchangeRateUSDToZiG;
      return `ZiG ${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    return `$${numeric.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <CurrencyContext.Provider value={{
      currency,
      exchangeRateUSDToZiG,
      toggleCurrency,
      setCurrency: handleSetCurrency,
      formatMoney
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within a CurrencyProvider');
  return context;
};
