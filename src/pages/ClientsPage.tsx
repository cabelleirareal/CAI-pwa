import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { usePlanLimits } from '../hooks/usePlanLimits';
import { useToast } from '../components/Toast';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import BottomNav from '../../components/BottomNav';

interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  hair_profile: string;
  created_at: string;
}

const EMPTY: Omit<Client, 'id' | 'created_at'> = {
  name: '',
  phone: '',
  email: '',
  notes: '',
  hair_profile: '',
};

const ClientsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const planLimits = usePlanLimits();
  const { success, error: showError } = useToast();

  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchClients = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('clients')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setClients(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchClients(); }, [user]);

  const canAdd = clients.length < planLimits.clients;

  const openNew = () => {
    if (!canAdd) {
      showError(`Limite de ${planLimits.clients} clientes atingido no plano ${planLimits.plan}. Faça upgrade!`);
      navigate('/plans');
      return;
    }
    setEditing(null);
    setForm(EMPTY);
    setShowForm(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({ name: c.name, phone: c.phone, email: c.email, notes: c.notes, hair_profile: c.hair_profile });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.name.trim()) { showError('Nome é obrigatório.'); return; }
    setSaving(true);

    if (editing) {
      const { error } = await supabase.from('clients').update(form).eq('id', editing.id);
      if (error) showError('Erro ao atualizar cliente.');
      else { success('Cliente atualizado!'); setShowForm(false); fetchClients(); }
    } else {
      const { error } = await supabase.from('clients').insert({ ...form, user_id: user.id });
      if (error) showError('Erro ao cadastrar cliente.');
      else { success('Cliente cadastrado!'); setShowForm(false); fetchClients(); }
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este cliente? Os diagnósticos vinculados serão desvinculados.')) return;
    setDeleting(id);
    const { error } = await supabase.from('clients').delete().eq('id', id);
    setDeleting(null);
    if (error) showError('Erro ao excluir.');
    else { success('Cliente removido.'); fetchClients(); }
  };

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div
      className="w-full h-full font-sans overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[500px] h-[500px] top-[-10%] left-[-10%] opacity-50" />
        <div className="orb orb-pink   w-[400px] h-[400px] bottom-[-10%] right-[-5%]  opacity-40" />
      </div>

      <Header />

      <div
        className="w-full overflow-y-auto overflow-x-hidden scrollbar-hide scroll-smooth relative z-10 mb-20 md:mb-0"
        style={{ height: '100dvh' }}
      >
      <main className="max-w-5xl mx-auto px-4 pt-28 pb-10">
        {/* Title row */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white mb-1">Clientes</h1>
            <p className="text-white/40 text-sm">
              {clients.length} de {planLimits.clients === 2147483647 ? '∞' : planLimits.clients} clientes
            </p>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar cliente..."
              className="input-glass flex-1 md:w-56 px-4 py-2.5 rounded-xl text-sm"
            />
            <button onClick={openNew} className="btn-primary-glass px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Novo Cliente
            </button>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3].map(i => <div key={i} className="skeleton-glass h-40 rounded-[1.5rem]" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 glass rounded-[2.5rem] border-dashed border border-white/10">
            <div className="text-5xl mb-4">👥</div>
            <p className="text-white/35 text-sm mb-6">
              {search ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}
            </p>
            {!search && (
              <button onClick={openNew} className="btn-primary-glass px-6 py-3 rounded-xl text-sm font-bold">
                Cadastrar Primeiro Cliente
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <AnimatePresence>
              {filtered.map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05, type: 'spring', stiffness: 200, damping: 22 }}
                  className="glass-card p-5"
                >
                  {/* Avatar + name */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-purple to-brand-pink flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-white text-sm truncate">{c.name}</h3>
                      {c.phone && <p className="text-xs text-white/40 truncate">{c.phone}</p>}
                    </div>
                  </div>

                  {c.hair_profile && (
                    <div className="glass rounded-xl p-2.5 mb-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-white/30 mb-1">Perfil Capilar</p>
                      <p className="text-xs text-white/60 line-clamp-2">{c.hair_profile}</p>
                    </div>
                  )}

                  {c.notes && (
                    <p className="text-xs text-white/40 italic line-clamp-2 mb-3">"{c.notes}"</p>
                  )}

                  <div className="divider-glass mb-3" />

                  <div className="flex gap-2">
                    <button
                      onClick={() => openEdit(c)}
                      className="flex-1 btn-glass py-2 rounded-xl text-xs font-bold"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      disabled={deleting === c.id}
                      className="px-3 py-2 rounded-xl text-xs btn-glass border-red-500/20 text-red-300/70 hover:border-red-500/40 hover:text-red-300"
                    >
                      {deleting === c.id ? '...' : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      )}
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
      </div>

      {/* Client Form Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              className="glass-panel w-full max-w-lg rounded-[2rem] p-7"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-white">
                  {editing ? 'Editar Cliente' : 'Novo Cliente'}
                </h2>
                <button onClick={() => setShowForm(false)} className="btn-glass rounded-full p-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
                    Nome *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                    placeholder="Nome da cliente"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">Telefone</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                      className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">E-mail</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                      placeholder="email@exemplo.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
                    Perfil Capilar
                  </label>
                  <input
                    type="text"
                    value={form.hair_profile}
                    onChange={e => setForm(f => ({ ...f, hair_profile: e.target.value }))}
                    className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                    placeholder="Ex: Loiro platinado, cabelo fino e poroso"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
                    Observações
                  </label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    className="input-glass w-full px-4 py-3 rounded-xl text-sm resize-none"
                    placeholder="Alergias, preferências, histórico..."
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="flex-1 btn-glass py-3 rounded-xl text-sm font-bold">
                    Cancelar
                  </button>
                  <button type="submit" disabled={saving} className="flex-1 btn-primary-glass py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
                    {saving ? (
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : editing ? 'Salvar' : 'Cadastrar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
};

export default ClientsPage;
