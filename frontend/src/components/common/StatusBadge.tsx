import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const s = (status || '').toLowerCase();

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';

  if (['healthy', 'active', 'completed', 'paid', 'delivered', 'exceptional', 'good'].includes(s)) {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['growing', 'in_progress', 'planted', 'moderate_stress'].includes(s)) {
    colorClasses = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (['pending', 'suspected', 'needs_service', 'open'].includes(s)) {
    colorClasses = 'bg-blue-50 text-blue-700 border-blue-200';
  } else if (['urgent', 'high', 'failed', 'unpaid', 'severe_stress', 'critical', 'sick'].includes(s)) {
    colorClasses = 'bg-rose-50 text-rose-700 border-rose-200';
  }

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm';

  return (
    <span className={`inline-flex items-center font-medium rounded-full border ${sizeClasses} ${colorClasses}`}>
      <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-current opacity-70"></span>
      {(status || 'unknown').replace(/_/g, ' ')}
    </span>
  );
};
