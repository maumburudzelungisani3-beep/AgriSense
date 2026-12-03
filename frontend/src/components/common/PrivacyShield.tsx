import React from 'react';
import { usePrivacyShield } from '../../context/PrivacyShieldContext';

interface PrivacyShieldProps {
  value: string | number;
  className?: string;
}

export const PrivacyValue: React.FC<PrivacyShieldProps> = ({ value, className = '' }) => {
  const { isShieldActive, maskValue } = usePrivacyShield();

  return (
    <span className={`${className} ${isShieldActive ? 'select-none tracking-widest text-slate-400 font-mono' : ''}`}>
      {maskValue(value)}
    </span>
  );
};
