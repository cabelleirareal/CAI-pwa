// TestMultiagent.tsx - Página de testes do sistema multiagente
// Acesse: http://localhost:3000/test-multiagent

import { useEffect, useState } from 'react';
import { DiagnosisTestWidget } from '../components/DiagnosisTestWidget';
import { supabase } from '../lib/supabase';

export default function TestMultiagent() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verificar se está autenticado
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin text-4xl mb-4">⚙️</div>
          <p>Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">
            🔐 Autenticação Necessária
          </h1>
          <p className="text-gray-600 mb-6">
            Faça login para testar o sistema multiagente
          </p>
          <a
            href="/"
            className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition"
          >
            ← Voltar para Home e Fazer Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">
          🧪 Teste do Sistema Multiagente
        </h1>
        <p className="text-gray-600">
          Teste diagnósticos em tempo real com agentes autônomos
        </p>
      </div>

      {/* User Info */}
      <div className="text-center mb-8 text-sm text-gray-600">
        Logado como: <span className="font-semibold">{user.email}</span>
      </div>

      {/* Main Widget */}
      <div className="flex justify-center mb-8">
        <DiagnosisTestWidget />
      </div>

      {/* Info Section */}
      <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg p-4 border border-blue-200">
          <p className="text-2xl mb-2">📸</p>
          <p className="font-semibold text-gray-800">Upload</p>
          <p className="text-sm text-gray-600">
            Selecione foto de cabelo
          </p>
        </div>

        <div className="bg-white rounded-lg p-4 border border-blue-200">
          <p className="text-2xl mb-2">⚙️</p>
          <p className="font-semibold text-gray-800">Processamento</p>
          <p className="text-sm text-gray-600">
            Agentes processam com IA
          </p>
        </div>

        <div className="bg-white rounded-lg p-4 border border-blue-200">
          <p className="text-2xl mb-2">📊</p>
          <p className="font-semibold text-gray-800">Resultado</p>
          <p className="text-sm text-gray-600">
            Análise completa em tempo real
          </p>
        </div>
      </div>

      {/* Status Monitor */}
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-6 border border-blue-200">
        <h2 className="text-xl font-bold text-gray-800 mb-4">
          📊 Monitor do Sistema
        </h2>

        <SystemStatus />

        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="font-semibold text-gray-800 mb-3">
            🔍 Como Funciona:
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
            <li>
              <strong>Upload:</strong> Você seleciona uma foto de cabelo
            </li>
            <li>
              <strong>Dispatcher:</strong> Edge Function recebe e enfileira (200ms)
            </li>
            <li>
              <strong>Agentes:</strong> 4 agentes processam em paralelo:
              <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                <li>Diagnosis Agent: Chama Gemini + fallback OpenAI</li>
                <li>Cache Agent: Detecta fotos similares</li>
                <li>Notifier Agent: Notifica quando termina</li>
                <li>Scheduler Agent: Monitora timeouts</li>
              </ul>
            </li>
            <li>
              <strong>Resultado:</strong> Polling atualiza a cada 2s até
              ficar pronto
            </li>
          </ol>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="font-semibold text-gray-800 mb-3">
            ⚡ Performance Esperada:
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-green-50 p-3 rounded border border-green-200">
              <p className="text-green-900 font-semibold">Upload Aceito</p>
              <p className="text-green-700">100-200ms</p>
            </div>
            <div className="bg-blue-50 p-3 rounded border border-blue-200">
              <p className="text-blue-900 font-semibold">Diagnóstico (1x)</p>
              <p className="text-blue-700">2-5 segundos</p>
            </div>
            <div className="bg-purple-50 p-3 rounded border border-purple-200">
              <p className="text-purple-900 font-semibold">Cache Hit</p>
              <p className="text-purple-700">&lt;1 segundo</p>
            </div>
            <div className="bg-orange-50 p-3 rounded border border-orange-200">
              <p className="text-orange-900 font-semibold">Max Processing</p>
              <p className="text-orange-700">&lt;30 segundos</p>
            </div>
          </div>
        </div>
      </div>

      {/* Debug Info */}
      <div className="max-w-2xl mx-auto mt-8 p-4 bg-gray-100 rounded-lg border border-gray-300">
        <p className="text-xs text-gray-700 font-mono">
          URL: {typeof window !== 'undefined' && window.location.href}
        </p>
        <p className="text-xs text-gray-700 font-mono">
          User ID: {user.id}
        </p>
      </div>
    </div>
  );
}

// Component para mostrar status do sistema
function SystemStatus() {
  const [stats, setStats] = useState({
    totalJobs: 0,
    completedJobs: 0,
    processingJobs: 0,
    failedJobs: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data, error } = await supabase
          .from('diagnosis_jobs')
          .select('status')
          .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

        if (error) throw error;

        const jobs = data || [];
        setStats({
          totalJobs: jobs.length,
          completedJobs: jobs.filter((j) => j.status === 'completed').length,
          processingJobs: jobs.filter((j) => j.status === 'processing').length,
          failedJobs: jobs.filter((j) => j.status === 'failed').length,
        });
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();

    // Atualizar a cada 10s
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <p className="text-gray-600">Carregando estatísticas...</p>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="bg-blue-50 p-4 rounded border border-blue-200">
        <p className="text-2xl font-bold text-blue-900">
          {stats.totalJobs}
        </p>
        <p className="text-sm text-blue-700">Total (24h)</p>
      </div>

      <div className="bg-green-50 p-4 rounded border border-green-200">
        <p className="text-2xl font-bold text-green-900">
          {stats.completedJobs}
        </p>
        <p className="text-sm text-green-700">Completados</p>
      </div>

      <div className="bg-yellow-50 p-4 rounded border border-yellow-200">
        <p className="text-2xl font-bold text-yellow-900">
          {stats.processingJobs}
        </p>
        <p className="text-sm text-yellow-700">Em Processamento</p>
      </div>

      <div className="bg-red-50 p-4 rounded border border-red-200">
        <p className="text-2xl font-bold text-red-900">
          {stats.failedJobs}
        </p>
        <p className="text-sm text-red-700">Falhados</p>
      </div>
    </div>
  );
}
