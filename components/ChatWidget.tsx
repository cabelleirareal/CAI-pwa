import React, { useState, useRef, useEffect, useCallback } from 'react';
import { streamChatResponse, resetChat } from '../services/googleAIService';
import { supabase } from '../src/lib/supabase';

interface Message {
  id?: string;
  sender: 'user' | 'bot';
  text: string;
}

const WELCOME: Message = {
  sender: 'bot',
  text: 'Olá! Sou a Cabelleira.IA. Posso te ajudar com colorimetria, fórmulas ou dicas para o salão?',
};

const ChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const chatBodyRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  /* ── Scroll to bottom on new messages ── */
  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  /* ── Create / load chat session when opening ── */
  useEffect(() => {
    if (!isOpen || sessionId) return;

    const initSession = async () => {
      resetChat();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Create new session
      const { data, error } = await supabase
        .from('chat_sessions')
        .insert({ user_id: user.id })
        .select()
        .single();

      if (!error && data) {
        setSessionId(data.id);
      }
    };

    initSession();
  }, [isOpen, sessionId]);

  /* ── Click outside to close ── */
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (
        isOpen &&
        chatContainerRef.current &&
        !chatContainerRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  /* ── Save message to Supabase ── */
  const persistMessage = useCallback(async (role: 'user' | 'assistant', content: string) => {
    if (!sessionId) return;
    await supabase.from('chat_messages').insert({
      session_id: sessionId,
      role,
      content,
    });
  }, [sessionId]);

  /* ── Send message ── */
  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    // Persist user message
    persistMessage('user', currentInput);

    let botResponse = '';
    setMessages(prev => [...prev, { sender: 'bot', text: '' }]);

    try {
      const stream = await streamChatResponse(currentInput);
      for await (const chunk of stream) {
        botResponse += chunk.text;
        setMessages(prev => {
          const msgs = [...prev];
          msgs[msgs.length - 1] = { sender: 'bot', text: botResponse };
          return msgs;
        });
      }
      // Persist bot response
      persistMessage('assistant', botResponse);
    } catch (error) {
      console.error('Chat stream error:', error);
      const errMsg = 'Desculpe, tive um problema técnico. Pode tentar de novo?';
      setMessages(prev => {
        const msgs = [...prev];
        msgs[msgs.length - 1] = { sender: 'bot', text: errMsg };
        return msgs;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFabClick = () => {
    if (isOpen) {
      handleSend();
    } else {
      setIsOpen(true);
    }
  };

  return (
    <>
      {/* FAB */}
      <button
        ref={buttonRef}
        onClick={handleFabClick}
        className="fixed bottom-6 right-6 h-14 w-14 md:h-16 md:w-16 rounded-full z-[45] flex items-center justify-center
          btn-primary-glass shadow-[0_6px_24px_rgba(124,58,237,0.5)]
          hover:shadow-[0_10px_35px_rgba(124,58,237,0.7)]"
      >
        <div className={`transition-transform duration-300 ${isOpen ? 'scale-100' : 'scale-100'}`}>
          {isOpen ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 md:h-7 md:w-7 translate-x-0.5 translate-y-0.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 md:h-7 md:w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          )}
        </div>
      </button>

      {/* Chat window */}
      <div
        ref={chatContainerRef}
        className={`fixed z-40 flex flex-col transition-all duration-300 ease-out
          ${isOpen ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-8 opacity-0 pointer-events-none'}
          bottom-0 right-0 w-full h-[82dvh] rounded-t-[2rem]
          md:bottom-24 md:right-6 md:w-[22rem] md:h-[34rem] md:rounded-[2rem] md:origin-bottom-right
          glass-panel`}
      >
        {/* Top shine */}
        <div className="absolute top-0 left-0 right-0 h-px rounded-t-[2rem] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        {/* Header */}
        <header className="px-5 py-4 rounded-t-[2rem] flex items-center gap-3 border-b border-white/08">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-purple to-brand-pink flex items-center justify-center shadow-lg shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-white text-base leading-tight">Cabelleira.IA</h3>
            <p className="text-xs text-white/45 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block" />
              Online
            </p>
          </div>
        </header>

        {/* Messages */}
        <div ref={chatBodyRef} className="flex-1 p-4 overflow-y-auto scrollbar-hide space-y-3" translate="no">
          {messages.map((msg, i) => (
            <div key={i} className={`flex w-full ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.sender === 'bot' && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-purple to-brand-pink shrink-0 mr-2 flex items-center justify-center text-white text-[10px] font-bold shadow-sm mt-0.5">
                  AI
                </div>
              )}
              <div className={`max-w-[80%] px-4 py-2.5 text-sm leading-relaxed rounded-2xl ${
                msg.sender === 'user'
                  ? 'bg-gradient-to-br from-brand-purple/80 to-brand-pink/80 text-white rounded-tr-sm border border-white/10 shadow-md'
                  : 'glass text-white/88 rounded-tl-sm'
              }`}>
                {msg.text || (isLoading && msg.sender === 'bot' ? (
                  <div className="flex space-x-1 h-4 items-center">
                    <div className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" />
                    <div className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce delay-75" />
                    <div className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce delay-150" />
                  </div>
                ) : '')}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="p-3 border-t border-white/08 md:rounded-b-[2rem]">
          <div className="flex items-center input-glass rounded-full px-3 py-1 gap-2">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !isLoading && handleSend()}
              className="flex-1 p-2 bg-transparent focus:outline-none text-sm text-white placeholder-white/30"
              placeholder="Digite sua dúvida..."
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="p-2 btn-glass rounded-full disabled:opacity-40 hidden md:flex"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transform rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <p className="text-center text-[9px] text-white/20 mt-1.5 pb-safe">Powered by Google Gemini</p>
        </div>
      </div>
    </>
  );
};

export default ChatWidget;
