import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-white/08 mt-20 md:mt-28">
      {/* Top gradient line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="max-w-6xl mx-auto px-4 py-10 md:py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">

          {/* Branding */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src="https://i.postimg.cc/L4Yf79sr/Captura-de-Tela-2026-03-16-a-s-00-02-04.png"
                alt="Cabelleira.IA"
                className="w-8 h-8 rounded-xl object-contain border border-white/10"
                referrerPolicy="no-referrer"
              />
              <span className="text-base font-extrabold text-white">
                Cabelleira<span className="text-brand-accent">.IA</span>
              </span>
            </div>
            <p className="text-sm text-white/40 leading-relaxed max-w-xs">
              O primeiro assistente de IA especializado em coloração capilar profissional.
            </p>
          </div>

          {/* Produto */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/35 mb-4">
              Produto
            </p>
            <ul className="space-y-2.5">
              {[
                { label: 'Dashboard', to: '/dashboard' },
                { label: 'Planos', to: '/plans' },
                { label: 'Clientes', to: '/clients' },
              ].map(link => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-white/50 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Suporte */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/35 mb-4">
              Legal & Suporte
            </p>
            <ul className="space-y-2.5">
              {[
                { label: 'Política de Privacidade', to: '/privacidade' },
                { label: 'Termos de Uso', to: '/termos' },
                { label: 'Contato', to: '/contato' },
              ].map(link => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-white/50 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="divider-glass mt-10 mb-6" />
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/25">
          <p>&copy; {year} Cabelleira.IA. Todos os direitos reservados.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacidade" className="hover:text-white/50 transition-colors">Privacidade</Link>
            <Link to="/termos"      className="hover:text-white/50 transition-colors">Termos</Link>
            <Link to="/contato"     className="hover:text-white/50 transition-colors">Contato</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
