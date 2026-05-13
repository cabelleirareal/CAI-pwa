import React, { useState, useEffect } from 'react';
import { supabase } from '../src/lib/supabase';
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

const History: React.FC = () => {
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

  if (loading) {
    return (
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton-glass h-40" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-14 px-5 md:px-6 relative" id="history">
      {/* Section ambient */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="orb orb-purple w-[400px] h-[400px] top-0 left-[40%] opacity-15" />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-5">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-1">
              Histórico Profissional
            </h2>
            <p className="text-white/40 text-sm">Diagnósticos e fórmulas salvas</p>
          </div>

          {/* Tab switcher */}
          <div className="flex glass rounded-2xl p-1 gap-1">
            <button
              onClick={() => setActiveTab('diagnoses')}
              className={`px-5 py-2 rounded-xl text-xs md:text-sm font-bold transition-all duration-200 ${
                activeTab === 'diagnoses'
                  ? 'bg-brand-purple/70 text-white shadow-md border border-white/10'
                  : 'text-white/45 hover:text-white/70'
              }`}
            >
              Diagnósticos ({diagnoses.length})
            </button>
            <button
              onClick={() => setActiveTab('formulas')}
              className={`px-5 py-2 rounded-xl text-xs md:text-sm font-bold transition-all duration-200 ${
                activeTab === 'formulas'
                  ? 'bg-brand-pink/70 text-white shadow-md border border-white/10'
                  : 'text-white/45 hover:text-white/70'
              }`}
            >
              Fórmulas ({formulas.length})
            </button>
          </div>
        </div>

        {/* Diagnoses grid */}
        {activeTab === 'diagnoses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {diagnoses.length > 0 ? (
              diagnoses.map((d, i) => (
                <motion.div
                  key={d.id}
                  initial={{ opacity: 0, y: 24, rotateX: -8 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{ delay: i * 0.07, type: 'spring', stiffness: 180, damping: 20 }}
                  className="glass-card p-5"
                >
                  {/* Date badge */}
                  <span className="badge-glass text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-4">
                    {new Date(d.created_at).toLocaleDateString('pt-BR')}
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
                    {d.analysis_result.replace(/###/g, '').slice(0, 160)}…
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full text-center py-20 glass rounded-[2.5rem] border-dashed border-white/10">
                <div className="text-4xl mb-3">🔬</div>
                <p className="text-white/35 text-sm">Nenhum diagnóstico realizado ainda.</p>
              </div>
            )}
          </div>
        )}

        {/* Formulas grid */}
        {activeTab === 'formulas' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {formulas.length > 0 ? (
              formulas.map((f, i) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 24, rotateX: -8 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{ delay: i * 0.07, type: 'spring', stiffness: 180, damping: 20 }}
                  className="glass-card p-5 border-l-[3px] border-l-brand-pink/70"
                >
                  <span className="badge-pink text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-4">
                    {new Date(f.created_at).toLocaleDateString('pt-BR')}
                  </span>

                  <h3 className="font-bold text-white mb-3 text-sm">Fórmula Capilar</h3>

                  <div className="glass rounded-xl p-3 text-xs text-white/70 font-mono whitespace-pre-wrap leading-relaxed" translate="no">
                    {f.formula_text}
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full text-center py-20 glass rounded-[2.5rem] border-dashed border-white/10">
                <div className="text-4xl mb-3">⚗️</div>
                <p className="text-white/35 text-sm">Nenhuma fórmula salva ainda.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom padding */}
      <div className="h-24" />
    </section>
  );
};

export default History;
