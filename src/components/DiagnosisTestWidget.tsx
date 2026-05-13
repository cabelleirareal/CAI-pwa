// DiagnosisTestWidget.tsx - Componente de teste para o sistema multiagente
// Permite upload de foto e monitora processamento em tempo real

import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useJobPolling } from '../hooks/useJobPolling';

interface JobStatus {
  id: string;
  status: 'enqueued' | 'processing' | 'completed' | 'failed' | 'timeout';
  attempts: number;
  processing_time_ms: number | null;
  error_message: string | null;
  result?: Record<string, unknown>;
}

export function DiagnosisTestWidget() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { job, loading, error, isComplete, isFailed } = useJobPolling({
    jobId,
    enabled: !!jobId,
    onComplete: () => {
      console.log('✅ Job completed!');
    },
    onError: (error) => {
      console.error('❌ Job error:', error);
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setUploadError(null);

    // Preview da imagem
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadError('Selecione uma imagem');
      return;
    }

    try {
      setUploading(true);
      setUploadError(null);

      // Converter para base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = (e.target?.result as string).split(',')[1];

        // Obter session
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          setUploadError('Não autenticado. Faça login primeiro.');
          return;
        }

        // Chamar dispatcher
        const response = await fetch(
          `${process.env.VITE_SUPABASE_URL}/functions/v1/dispatch-diagnosis`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              photoBase64: base64,
              priority: 0,
            }),
          }
        );

        if (!response.ok) {
          let errorMessage = response.statusText;
          try {
            const error = await response.json();
            errorMessage = error.error || error.message || response.statusText;
          } catch {
            // Response is not JSON, use statusText
          }

          console.error(`Upload failed with status ${response.status}:`, errorMessage);
          console.error(`Image size: ${(base64.length / 1024 / 1024).toFixed(2)}MB`);

          setUploadError(`Erro (${response.status}): ${errorMessage}`);
          return;
        }

        const data = await response.json();
        setJobId(data.job_id);
        setSelectedFile(null);
        setPreview(null);
      };

      reader.readAsDataURL(selectedFile);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Erro ao enviar'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">
        🧪 Teste do Sistema Multiagente
      </h2>

      {/* Upload Section */}
      {!jobId && (
        <div className="mb-6">
          <div className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center bg-white hover:bg-blue-50 transition">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              id="file-input"
              disabled={uploading}
            />

            <label
              htmlFor="file-input"
              className="cursor-pointer block"
            >
              {preview ? (
                <div className="space-y-4">
                  <img
                    src={preview}
                    alt="Preview"
                    className="max-h-64 mx-auto rounded-lg border border-gray-300"
                  />
                  <p className="text-sm text-gray-600">
                    {selectedFile?.name}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-4xl">📸</div>
                  <p className="text-gray-600">
                    Clique ou arraste uma foto de cabelo
                  </p>
                  <p className="text-xs text-gray-500">
                    JPG, PNG, WebP até 10MB
                  </p>
                </div>
              )}
            </label>
          </div>

          {uploadError && (
            <div className="mt-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg">
              {uploadError}
            </div>
          )}

          {selectedFile && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="mt-4 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-2 px-4 rounded-lg transition"
            >
              {uploading ? '⏳ Enviando...' : '📤 Enviar para Diagnóstico'}
            </button>
          )}
        </div>
      )}

      {/* Job Status Section */}
      {jobId && (
        <div className="space-y-4">
          {/* Status Badge */}
          <div className="p-4 bg-white rounded-lg border border-blue-200">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-600">Job ID:</span>
              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                {jobId.substring(0, 8)}...
              </code>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-2xl">
                {isComplete
                  ? '✅'
                  : isFailed
                    ? '❌'
                    : job?.status === 'processing'
                      ? '⚙️'
                      : '📋'}
              </div>
              <div>
                <p className="font-semibold text-gray-800">
                  Status:{' '}
                  <span className="capitalize">
                    {job?.status || 'carregando...'}
                  </span>
                </p>
                {job?.processing_time_ms && (
                  <p className="text-sm text-gray-600">
                    ⏱️ Processado em{' '}
                    {(job.processing_time_ms / 1000).toFixed(2)}s
                  </p>
                )}
                {loading && !isComplete && (
                  <p className="text-sm text-blue-600">Atualizando...</p>
                )}
              </div>
            </div>

            {/* Progress bar */}
            {!isComplete && !isFailed && (
              <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full animate-pulse"
                  style={{
                    width: job?.status === 'processing' ? '66%' : '33%',
                  }}
                ></div>
              </div>
            )}
          </div>

          {/* Error Message */}
          {isFailed && job?.error_message && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 font-semibold">Erro:</p>
              <p className="text-red-700 text-sm mt-1">
                {job.error_message}
              </p>
              <p className="text-red-600 text-xs mt-2">
                Tentativas: {job.attempts}
              </p>
            </div>
          )}

          {/* Result */}
          {isComplete && job?.result && (
            <div className="space-y-3">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 font-semibold mb-2">
                  📊 Resultado do Diagnóstico
                </p>

                {/* Analysis */}
                <div className="mb-3">
                  <p className="text-xs font-semibold text-gray-700 mb-1">
                    Análise:
                  </p>
                  <p className="text-sm text-gray-800 bg-white p-2 rounded border border-green-100">
                    {typeof job.result.analysis === 'string'
                      ? job.result.analysis
                      : JSON.stringify(job.result.analysis, null, 2)}
                  </p>
                </div>

                {/* Recommendations */}
                {Array.isArray(job.result.recommendations) && (
                  <div className="mb-3">
                    <p className="text-xs font-semibold text-gray-700 mb-1">
                      Recomendações:
                    </p>
                    <ul className="text-sm text-gray-800 bg-white p-2 rounded border border-green-100 space-y-1">
                      {job.result.recommendations.map((rec: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-green-600 flex-shrink-0">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Metadata */}
                <div className="flex gap-4 text-xs text-gray-600 bg-white p-2 rounded border border-green-100">
                  <span>
                    AI Provider:{' '}
                    <span className="font-semibold">
                      {job.result.ai_provider || 'N/A'}
                    </span>
                  </span>
                  <span>
                    Confidence:{' '}
                    <span className="font-semibold">
                      {typeof job.result.confidence === 'number'
                        ? `${(job.result.confidence * 100).toFixed(0)}%`
                        : 'N/A'}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 pt-4">
            <button
              onClick={() => {
                setJobId(null);
                setSelectedFile(null);
                setPreview(null);
              }}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg transition"
            >
              🔄 Novo Upload
            </button>

            <button
              onClick={() => window.location.reload()}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition"
            >
              🔁 Recarregar
            </button>
          </div>
        </div>
      )}

      {/* Info Footer */}
      <div className="mt-6 p-4 bg-blue-100 border border-blue-300 rounded-lg text-sm text-blue-900">
        <p className="font-semibold mb-1">💡 Como Funciona:</p>
        <ol className="list-decimal list-inside space-y-1 text-xs">
          <li>Upload da foto → Edge Function dispatcher (202ms)</li>
          <li>Job enfileirado em database</li>
          <li>Agentes processam (Gemini/OpenAI)</li>
          <li>Resultado salvo e notificado via polling</li>
        </ol>
      </div>
    </div>
  );
}
