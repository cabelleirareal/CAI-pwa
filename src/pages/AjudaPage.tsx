import React, { useState, useRef, useEffect, useCallback } from 'react';
import Header from '../../components/Header';
import BottomNav from '../../components/BottomNav';
import { streamChatResponse, resetChat } from '../../services/googleAIService';
import { supabase } from '../lib/supabase';

interface Message {
  id?: string;
  sender: 'user' | 'bot';
  text: string;
}

const WELCOME: Message = {
  sender: 'bot',
  text: 'Olá! Sou a Cabelleira.IA. Posso te ajudar com colorimetria, fórmulas ou dicas para o salão? 💇‍♀️',
};

const AjudaPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showContact, setShowContact] = useState(false);

  const chatBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const initSession = async () => {
      resetChat();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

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
  }, []);

  const persistMessage = useCallback(async (role: 'user' | 'assistant', content: string) => {
    if (!sessionId) return;
    await supabase.from('chat_messages').insert({
      session_id: sessionId,
      role,
      content,
    });
  }, [sessionId]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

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

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Header />

      <main className="flex-1 overflow-y-auto flex flex-col mt-16 mb-20 md:mb-0">
        <div className="container mx-auto px-4 py-6 flex-1 flex flex-col">
          {/* Chat area */}
          <div className="flex-1 flex flex-col">
            <h1 className="text-2xl font-bold text-white mb-6">Central de Ajuda</h1>

            <div className="flex-1 glass-panel rounded-2xl p-4 mb-4 flex flex-col">
              {/* Messages */}
              <div ref={chatBodyRef} className="flex-1 overflow-y-auto space-y-3 mb-4 scrollbar-hide" translate="no">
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
                  className="p-2 btn-glass rounded-full disabled:opacity-40 flex"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transform rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
              <p className="text-center text-[9px] text-white/20 mt-2">Powered by Google Gemini</p>
            </div>

            {/* Contact section toggle */}
            <button
              onClick={() => setShowContact(!showContact)}
              className="text-center text-sm text-brand-accent hover:text-brand-accent/80 transition-colors py-2"
            >
              {showContact ? '← Voltar ao chat' : 'Precisa de suporte direto? →'}
            </button>

            {/* Contact info */}
            {showContact && (
              <div className="glass-panel rounded-2xl p-6 text-center space-y-4">
                <h2 className="text-lg font-bold text-white">Entre em contato</h2>
                <p className="text-white/70 text-sm">
                  Se precisar de ajuda direta ou tiver problemas técnicos, fale conosco pelo WhatsApp.
                </p>

                <div className="space-y-2 text-sm">
                  <p className="text-white/60">📞 Atendimento: Segunda a Sexta, 9h às 18h (Brasília)</p>
                  <p className="text-white/60">Sábados, 10h às 14h</p>
                </div>

                <a
                  href="https://wa.me/5585987654321?text=Olá! Preciso de ajuda com a Cabelleira.IA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block w-full btn-primary-glass rounded-full py-3 font-bold text-white transition-all hover:scale-105"
                >
                  💬 Abrir WhatsApp
                </a>
              </div>
            )}
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default AjudaPage;
