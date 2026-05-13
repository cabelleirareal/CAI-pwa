import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';

const UPDATED_AT = '5 de abril de 2026';

const sections = [
  {
    id: 'aceitacao',
    title: '1. Aceitação dos Termos',
    content: [
      { label: 'Concordância', text: 'Ao criar uma conta ou usar a Cabelleira.IA, você aceita estes Termos de Uso. Se não concordar, não utilize o serviço.' },
      { label: 'Capacidade legal', text: 'Ao aceitar, você declara ter 18 anos ou mais e capacidade legal para celebrar este acordo.' },
    ],
  },
  {
    id: 'servico',
    title: '2. O Serviço',
    content: [
      { label: 'O que oferecemos', text: 'A Cabelleira.IA é uma plataforma de SaaS que oferece diagnóstico capilar com IA, geração de fórmulas, CRM de clientes e assistente virtual para profissionais de colorimetria.' },
      { label: 'Disponibilidade', text: 'Buscamos manter o serviço disponível 24/7, mas não garantimos disponibilidade ininterrupta. Manutenções podem ocorrer com aviso prévio.' },
      { label: 'Modificações', text: 'Podemos alterar, suspender ou descontinuar funcionalidades a qualquer momento, com aviso prévio sempre que possível.' },
    ],
  },
  {
    id: 'conta',
    title: '3. Sua Conta',
    content: [
      { label: 'Responsabilidade', text: 'Você é responsável por manter a confidencialidade da sua senha e por todas as atividades realizadas com sua conta.' },
      { label: 'Dados precisos', text: 'Forneça informações verdadeiras no cadastro. Contas com dados falsos podem ser suspensas.' },
      { label: 'Notificação de acesso indevido', text: 'Informe-nos imediatamente se suspeitar de acesso não autorizado à sua conta.' },
      { label: 'Uma conta por pessoa', text: 'Cada usuário deve ter apenas uma conta. Contas duplicadas podem ser removidas.' },
    ],
  },
  {
    id: 'uso-aceito',
    title: '4. Uso Aceito',
    content: [
      { label: 'Uso profissional', text: 'O serviço destina-se a profissionais de beleza, cabeleireiros e salões. Uso pessoal é permitido, mas o serviço é otimizado para uso profissional.' },
      { label: 'Conteúdo enviado', text: 'Você é responsável pelas imagens e textos que envia. Não envie conteúdo ofensivo, ilegal ou que viole direitos de terceiros.' },
      { label: 'Sem uso abusivo', text: 'É proibido sobrecarregar os servidores, fazer scraping, usar bots ou tentar contornar limites do plano.' },
    ],
  },
  {
    id: 'propriedade',
    title: '5. Propriedade Intelectual',
    content: [
      { label: 'Nossa plataforma', text: 'Todo o código, design, marca e conteúdo gerado pela plataforma pertencem à Cabelleira.IA.' },
      { label: 'Seus dados', text: 'As imagens e informações que você envia continuam sendo suas. Você nos concede licença limitada para processá-las e fornecer o serviço.' },
      { label: 'Resultados da IA', text: 'Os diagnósticos e fórmulas gerados pela IA são fornecidos como sugestões profissionais. Você retém o direito de usar esses resultados no seu trabalho.' },
    ],
  },
  {
    id: 'planos',
    title: '6. Planos e Pagamentos',
    content: [
      { label: 'Plano gratuito', text: 'O plano gratuito possui limites de uso mensais. Esses limites podem ser ajustados com aviso prévio.' },
      { label: 'Planos pagos', text: 'Os pagamentos são processados pelo AbacatePay (PIX). Ao assinar, você autoriza a cobrança recorrente no valor do plano escolhido.' },
      { label: 'Cancelamento', text: 'Você pode cancelar a qualquer momento. O acesso ao plano pago permanece até o fim do período já pago. Não realizamos reembolsos proporcionais.' },
      { label: 'Alterações de preço', text: 'Podemos alterar os preços com aviso de 30 dias. Assinantes ativos serão notificados antes da mudança.' },
    ],
  },
  {
    id: 'responsabilidade',
    title: '7. Limitação de Responsabilidade',
    content: [
      { label: 'Sugestões profissionais', text: 'Os diagnósticos e fórmulas gerados pela IA são sugestões baseadas nas imagens fornecidas. Sempre valide com seu conhecimento profissional antes de aplicar.' },
      { label: 'Sem garantia de resultado', text: 'Não garantimos resultados específicos de coloração. Fatores como qualidade das imagens e estado do cabelo influenciam os resultados.' },
      { label: 'Limite de responsabilidade', text: 'Nossa responsabilidade se limita ao valor pago pelo serviço nos últimos 3 meses, exceto em casos de dolo ou culpa grave.' },
    ],
  },
  {
    id: 'indenizacao',
    title: '8. Indenização',
    content: [
      { label: 'Sua responsabilidade', text: 'Você concorda em nos indenizar por perdas causadas pelo uso indevido do serviço, violação destes termos ou de direitos de terceiros.' },
    ],
  },
  {
    id: 'rescisao',
    title: '9. Término do Serviço',
    content: [
      { label: 'Por você', text: 'Você pode cancelar sua conta a qualquer momento pela página de Perfil. Seus dados serão excluídos em até 30 dias.' },
      { label: 'Por nós', text: 'Podemos suspender ou encerrar sua conta em caso de violação destes termos, uso abusivo ou inadimplência.' },
      { label: 'Efeitos', text: 'Após o encerramento, você perde o acesso ao serviço. Dados podem ser exportados antes da exclusão.' },
    ],
  },
  {
    id: 'lei',
    title: '10. Lei Aplicável',
    content: [
      { label: 'Jurisdição', text: 'Estes termos são regidos pela legislação brasileira, incluindo o Código de Defesa do Consumidor e a LGPD.' },
      { label: 'Foro', text: 'Qualquer disputa será resolvida no foro da comarca de Florianópolis – SC, Brasil.' },
      { label: 'Modificações', text: 'Podemos atualizar estes Termos a qualquer momento. Mudanças significativas serão comunicadas com pelo menos 15 dias de antecedência.' },
    ],
  },
];

const TermosPage: React.FC = () => {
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="badge-glass text-xs font-bold px-3 py-1 rounded-full">Termos</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3 leading-tight">
            Termos de Uso
          </h1>
          <p className="text-white/50 text-sm">
            Última atualização: <span className="text-white/70">{UPDATED_AT}</span>
          </p>
          <p className="text-white/55 text-sm mt-3 max-w-2xl leading-relaxed">
            Leia com atenção antes de usar a plataforma. Ao criar sua conta você concorda com todos os termos abaixo.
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
              {section.id === 'lei' && (
                <div className="mt-5">
                  <Link
                    to="/contato"
                    className="btn-glass inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm"
                  >
                    Dúvidas? Fale conosco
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
            Ao usar a Cabelleira.IA, você concorda com estes termos.
          </p>
          <div className="flex gap-3">
            <Link to="/privacidade" className="btn-glass text-xs px-4 py-2 rounded-xl">
              Privacidade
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

export default TermosPage;
