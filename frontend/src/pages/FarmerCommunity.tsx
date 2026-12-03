import React, { useState, useEffect } from 'react';
import { 
  MessagesSquare, 
  Plus, 
  ThumbsUp, 
  MessageCircle, 
  Share2, 
  User, 
  Calendar 
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export const FarmerCommunity: React.FC = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    category: 'Crop Production',
    content: '',
    tags: 'maize, varieties, agronomy'
  });

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/community/posts');
      if (res.data?.success) {
        setPosts(res.data.posts);
      }
    } catch (err) {
      console.warn('Community posts load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/community/posts', postForm);
      if (res.data?.success) {
        setShowAddModal(false);
        setPostForm({ title: '', category: 'Crop Production', content: '', tags: '' });
        loadPosts();
      }
    } catch (err: any) {
      alert('Failed to publish post: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <MessagesSquare className="w-4 h-4" />
            <span>Peer Knowledge & Farmer Collaboration</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Zimbabwe Farmer Community
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Share field observations, hybrid cultivar performance, and agronomic insights
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Start Discussion</span>
        </button>
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {posts.map((post) => (
          <div key={post.id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center">
                  {post.author_name ? post.author_name.charAt(0) : 'F'}
                </div>
                <div>
                  <span className="font-bold text-xs text-slate-900 block">{post.author_name}</span>
                  <span className="text-[10px] text-slate-400 capitalize">{post.author_role?.replace('_', ' ')} • {new Date(post.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <span className="text-xs font-bold text-forest-700 bg-forest-50 px-2.5 py-0.5 rounded-full border border-forest-100">
                {post.category}
              </span>
            </div>

            <h3 className="font-extrabold text-base text-slate-800">{post.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{post.content}</p>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center space-x-4">
                <button className="flex items-center space-x-1.5 hover:text-forest-600 font-semibold">
                  <ThumbsUp className="w-4 h-4" />
                  <span>{post.likes_count} Likes</span>
                </button>
                <button className="flex items-center space-x-1.5 hover:text-forest-600 font-semibold">
                  <MessageCircle className="w-4 h-4" />
                  <span>{post.comments_count} Comments</span>
                </button>
              </div>

              <span className="text-[11px] text-slate-400">Tags: {post.tags}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Add Post Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Create Community Discussion</h2>
            <p className="text-xs text-slate-400 mb-4">Share an experience, ask advice or compare crop varieties.</p>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Discussion Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Experiences comparing SC 719 vs Pioneer 30G19 under irrigation"
                  value={postForm.title}
                  onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={postForm.category}
                  onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                >
                  <option value="Crop Production">Crop Production</option>
                  <option value="Livestock & Animal Health">Livestock & Animal Health</option>
                  <option value="Soil & Fertilizer">Soil & Fertilizer</option>
                  <option value="Market & Offtake Prices">Market & Offtake Prices</option>
                  <option value="Machinery & Implement Tips">Machinery & Implement Tips</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Content *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Share details of your field observations, soils, fertilizers used, and results..."
                  value={postForm.content}
                  onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                ></textarea>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Publish Discussion
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
