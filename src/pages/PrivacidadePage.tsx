import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';

const UPDATED_AT = '5 de abril de 2026';

const sections = [
  {
    id: 'coleta',
    title: '1. Informações que Coletamos',
    content: [
      { label: 'Dados de conta', text: 'Nome, e-mail, nome do salão e cidade, fornecidos no cadastro.' },
      { label: 'Imagens enviadas', text: 'Fotos de cabelo enviadas para diagnóstico. Usadas exclusivamente para gerar análises e não são compartilhadas com terceiros.' },
      { label: 'Dados de uso', text: 'Diagnósticos realizados, fórmulas geradas, histórico de chat — vinculados à sua conta.' },
      { label: 'Dados técnicos', text: 'Endereço IP, tipo de navegador e dispositivo, coletados automaticamente para fins de segurança e performance.' },
    ],
  },
  {
    id: 'uso',
    title: '2. Como Usamos Seus Dados',
    content: [
      { label: 'Prestar o serviço', text: 'Gerar diagnósticos, fórmulas e respostas do assistente de IA.' },
      { label: 'Comunicação', text: 'Enviar notificações essenciais do serviço (não enviamos spam).' },
      { label: 'Melhorias', text: 'Analisar padrões de uso (dados agregados e anonimizados) para aprimorar a plataforma.' },
      { label: 'Segurança', text: 'Prevenir fraudes, abusos e acessos não autorizados.' },
    ],
  },
  {
    id: 'compartilhamento',
    title: '3. Compartilhamento de Dados',
    content: [
      { label: 'Não vendemos seus dados', text: 'Nunca vendemos ou alugamos seus dados pessoais a terceiros.' },
      { label: 'Parceiros de infraestrutura', text: 'Usamos Supabase (banco de dados), Google Gemini e OpenAI (processamento de IA) — apenas para operar o serviço.' },
      { label: 'Obrigação legal', text: 'Podemos divulgar dados se exigido por lei ou ordem judicial.' },
    ],
  },
  {
    id: 'seguranca',
    title: '4. Segurança',
    content: [
      { label: 'Criptografia', text: 'Todos os dados são transmitidos via HTTPS/TLS.' },
      { label: 'Controle de acesso', text: 'Cada usuário acessa apenas seus próprios dados (Row Level Security no banco de dados).' },
      { label: 'Autenticação', text: 'Suporte a login com Google e senhas com hash seguro.' },
    ],
  },
  {
    id: 'cookies',
    title: '5. Cookies e Tecnologias',
    content: [
      { label: 'Sessão', text: 'Cookies essenciais para manter você autenticado durante o uso.' },
      { label: 'Preferências locais', text: 'Usamos localStorage para salvar preferências como contagem de uso do plano gratuito.' },
      { label: 'Sem rastreamento publicitário', text: 'Não usamos cookies de publicidade ou rastreamento de terceiros.' },
    ],
  },
  {
    id: 'direitos',
    title: '6. Seus Direitos (LGPD)',
    content: [
      { label: 'Acesso', text: 'Você pode solicitar uma cópia de todos os dados que temos sobre você.' },
      { label: 'Correção', text: 'Edite seus dados diretamente na página de Perfil.' },
      { label: 'Exclusão', text: 'Solicite a exclusão da sua conta e de todos os dados associados via contato.' },
      { label: 'Exportação', text: 'Exporte seus dados (diagnósticos, clientes) em formato JSON na página de Perfil.' },
      { label: 'Portabilidade', text: 'Seus dados exportados são fornecidos em formato aberto (JSON).' },
    ],
  },
  {
    id: 'retencao',
    title: '7. Retenção de Dados',
    content: [
      { label: 'Dados ativos', text: 'Mantidos enquanto sua conta estiver ativa.' },
      { label: 'Após exclusão', text: 'Dados são removidos em até 30 dias após solicitação de exclusão da conta.' },
      { label: 'Logs de segurança', text: 'Mantidos por até 90 dias para fins de segurança.' },
    ],
  },
  {
    id: 'contato-privacidade',
    title: '8. Contato',
    content: [
      { label: 'Dúvidas', text: 'Para questões sobre privacidade, entre em contato via WhatsApp ou acesse nossa página de contato.' },
    ],
  },
];

const PrivacidadePage: React.FC = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.replace('#', ''));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <div
      className="w-full h-full font-sans overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[500px] h-[500px] top-[-10%] left-[-10%] opacity-50 animate-breathe" />
        <div className="orb orb-pink   w-[400px] h-[400px] bottom-[-10%] right-[-5%]  opacity-40 animate-breathe" style={{ animationDelay: '2s' }} />
      </div>

      <Header />

      <div
        className="w-full overflow-y-auto overflow-x-hidden scrollbar-hide scroll-smooth relative z-10"
        style={{ height: '100dvh' }}
      >
      <main className="max-w-4xl mx-auto px-4 pt-28 pb-8 animate-fade-in">

        {/* Hero */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(219,39,119,0.3))' }}
            >
              <svg className="h-5 w-5 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <span className="badge-glass text-xs font-bold px-3 py-1 rounded-full">Privacidade</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3 leading-tight">
            Política de Privacidade
          </h1>
          <p className="text-white/50 text-sm">
            Última atualização: <span className="text-white/70">{UPDATED_AT}</span>
          </p>
          <p className="text-white/55 text-sm mt-3 max-w-2xl leading-relaxed">
            Sua privacidade é importante para nós. Esta política explica de forma clara quais dados coletamos,
            como os usamos e quais são os seus direitos.
          </p>
        </div>

        {/* Quick index */}
        <div className="glass-card p-5 mb-10">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/35 mb-3">Índice</p>
          <div className="flex flex-wrap gap-2">
            {sections.map(s => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="badge-glass text-xs px-3 py-1.5 rounded-full hover:bg-brand-purple/30 transition-colors"
              >
                {s.title.split('. ')[1]}
              </a>
            ))}
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section.id} id={section.id} className="glass-card p-6 md:p-8 scroll-mt-32">
              <h2 className="text-base md:text-lg font-bold text-white mb-5 flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-gradient-to-b from-brand-purple to-brand-pink shrink-0" />
                {section.title}
              </h2>
              <div className="space-y-3">
                {section.content.map((item, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-accent shrink-0 mt-2" />
                    <p className="text-sm text-white/65 leading-relaxed">
                      <span className="text-white/90 font-semibold">{item.label}: </span>
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
              {section.id === 'contato-privacidade' && (
                <div className="mt-5">
                  <Link
                    to="/contato"
                    className="btn-primary-glass inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold"
                  >
                    Ir para Contato
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bottom nav */}
        <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <p className="text-xs text-white/30">
            Ao usar a Cabelleira.IA, você concorda com esta política.
          </p>
          <div className="flex gap-3">
            <Link to="/termos" className="btn-glass text-xs px-4 py-2 rounded-xl">
              Termos de Uso
            </Link>
            <Link to="/contato" className="btn-glass text-xs px-4 py-2 rounded-xl">
              Contato
            </Link>
          </div>
        </div>
      </main>

      <Footer />
      </div>
    </div>
  );
};

export default PrivacidadePage;
