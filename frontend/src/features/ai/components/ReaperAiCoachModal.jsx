import React, { useState, useRef, useEffect } from 'react';
import { aiService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/AuthContext';
import { formatNumber } from '../../../utils/formatters';
import {
  Skull,
  Send,
  X,
  Sparkles,
  Loader2,
  Flame
} from 'lucide-react';

export const ReaperAiCoachModal = ({ isOpen, onClose }) => {
  const { rank, level, xp, profile } = useAuthContext();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Mortal. I am the Grim Reaper, Harbinger of Iron. You stand before me at Level ${level} (${rank}). Speak your query regarding biomechanics, programming, plateaus, or the Blood Realm. I brook no excuses.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const chatBottomRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSend = async (textToSend) => {
    const prompt = (textToSend || input).trim();
    if (!prompt || isThinking) return;

    const userMsg = { role: 'user', text: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    try {
      const res = await aiService.askCoach(prompt);
      const replyText =
        res?.data?.reply ||
        res?.reply ||
        'The iron remains unyielding. Focus your mind, brace your core, and execute your sets with absolute discipline.';

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: replyText,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'The ethereal connection flickers. Master your fundamentals under the bar while the crucible stabilizes: depth on squats, pause on bench, brace on deadlifts.',
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const quickPrompts = [
    'Critique my squat depth & bracing',
    'How do I break through a bench plateau?',
    'Explain the 7 Blood Ascendance Tiers',
    'How does the 10 XP daily cap work?',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#0B0B0B] border-2 border-[#E10600]/60 rounded-3xl shadow-2xl shadow-red-950/50 flex flex-col h-[88vh] sm:h-[650px] max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="p-3.5 sm:p-5 bg-gradient-to-r from-red-950/40 via-[#1F1F1F] to-[#0B0B0B] border-b border-[#333333] flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-black border border-[#E10600] flex items-center justify-center shadow-lg shadow-red-950/60 shrink-0">
              <Skull className="w-4 h-4 sm:w-5 sm:h-5 text-[#E10600]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h3 className="font-brand font-black text-white text-sm sm:text-base tracking-wider uppercase truncate">
                  Reaper AI Coach
                </h3>
                <span className="text-[9px] sm:text-[10px] font-mono px-1.5 sm:px-2 py-0.5 rounded bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/40 font-bold uppercase shrink-0">
                  AI Head Coach
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-[#A3A3A3] font-mono truncate">
                Level {level || 1} {rank || 'Trainee'} • {profile?.isXpMaxed ? 'Blood Ascendant' : `${formatNumber(xp)} / 7,440 XP`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Reaper AI modal"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1F1F1F] hover:bg-[#2E2E2E] border border-[#333333] text-[#A3A3A3] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto scroll-touch p-3.5 sm:p-4 space-y-3.5 sm:space-y-4 font-sans text-xs sm:text-sm">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-2.5 sm:gap-3 ${
                m.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-red-950/60 border border-[#E10600]/60 flex items-center justify-center shrink-0 mt-1">
                  <Flame className="w-4 h-4 text-[#E10600]" />
                </div>
              )}
              <div
                className={`max-w-[88%] sm:max-w-[85%] rounded-2xl p-3.5 sm:p-4 leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#E10600] text-white font-medium rounded-tr-none'
                    : 'bg-[#1F1F1F] text-zinc-200 border border-[#333333] rounded-tl-none prose prose-invert prose-sm max-w-none'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {isThinking && (
            <div className="flex gap-3 items-center text-xs text-[#A3A3A3] font-mono pl-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#E10600]" />
              The Harbinger consults the iron crucible...
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-3 sm:px-4 py-2 bg-[#141414] border-t border-[#222222] flex gap-2 overflow-x-auto scroll-touch no-scrollbar shrink-0">
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(q)}
              disabled={isThinking}
              className="min-h-[38px] text-[11px] font-mono px-3.5 py-1.5 rounded-lg bg-[#1F1F1F] hover:bg-[#2A2A2A] text-zinc-300 border border-[#333333] whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
            >
              <Sparkles className="w-3 h-3 text-[#E10600]" />
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-[#0B0B0B] border-t border-[#333333] shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom,8px))]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask the Grim Reaper for form cues, routine advice, or recovery..."
              disabled={isThinking}
              className="flex-1 min-h-[44px] bg-[#1F1F1F] border border-[#333333] focus:border-[#E10600] rounded-xl px-3.5 sm:px-4 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              aria-label="Send message to Reaper AI"
              disabled={!input.trim() || isThinking}
              className="min-h-[44px] min-w-[44px] px-4 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] disabled:opacity-40 text-white font-bold transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
