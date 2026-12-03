import React, { useState, useEffect } from 'react';
import { 
  HelpCircle, 
  Plus, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  User, 
  Send 
} from 'lucide-react';
import api from '../api/client';
import { useFarm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';

export const Consultations: React.FC = () => {
  const { currentFarm } = useFarm();
  const [consultations, setConsultations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');

  const [form, setForm] = useState({
    subject: '',
    category: 'Agronomy',
    urgency: 'medium',
    question_details: ''
  });

  const loadConsultations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/consultations');
      if (res.data?.success) {
        setConsultations(res.data.consultations);
        if (res.data.consultations.length > 0 && !selectedTicket) {
          loadMessages(res.data.consultations[0]);
        }
      }
    } catch (err) {
      console.warn('Consultations load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (ticket: any) => {
    setSelectedTicket(ticket);
    try {
      const res = await api.get(`/consultations/${ticket.id}/messages`);
      if (res.data?.success) {
        setMessages(res.data.messages);
      }
    } catch (err) {
      console.warn('Messages load error:', err);
    }
  };

  useEffect(() => {
    loadConsultations();
  }, []);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/consultations', form);
      if (res.data?.success) {
        setShowAddModal(false);
        setForm({ subject: '', category: 'Agronomy', urgency: 'medium', question_details: '' });
        loadConsultations();
      }
    } catch (err: any) {
      alert('Failed to request consultation: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    try {
      const res = await api.post(`/consultations/${selectedTicket.id}/messages`, {
        message_text: replyText
      });
      if (res.data?.success) {
        setReplyText('');
        loadMessages(selectedTicket);
      }
    } catch (err: any) {
      alert('Failed to send message: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <HelpCircle className="w-4 h-4" />
            <span>Agricultural Extension & Specialist Advisory</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Expert Agronomist Consultations
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Submit questions, upload symptom photographs, and consult certified Agritex extension specialists
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Request Consultation</span>
        </button>
      </div>

      {/* Main Split Layout: Tickets (Left) & Chat (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket List */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 px-2">
            Your Active Inquiries
          </h3>

          <div className="space-y-2">
            {consultations.length === 0 ? (
              <p className="text-xs text-slate-400 p-4 text-center">No consultation tickets opened yet.</p>
            ) : (
              consultations.map((t) => (
                <div
                  key={t.id}
                  onClick={() => loadMessages(t)}
                  className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition-all ${
                    selectedTicket?.id === t.id
                      ? 'bg-forest-50/70 border-forest-300 shadow-sm'
                      : 'bg-slate-50/60 border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-forest-800 text-[11px] bg-white px-2 py-0.5 rounded border border-slate-100">
                      {t.category}
                    </span>
                    <StatusBadge status={t.status} size="sm" />
                  </div>
                  <h4 className="font-black text-slate-800 line-clamp-1">{t.subject}</h4>
                  <p className="text-slate-500 text-[11px] line-clamp-2 mt-1">{t.question_details}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Message Thread (2 Columns) */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between min-h-[460px]">
          {selectedTicket ? (
            <>
              <div>
                <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-800">{selectedTicket.subject}</h3>
                    <span className="text-xs text-slate-400">
                      Category: {selectedTicket.category} • Urgency: {selectedTicket.urgency}
                    </span>
                  </div>
                  <StatusBadge status={selectedTicket.status} size="md" />
                </div>

                {/* Primary Question */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-800 my-4 leading-relaxed">
                  <span className="font-bold text-slate-400 text-[10px] uppercase block mb-1">Farmer's Original Question:</span>
                  {selectedTicket.question_details}
                </div>

                {/* Message replies */}
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div key={m.id} className="p-3.5 rounded-2xl bg-forest-50/60 border border-forest-100 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-forest-900">{m.sender_name}</span>
                        <span className="text-[10px] text-slate-400">{new Date(m.sent_at).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-line">{m.message_text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="mt-4 pt-3 border-t border-slate-100 flex items-center space-x-2">
                <input
                  type="text"
                  placeholder="Type your reply to the extension specialist..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim()}
                  className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              Select a consultation ticket to view expert answers.
            </div>
          )}
        </div>
      </div>

      {/* Add Request Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Request Specialist Advice</h2>
            <p className="text-xs text-slate-400 mb-4">Direct inquiry to government or private agronomists.</p>

            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Inquiry Subject *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Unidentified leaf spotting on lower maize canopy"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="Agronomy">Crop Agronomy</option>
                    <option value="Livestock Health">Veterinary & Livestock</option>
                    <option value="Soil Fertility">Soil Testing & Liming</option>
                    <option value="Pest Control">Pest & Disease Outbreak</option>
                    <option value="Irrigation">Irrigation Scheduling</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Urgency</label>
                  <select
                    value={form.urgency}
                    onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="medium">Medium Urgency</option>
                    <option value="high">High (Active Damage)</option>
                    <option value="urgent">Urgent / Critical</option>
                    <option value="low">Low (General Planning)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Question *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide symptoms, planting date, variety, soil characteristics, and chemicals applied..."
                  value={form.question_details}
                  onChange={(e) => setForm({ ...form, question_details: e.target.value })}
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
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
