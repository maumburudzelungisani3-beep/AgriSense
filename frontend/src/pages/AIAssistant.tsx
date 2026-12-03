import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Volume2, 
  Layers, 
  DollarSign, 
  Sprout, 
  User as UserIcon, 
  HelpCircle 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { VoiceMic, speakText } from '../components/common/VoiceMic';

interface ChatMessage {
  id?: string;
  sender_type: 'user' | 'assistant';
  content: string;
  retrieved_farm_data?: any;
}

export const AIAssistant: React.FC = () => {
  const { currentFarm } = useFarm();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sampleQuestions = [
    'How much fertiliser did I use last season?',
    'Which crop generated the highest profit?',
    'Which parcel had the highest production?',
    'What should I plant next season?',
    'How much money did I spend on labour?'
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!currentFarm) return;

    // Reset active conversation when switching farms
    setConversationId(null);

    // Initialize with welcoming message
    setMessages([
      {
        sender_type: 'assistant',
        content: `Greetings! I am AgriSense AI, your digital farm manager and senior agricultural advisor. I am connected directly to the real verified records for **${currentFarm.name}**.\n\nYou can ask me about input applications, parcel yields, financial margins, disease control, or speak your question using the microphone.`
      }
    ]);
  }, [currentFarm]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || !currentFarm) return;

    const userMsg: ChatMessage = { sender_type: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const res = await api.post('/ai/message', {
        farm_id: currentFarm.id,
        conversation_id: conversationId,
        message: text
      });

      if (res.data?.success) {
        if (!conversationId) setConversationId(res.data.conversationId);
        const assistantMsg: ChatMessage = {
          sender_type: 'assistant',
          content: res.data.message.content,
          retrieved_farm_data: res.data.retrievedFarmData
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          sender_type: 'assistant',
          content: '⚠️ Unable to connect to the agricultural intelligence advisor. Please verify network connectivity.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceTranscript = (transcript: string) => {
    setInputText(transcript);
    handleSendMessage(transcript);
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
      {/* Chat Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-forest-600 text-white flex items-center justify-center shadow-md shadow-forest-900/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="font-extrabold text-sm text-slate-800">
                DeepSeek Farm Advisor
              </h2>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                Database-Grounded
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Grounded in {currentFarm.name} operational ledgers
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 hidden sm:inline">Voice Assistant Enabled</span>
          <VoiceMic onTranscript={handleVoiceTranscript} />
        </div>
      </div>

      {/* Messages List Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex items-start space-x-3 ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender_type === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-forest-600 text-white flex items-center justify-center flex-shrink-0 mt-1 shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-2xl rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                msg.sender_type === 'user'
                  ? 'bg-forest-600 text-white rounded-tr-none'
                  : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-none shadow-sm'
              }`}
            >
              <div className="whitespace-pre-line">{msg.content}</div>

              {msg.sender_type === 'assistant' && (
                <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Verified with actual PostgreSQL database records</span>
                  <button
                    onClick={() => speakText(msg.content)}
                    className="p-1 hover:text-forest-700 transition-colors"
                    title="Speak response aloud"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {msg.sender_type === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center flex-shrink-0 mt-1 shadow-sm">
                <UserIcon className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-xs text-slate-400 p-2">
            <Sparkles className="w-4 h-4 text-forest-600 animate-spin" />
            <span>Consulting agronomic database and synthesizing facts...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Sample Quick Questions Chips */}
      <div className="px-4 py-2 bg-slate-50/60 border-t border-slate-100 flex items-center space-x-2 overflow-x-auto text-xs">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex-shrink-0">
          Try asking:
        </span>
        {sampleQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(q)}
            className="px-3 py-1.5 rounded-full bg-white hover:bg-forest-50 hover:text-forest-800 border border-slate-200 text-slate-600 font-medium whitespace-nowrap transition-colors flex-shrink-0 text-[11px]"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form Bar */}
      <div className="p-3 sm:p-4 border-t border-slate-100 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            placeholder="Ask anything about your crops, fertilizer, profits, or speak using the mic..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-forest-500 outline-none"
          />

          <VoiceMic onTranscript={handleVoiceTranscript} />

          <button
            type="submit"
            disabled={!inputText.trim() || loading}
            className="p-3 rounded-2xl bg-forest-600 hover:bg-forest-700 text-white font-bold transition-all disabled:opacity-40 shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
