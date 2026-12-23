import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { apiRequest } from '../api';
import type { UserRole } from '../types';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const RECRUITER_STARTERS = [
  'Who is the top-ranked candidate for Senior Cloud Backend Engineer?',
  'Which candidates have Python and Docker skills?',
  'Compare Ananya Rao and Rohan Mehta side by side.',
  'Which candidates have verification flags needing human review?',
];

const CANDIDATE_STARTERS = [
  'Explain why I received my current matching score.',
  'What are my missing skills and fastest way to close them?',
  'Summarize my resume highlights for a recruiter.',
  'What interview questions should I prepare for?',
];

export default function AiAssistantChat({ role }: { role: UserRole }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        role === 'candidate'
          ? 'Ask me anything about your resume match score, skill gaps, career options, or interview preparation. Every response is grounded strictly in your saved profile and active job data.'
          : 'Ask me about ranked candidates, missing skills, score breakdowns, side-by-side comparisons, or verification flags. All answers cite live platform records only.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const starters = role === 'candidate' ? CANDIDATE_STARTERS : RECRUITER_STARTERS;

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError('');
    const nextHistory: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed, history: messages }),
      });
      setMessages([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-140px)] max-w-4xl flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {role === 'candidate' ? 'AI Career & Resume Coach' : 'AI Recruitment Assistant'}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Grounded strictly in live database records · Respects role permissions · No hallucinated profiles
        </p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              Checking live records and drafting answer…
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 px-6 py-4 dark:border-slate-800">
        <div className="mb-3 flex flex-wrap gap-2">
          {starters.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void sendMessage(s)}
              disabled={loading}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:text-blue-300"
            >
              {s}
            </button>
          ))}
        </div>
        {error && <p className="mb-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about candidate rankings, skill gaps, or score explanations…"
            className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
