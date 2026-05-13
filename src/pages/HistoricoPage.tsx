import React, { useState, useEffect } from 'react';
import Header from '../../components/Header';
import BottomNav from '../../components/BottomNav';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';

interface Diagnosis {
  id: string;
  analysis_result: string;
  hair_history: string;
  created_at: string;
}

interface Formula {
  id: string;
  diagnosis_id: string;
  formula_text: string;
  created_at: string;
}

const HistoricoPage: React.FC = () => {
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [formulas, setFormulas] = useState<Formula[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'diagnoses' | 'formulas'>('diagnoses');

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setLoading(true);
      try {
        const [{ data: dList }, { data: fList }] = await Promise.all([
          supabase.from('diagnoses').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('formulas').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        ]);
        setDiagnoses(dList || []);
        setFormulas(fList || []);
      } catch (err) {
        console.error('Error fetching history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div
      className="w-full h-full font-sans overflow-hidden relative flex flex-col"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Ambient orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[600px] h-[600px] top-[-15%] left-[-10%] opacity-60" />
        <div className="orb orb-pink   w-[500px] h-[500px] bottom-[-10%] right-[-8%]  opacity-50" style={{ animationDelay: '2s' }} />
      </div>

      <Header />

      <main
        id="app-main"
        className="w-full flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide scroll-smooth relative z-10 mt-16 mb-20 md:mb-0"
      >
        <section className="py-8 px-4 md:px-6">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-2xl md:text-3xl font-extrabold text-white mb-2">
                Histórico Profissional
              </h1>
              <p className="text-white/40 text-sm">Diagnósticos e fórmulas salvas</p>
            </div>

            {/* Tab switcher */}
            <div className="flex glass rounded-2xl p-1 gap-1 mb-6 inline-flex">
              <button
                onClick={() => setActiveTab('diagnoses')}
                className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold transition-all duration-200 ${
                  activeTab === 'diagnoses'
                    ? 'bg-brand-purple/70 text-white shadow-md border border-white/10'
                    : 'text-white/45 hover:text-white/70'
                }`}
              >
                Diagnósticos ({diagnoses.length})
              </button>
              <button
                onClick={() => setActiveTab('formulas')}
                className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold transition-all duration-200 ${
                  activeTab === 'formulas'
                    ? 'bg-brand-pink/70 text-white shadow-md border border-white/10'
                    : 'text-white/45 hover:text-white/70'
                }`}
              >
                Fórmulas ({formulas.length})
              </button>
            </div>

            {/* Loading state */}
            {loading && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="skeleton-glass h-40" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            )}

            {/* Diagnoses grid */}
            {!loading && activeTab === 'diagnoses' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {diagnoses.length > 0 ? (
                  diagnoses.map((d, i) => (
                    <motion.div
                      key={d.id}
                      initial={{ opacity: 0, y: 24, rotateX: -8 }}
                      animate={{ opacity: 1, y: 0, rotateX: 0 }}
                      transition={{ delay: i * 0.07, type: 'spring', stiffness: 180, damping: 20 }}
                      className="glass-card p-5 cursor-pointer hover:border-brand-purple/70 transition-all"
                    >
                      <span className="badge-glass text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-3">
                        {new Date(d.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: '2-digit'
                        })}
                      </span>

                      <h3 className="font-bold text-white mb-2 text-sm">
                        Diagnóstico #{d.id.slice(-4).toUpperCase()}
                      </h3>

                      {d.hair_history && (
                        <p className="text-xs text-white/45 italic mb-3 line-clamp-2">
                          "{d.hair_history}"
                        </p>
                      )}

                      <div className="glass rounded-xl p-3 text-xs text-white/60 line-clamp-4 leading-relaxed" translate="no">
                        {d.analysis_result.replace(/###/g, '').slice(0, 200)}…
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="col-span-full text-center py-16 glass rounded-[2rem] border-dashed border-white/10">
                    <div className="text-4xl mb-3">🔬</div>
                    <p className="text-white/35 text-sm">Nenhum diagnóstico realizado ainda.</p>
                  </div>
                )}
              </div>
            )}

            {/* Formulas grid */}
            {!loading && activeTab === 'formulas' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formulas.length > 0 ? (
                  formulas.map((f, i) => (
                    <motion.div
                      key={f.id}
                      initial={{ opacity: 0, y: 24, rotateX: -8 }}
                      animate={{ opacity: 1, y: 0, rotateX: 0 }}
                      transition={{ delay: i * 0.07, type: 'spring', stiffness: 180, damping: 20 }}
                      className="glass-card p-5 border-l-[3px] border-l-brand-pink/70 cursor-pointer hover:border-brand-pink transition-all"
                    >
                      <span className="badge-pink text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-3">
                        {new Date(f.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: '2-digit'
                        })}
                      </span>

                      <h3 className="font-bold text-white mb-3 text-sm">Fórmula Capilar</h3>

                      <div className="glass rounded-xl p-3 text-xs text-white/70 font-mono whitespace-pre-wrap leading-relaxed max-h-24 overflow-hidden" translate="no">
                        {f.formula_text}
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="col-span-full text-center py-16 glass rounded-[2rem] border-dashed border-white/10">
                    <div className="text-4xl mb-3">⚗️</div>
                    <p className="text-white/35 text-sm">Nenhuma fórmula salva ainda.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
};

export default HistoricoPage;
