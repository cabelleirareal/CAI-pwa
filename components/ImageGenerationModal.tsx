import React, { useState, useCallback } from 'react';
import { generateImage } from '../services/googleAIService';
import { useFreeImageGeneration } from '../src/hooks/useFreeImageGeneration';
import PaywallModal from './PaywallModal';

interface ImageGenerationModalProps {
  onClose: () => void;
}

const aspectRatios = ['1:1', '16:9', '9:16', '4:3', '3:4'];

const ImageGenerationModal: React.FC<ImageGenerationModalProps> = ({ onClose }) => {
  const { canGenerate, remaining, isSubscribed, recordGeneration } = useFreeImageGeneration();
  const [showPaywall, setShowPaywall] = useState(false);
  const [prompt, setPrompt] = useState('Mulher com cabelo longo ondulado, balayage loiro mel, iluminação de estúdio profissional');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [generatedImage, setGeneratedImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = useCallback(async () => {
    if (!canGenerate) { setShowPaywall(true); return; }
    if (!prompt) { setError('Digite uma descrição para gerar a imagem.'); return; }

    setLoading(true);
    setError('');
    setGeneratedImage('');

    try {
      const result = await generateImage(prompt, aspectRatio);
      if (result) {
        setGeneratedImage(result);
        recordGeneration();
      } else {
        setError('A IA não retornou uma imagem. Tente uma descrição diferente.');
      }
    } catch {
      setError('Falha ao gerar imagem. Por favor, tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [canGenerate, prompt, aspectRatio, recordGeneration]);

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-md z-[50] flex items-center justify-center md:p-4">
      <div
        className="glass-panel w-full max-w-5xl flex flex-col overflow-hidden
          h-[100dvh] md:h-[90vh] rounded-none md:rounded-[2rem]
          border-0 md:border md:border-white/12"
      >
        {/* Header */}
        <header className="px-5 py-4 md:px-8 md:py-5 border-b border-white/08 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-base md:text-xl font-extrabold text-white">Estúdio de Criação IA</h2>
            <p className="text-xs text-white/40">Visualize penteados antes de executar</p>
          </div>
          <div className="flex items-center gap-3">
            {!isSubscribed && (
              <span className={`badge-glass text-[10px] md:text-xs px-2.5 py-1 rounded-full font-medium ${remaining === 0 ? 'text-red-400/80' : 'text-white/60'}`}>
                {remaining === 0 ? 'Limite atingido' : `${remaining} geração${remaining !== 1 ? 'ões' : ''} grátis`}
              </span>
            )}
            <button onClick={onClose} className="btn-glass rounded-full p-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        <div className="flex-grow overflow-hidden flex flex-col md:flex-row">
          {/* Left — Controls */}
          <div className="w-full md:w-2/5 p-4 md:p-7 border-b md:border-b-0 md:border-r border-white/08 overflow-y-auto scrollbar-hide shrink-0">
            <div className="space-y-5 pb-24 md:pb-4">
              {/* Prompt */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-2">
                  Descreva o Penteado
                </label>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  className="input-glass w-full p-3 rounded-xl text-sm resize-none"
                  placeholder="Ex: Cabelo longo com mechas, cor chocolate com reflexos dourados..."
                />
              </div>

              {/* Aspect ratio */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-2">
                  Formato da Imagem
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {aspectRatios.map(ar => (
                    <button
                      key={ar}
                      onClick={() => setAspectRatio(ar)}
                      className={`py-2 px-1 text-xs font-medium rounded-xl border transition-all ${
                        aspectRatio === ar
                          ? 'btn-primary-glass border-transparent'
                          : 'btn-glass border-white/10 text-white/60 hover:text-white'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl text-xs border border-red-500/25 bg-red-500/15 text-red-200">
                  ⚠️ {error}
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={loading}
                className="btn-primary-glass w-full py-3.5 rounded-xl text-sm flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    A IA está criando...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Gerar Imagem
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right — Result */}
          <div className="w-full md:w-3/5 p-4 md:p-7 flex items-center justify-center overflow-y-auto">
            <div className="w-full h-full min-h-[250px] rounded-2xl border border-dashed border-white/12 glass flex items-center justify-center overflow-hidden relative">
              {loading && (
                <div className="text-center">
                  <div className="relative w-16 h-16 mb-5 mx-auto">
                    <div className="absolute inset-0 rounded-full bg-brand-pink/20 animate-ping" />
                    <div className="relative w-full h-full rounded-full glass flex items-center justify-center">
                      <svg className="w-7 h-7 text-brand-accent animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-white/45 text-sm font-medium">A IA está pintando sua ideia...</p>
                </div>
              )}

              {generatedImage && !loading && (
                <img
                  src={generatedImage}
                  alt="Penteado Gerado por IA"
                  className="w-full h-full object-contain"
                />
              )}

              {!generatedImage && !loading && (
                <div className="text-center text-white/30 p-8">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-14 w-14 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm font-medium">Sua criação aparecerá aqui</p>
                  <p className="text-xs text-white/20 mt-1">Descreva um penteado e clique em Gerar</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showPaywall && <PaywallModal onClose={() => setShowPaywall(false)} feature="image" />}
    </div>
  );
};

export default ImageGenerationModal;
