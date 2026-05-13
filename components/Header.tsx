import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Header: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const mainContainer = document.getElementById('app-main');
    const handleScroll = () => {
      if (mainContainer) setScrolled(mainContainer.scrollTop > 10);
      else setScrolled(window.scrollY > 10);
    };
    mainContainer?.addEventListener('scroll', handleScroll);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      mainContainer?.removeEventListener('scroll', handleScroll);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 w-full z-30 transition-all duration-400 ${
        scrolled
          ? 'glass border-b border-white/10 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.4)]'
          : 'bg-transparent py-3 md:py-4'
      }`}
    >
      {scrolled && (
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      )}

      <div className="container mx-auto px-4 flex justify-between items-center">
        {/* Logo */}
        <div
          className="flex items-center gap-2.5 group cursor-pointer"
          onClick={() => navigate('/dashboard')}
        >
          <div className="relative">
            <div className="absolute inset-0 bg-brand-purple/40 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <img
              src="https://i.postimg.cc/L4Yf79sr/Captura-de-Tela-2026-03-16-a-s-00-02-04.png"
              alt="Cabelleira.IA Logo"
              className="relative w-8 h-8 md:w-10 md:h-10 object-contain rounded-xl border border-white/10 group-hover:scale-110 transition-transform duration-300"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="text-lg md:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
            Cabelleira<span className="font-light text-brand-accent">.IA</span>
          </div>
        </div>

        {/* Avatar / Profile button */}
        <button
          onClick={() => navigate('/profile')}
          className="btn-glass p-2.5 rounded-full hover:bg-brand-purple/20 transition-all"
          title="Perfil"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </header>
  );
};

export default Header;
