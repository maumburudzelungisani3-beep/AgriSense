import React from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Plus } from 'lucide-react';

interface NoFarmStateProps {
  title?: string;
  description?: string;
}

export const NoFarmState: React.FC<NoFarmStateProps> = ({
  title = 'No Farm Selected Yet',
  description = 'Register your first farm (or select one from the top switcher) to start recording operations, fields, and analytics.'
}) => {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-xl mx-auto my-8 shadow-sm">
      <div className="w-14 h-14 rounded-2xl bg-forest-50 text-forest-600 flex items-center justify-center mx-auto mb-4">
        <Sprout className="w-7 h-7" />
      </div>
      <h2 className="text-lg font-black text-slate-800">{title}</h2>
      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{description}</p>
      <Link
        to="/farms"
        className="mt-5 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold shadow-sm transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Register Your Farm</span>
      </Link>
    </div>
  );
};
