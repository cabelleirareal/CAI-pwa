import React, { useState, useCallback, useRef, useEffect } from 'react';
import { getTechnicalPlanFromImages, generateHairPreview } from '../services/googleAIService';
import { supabase } from '../src/lib/supabase';
import { useFreeUsage } from '../src/hooks/useFreeUsage';
import { useJobPolling } from '../src/hooks/useJobPolling';
import { dispatchTechnicalPlanJob } from '../services/diagnosisQueueService';
import PaywallModal from './PaywallModal';

interface ImageSource {
  data: string;
  mimeType: string;
  preview: string;
}

interface CameraModalProps {
  onCapture: (img: ImageSource) => void;
  onClose: () => void;
}

const fileToImageSource = (file: File): Promise<ImageSource> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve({
        data: result.split(',')[1],
        mimeType: result.split(';')[0].split(':')[1],
        preview: result,
      });
    };
    reader.onerror = reject;
  });

/* ── Camera Modal ── */
const CameraModal: React.FC<CameraModalProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(s => { stream = s; if (videoRef.current) videoRef.current.srcObject = s; })
      .catch(() => { alert('Não foi possível acessar a câmera.'); onClose(); });
    return () => stream?.getTracks().forEach(t => t.stop());
  }, [onClose]);

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const v = videoRef.current;
    const c = canvasRef.current;
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d')?.drawImage(v, 0, 0);
    const dataUrl = c.toDataURL('image/jpeg');
    onCapture({ data: dataUrl.split(',')[1], mimeType: 'image/jpeg', preview: dataUrl });
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
      <div className="glass-panel rounded-3xl p-6 w-full max-w-lg flex flex-col items-center">
        <h3 className="text-base font-bold text-white mb-4">Capturar Foto</h3>
        <div className="rounded-2xl overflow-hidden w-full bg-black/50 mb-5">
          <video ref={videoRef} autoPlay playsInline className="w-full h-60 object-cover" />
        </div>
        <canvas ref={canvasRef} className="hidden" />
        <div className="flex gap-3 w-full">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-semibold btn-glass">Cancelar</button>
          <button onClick={handleCapture} className="flex-1 py-3 rounded-xl text-sm font-semibold btn-primary-glass">Capturar</button>
        </div>
      </div>
    </div>
  );
};

/* ── Image Input ── */
interface ImageInputProps {
  title: string;
  onImageSelected: (src: ImageSource | null) => void;
  selectedImagePreview: string | null;
}

const ImageInput: React.FC<ImageInputProps> = ({ title, onImageSelected, selectedImagePreview }) => {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try { onImageSelected(await fileToImageSource(file)); }
      catch { alert('Falha ao ler arquivo.'); }
    }
  };

  return (
    <div className="group">
      <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-2" translate="no">{title}</label>
      <div className={`rounded-2xl h-44 md:h-56 transition-all duration-300 relative overflow-hidden ${
        selectedImagePreview
          ? 'border border-brand-purple/40'
          : 'glass border-dashed border border-white/12 hover:border-brand-purple/40'
      }`}>
        {selectedImagePreview ? (
          <div className="relative w-full h-full group/img">
            <img src={selectedImagePreview} alt="Preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
              <button
                onClick={() => onImageSelected(null)}
                className="glass rounded-full p-2 text-white hover:bg-red-500/60 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center">
            <div className="glass rounded-full p-3 mb-3 text-white/40 group-hover:text-brand-accent transition-colors group-hover:scale-110 duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-xs text-white/35 mb-3">Arraste ou escolha uma opção</p>
            <div className="flex gap-2">
              <button onClick={() => fileInputRef.current?.click()} className="btn-glass text-xs px-4 py-2 rounded-xl">Upload</button>
              <button onClick={() => setIsCameraOpen(true)} className="btn-glass text-xs px-4 py-2 rounded-xl">Câmera</button>
            </div>
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
          </div>
        )}
      </div>
      {isCameraOpen && (
        <CameraModal
          onCapture={src => { onImageSelected(src); setIsCameraOpen(false); }}
          onClose={() => setIsCameraOpen(false)}
        />
      )}
    </div>
  );
};

/* ── Preview Modal ── */
const PreviewModal: React.FC<{ content: string; onClose: () => void }> = ({ content, onClose }) => {
  const isImage = content.startsWith('data:image') || content.startsWith('blob:') || content.startsWith('http');
  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="relative max-w-2xl w-full" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute -top-10 right-0 text-white/60 hover:text-white transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        {isImage ? (
          <img src={content} alt="Resultado Previsto" className="w-full h-auto rounded-2xl shadow-2xl border border-white/10" />
        ) : (
          <div className="glass-panel rounded-2xl p-7 border border-white/12 max-h-[70vh] overflow-y-auto scrollbar-hide">
            <h3 className="text-base font-bold text-brand-accent mb-4" translate="no">Visualização do Resultado</h3>
            <p className="text-white/85 text-sm leading-relaxed">{content}</p>
            <p className="mt-5 text-xs text-white/35 italic" translate="no">ℹ️ Descrição visual gerada por IA com base no plano técnico</p>
          </div>
        )}
        <div className="mt-4 text-center" translate="no">
          <span className="inline-block glass px-5 py-2 rounded-full text-white/80 text-sm border border-white/15">
            ✨ Resultado Gerado por IA
          </span>
        </div>
      </div>
    </div>
  );
};

const formatQueuedResult = (result: Record<string, unknown> | null): string => {
  if (!result) return '';

  const rawText =
    (typeof result.text === 'string' && result.text) ||
    (typeof result.analysis_result === 'string' && result.analysis_result) ||
    (typeof result.result === 'string' && result.result) ||
    '';

  if (rawText) return rawText;

  const analysis = typeof result.analysis === 'string' ? result.analysis : '';
  const recommendations = Array.isArray(result.recommendations)
    ? result.recommendations.filter((item): item is string => typeof item === 'string')
    : [];
  const formulaSuggestion = typeof result.formula_suggestion === 'string'
    ? result.formula_suggestion
    : typeof result.formula_text === 'string'
      ? result.formula_text
      : '';
  const confidence = typeof result.confidence === 'number' ? `${Math.round(result.confidence * 100)}%` : '';

  return [
    '### 1. DIAGNÓSTICO',
    analysis ? `**CABELO ATUAL:** ${analysis}` : '**CABELO ATUAL:** Resultado gerado em fila assíncrona.',
    '',
    '### 2. PLANO DE AÇÃO',
    recommendations.length > 0
      ? recommendations.map(item => `- ${item}`).join('\n')
      : '- Plano concluído pela fila assíncrona.',
    '',
    '### 3. FÓRMULAS SUGERIDAS',
    formulaSuggestion ? `- ${formulaSuggestion}` : '- Fórmula processada pelo worker.',
    '',
    '### 4. DICA DE CUIDADOS',
    confidence ? `- Confiança do processamento: ${confidence}.` : '- Cuidados básicos conforme o resultado técnico.',
  ].join('\n');
};

/* ── Main Modal ── */
interface ImageAnalysisModalProps {
  onClose: () => void;
  onComplete?: () => void;
}

const ImageAnalysisModal: React.FC<ImageAnalysisModalProps> = ({ onClose, onComplete }) => {
  const { canGenerate, remaining, isSubscribed } = useFreeUsage();
  const [showPaywall, setShowPaywall] = useState(false);
  const [currentHair, setCurrentHair] = useState<ImageSource | null>(null);
  const [referenceHair, setReferenceHair] = useState<ImageSource | null>(null);
  const [observations, setObservations] = useState('');
  const [analysisResult, setAnalysisResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const savedJobIdRef = useRef<string | null>(null);
  const requestObservationsRef = useRef('');

  const persistTechnicalPlanResult = useCallback(async (resultText: string) => {
    setAnalysisResult(resultText);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return;
    }

    const resultSize = new Blob([resultText]).size;
    if (resultSize > 1_000_000) {
      throw new Error('Resultado muito grande. Tente novamente.');
    }

    const { data: diagnosisData, error: dErr } = await supabase
      .from('diagnoses')
      .insert({ user_id: user.id, analysis_result: resultText, hair_history: requestObservationsRef.current })
      .select();

    if (dErr) throw dErr;
    if (!diagnosisData || diagnosisData.length === 0) {
      throw new Error('Falha ao salvar diagnóstico.');
    }

    const formulaMatch = resultText.match(/### 3\. Fórmulas Sugeridas([\s\S]*?)(?=###|$)/);
    const formulaText = formulaMatch ? formulaMatch[1].trim() : 'Fórmula não encontrada.';

    await supabase.from('formulas').insert({
      user_id: user.id,
      diagnosis_id: diagnosisData[0].id,
      formula_text: formulaText,
    });

    onComplete?.();
  }, [onComplete]);

  const handleQueuedJobComplete = useCallback(async (job: { id: string; result: Record<string, unknown> | null }) => {
    if (savedJobIdRef.current === job.id) return;
    savedJobIdRef.current = job.id;

    try {
      const resultText = formatQueuedResult(job.result);
      if (!resultText) {
        throw new Error('Resultado do job assíncrono vazio.');
      }

      await persistTechnicalPlanResult(resultText);
    } finally {
      setLoading(false);
      setJobId(null);
    }
  }, [persistTechnicalPlanResult]);

  const runLegacyAnalysis = useCallback(async () => {
    setLoading(true);
    setError('');
    setAnalysisResult('');

    try {
      const result = await getTechnicalPlanFromImages(
        [
          { data: currentHair!.data, mimeType: currentHair!.mimeType },
          { data: referenceHair!.data, mimeType: referenceHair!.mimeType },
        ],
        observations,
      );
      await persistTechnicalPlanResult(result);
    } catch (err) {
      console.error(err);
      const errMessage = err instanceof Error
        ? err.message
        : (err as { message?: string })?.message ?? '';
      if (errMessage.toLowerCase().includes('limit')) {
        setShowPaywall(true);
      } else {
        setError('Falha ao gerar o plano técnico. Por favor, tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  }, [currentHair, referenceHair, observations, persistTechnicalPlanResult]);

  const handleQueuedJobError = useCallback((error: Error) => {
    console.warn('Fila assíncrona falhou, usando caminho legado.', error);
    setJobId(null);
    void runLegacyAnalysis();
  }, [runLegacyAnalysis]);

  useJobPolling({
    jobId,
    enabled: !!jobId,
    onComplete: handleQueuedJobComplete,
    onError: handleQueuedJobError,
  });

  const handleAnalyze = useCallback(async () => {
    if (!canGenerate) { setShowPaywall(true); return; }
    if (!currentHair || !referenceHair) {
      setError('Por favor, forneça as duas imagens para análise.');
      return;
    }

    setLoading(true);
    setError('');
    setAnalysisResult('');
    setPreviewImage(null);
    setPreviewError('');
    setJobId(null);
    savedJobIdRef.current = null;
    requestObservationsRef.current = observations;

    try {
      const job = await dispatchTechnicalPlanJob({
        currentHair: { data: currentHair.data, mimeType: currentHair.mimeType },
        referenceHair: { data: referenceHair.data, mimeType: referenceHair.mimeType },
        observations,
      });
      setJobId(job);
    } catch (err) {
      console.warn('Fila assíncrona indisponível, usando caminho legado.', err);
      const errMessage = err instanceof Error
        ? err.message
        : (err as { message?: string })?.message ?? '';

      if (errMessage.toLowerCase().includes('limit')) {
        setShowPaywall(true);
        setLoading(false);
        return;
      }

      await runLegacyAnalysis();
    }
  }, [canGenerate, currentHair, referenceHair, observations, runLegacyAnalysis]);

  const handleGeneratePreview = useCallback(async () => {
    if (!currentHair || !analysisResult) return;
    setIsPreviewLoading(true);
    setPreviewError('');
    setPreviewImage(null);
    try {
      const prompt = `Usando a imagem como base, aplique a transformação capilar descrita neste plano técnico. Mantenha as características faciais e fundo, alterando apenas o cabelo. Resultado realista. Plano: "${analysisResult}"`;
      const result = await generateHairPreview(currentHair, prompt);
      if (result) setPreviewImage(result);
      else setPreviewError('A IA não conseguiu gerar a pré-visualização. Tente novamente.');
    } catch {
      setPreviewError('Erro ao gerar pré-visualização. Tente novamente.');
    } finally {
      setIsPreviewLoading(false);
    }
  }, [currentHair, analysisResult]);

  const showResults = loading || !!analysisResult;

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-md z-[50] flex items-center justify-center md:p-4">
      <div
        className="glass-panel w-full max-w-6xl flex flex-col overflow-hidden
          h-[100dvh] md:h-[90vh] rounded-none md:rounded-[2rem]
          border-0 md:border md:border-white/12"
      >
        {/* Header */}
        <header className="px-5 py-4 md:px-8 md:py-5 border-b border-white/08 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-base md:text-xl font-extrabold text-white">Diagnóstico Inteligente</h2>
            <p className="text-xs text-white/40">Plano técnico perfeito em segundos</p>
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
          {/* Left — Inputs */}
          <div className={`w-full p-4 md:p-7 overflow-y-auto scrollbar-hide transition-all duration-300 ${
            showResults ? 'md:w-2/5 border-b md:border-b-0 md:border-r border-white/08' : 'md:w-full'
          }`}>
            <div className="space-y-5 pb-24 md:pb-4">
              <ImageInput title="1. Cabelo Atual" onImageSelected={setCurrentHair} selectedImagePreview={currentHair?.preview || null} />
              <ImageInput title="2. Objetivo (Referência)" onImageSelected={setReferenceHair} selectedImagePreview={referenceHair?.preview || null} />

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-2">Observações Extras</label>
                <textarea
                  rows={3}
                  value={observations}
                  onChange={e => setObservations(e.target.value)}
                  className="input-glass w-full p-3 rounded-xl text-sm resize-none"
                  placeholder="Ex: alergia a amônia, pontas porosas..."
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl text-xs border border-red-500/25 bg-red-500/15 text-red-200">
                  ⚠️ {error}
                </div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={loading || !currentHair || !referenceHair}
                className="btn-primary-glass w-full py-3.5 rounded-xl text-sm flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Analisando Imagens...
                  </>
                ) : (
                  'Gerar Plano Técnico'
                )}
              </button>
            </div>
          </div>

          {/* Right — Results */}
          {showResults && (
            <div className="w-full md:w-3/5 p-4 md:p-7 flex flex-col overflow-hidden">
              <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/08 shrink-0">
                <h3 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
                  <span className="badge-glass px-2 py-1 rounded-lg text-xs">IA</span>
                  Plano Técnico
                </h3>

                {analysisResult && !loading && (
                  <button
                    onClick={handleGeneratePreview}
                    disabled={isPreviewLoading}
                    className="btn-glass text-[10px] md:text-xs font-bold py-2 px-3 md:px-4 rounded-full flex items-center gap-1.5"
                  >
                    {isPreviewLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-brand-accent" />
                        Processando...
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Visualizar Resultado
                      </>
                    )}
                  </button>
                )}
              </div>

              {previewError && (
                <div className="mb-4 p-3 rounded-xl text-xs border border-red-500/25 bg-red-500/15 text-red-200">
                  {previewError}
                </div>
              )}

              <div className="overflow-y-auto flex-grow scrollbar-hide">
                {loading && (
                  <div className="flex flex-col items-center justify-center h-60 text-center">
                    <div className="relative w-16 h-16 mb-5">
                      <div className="absolute inset-0 rounded-full bg-brand-purple/20 animate-ping" />
                      <div className="relative w-full h-full rounded-full glass flex items-center justify-center">
                        <svg className="w-7 h-7 text-brand-accent animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      </div>
                    </div>
                    <p className="text-white/45 text-sm font-medium">Analisando colorimetria e estrutura capilar…</p>
                  </div>
                )}

                {analysisResult && !loading && (
                  <div className="prose-glass text-sm text-white/80 space-y-3" translate="no">
                    {analysisResult.split('\n\n').map((paragraph, idx) => {
                      if (paragraph.startsWith('###')) {
                        const title = paragraph.replace(/^###\s+/, '').trim();
                        return <h3 key={idx} className="text-base font-bold text-white mt-4">{title}</h3>;
                      }
                      if (paragraph.startsWith('-')) {
                        const items = paragraph.split('\n').filter(l => l.trim().startsWith('-'));
                        return (
                          <ul key={idx} className="list-disc list-inside space-y-1">
                            {items.map((item, i) => (
                              <li key={i}>{item.replace(/^-\s*/, '').replace(/\*\*(.*?)\*\*/g, '$1')}</li>
                            ))}
                          </ul>
                        );
                      }
                      return (
                        <p key={idx}>
                          {paragraph.replace(/\*\*(.*?)\*\*/g, '$1')}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom fade */}
              <div className="h-8 bg-gradient-to-t from-[rgba(13,11,42,0.8)] to-transparent pointer-events-none shrink-0" />
            </div>
          )}
        </div>
      </div>

      {previewImage && <PreviewModal content={previewImage} onClose={() => setPreviewImage(null)} />}
      {showPaywall && <PaywallModal onClose={() => setShowPaywall(false)} />}
    </div>
  );
};

export default ImageAnalysisModal;
