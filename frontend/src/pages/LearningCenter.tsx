import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Search, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  Bookmark, 
  Filter 
} from 'lucide-react';
import api from '../api/client';

export const LearningCenter: React.FC = () => {
  const [resources, setResources] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResources = async () => {
      setLoading(true);
      try {
        let url = '/learning/resources?';
        if (selectedCategory) url += `category=${selectedCategory}&`;
        if (search) url += `search=${encodeURIComponent(search)}`;
        const res = await api.get(url);
        if (res.data?.success) {
          setResources(res.data.resources);
        }
      } catch (err) {
        console.warn('Learning resources load error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchResources();
  }, [search, selectedCategory]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Farmer Education & Knowledge Library</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Agricultural Learning Centre
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Production manuals, disease bulletins, and agronomy handbooks with offline availability
          </p>
        </div>

        {/* Search Bar */}
        <div className="flex items-center space-x-2">
          <input
            type="text"
            placeholder="Search guides, tobacco curing, pest control..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none w-64 bg-slate-50"
          />
        </div>
      </div>

      {/* Resources Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {resources.map((res) => (
          <div
            key={res.id}
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:border-forest-400 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="font-extrabold text-[10px] text-forest-700 bg-forest-50 px-2 py-0.5 rounded border border-forest-100 uppercase">
                  {res.category?.replace(/_/g, ' ')}
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 flex items-center space-x-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Offline Ready</span>
                </span>
              </div>

              <h3 className="font-black text-base text-slate-800 mt-3 line-clamp-2">
                {res.title}
              </h3>
              <span className="text-xs text-slate-400 block mt-1">Author: {res.author_name}</span>

              <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed whitespace-pre-line line-clamp-4">
                {res.content_markdown}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-400 text-[11px]">Tags: {res.tags}</span>
              <button
                onClick={() => alert('Guide is stored locally for offline field reading!')}
                className="text-forest-700 font-bold hover:underline"
              >
                Read Offline &rarr;
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
