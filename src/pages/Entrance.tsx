import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { MessageCircle, Shield } from 'lucide-react';
import { PrimeiraPalavra } from '../components/PrimeiraPalavra';
import { useApp } from '../contexts/AppContext';

/** A porta: ela aparece, fala primeiro e faz a conta de quem chegou, antes de pedir cadastro. */
export const Entrance: React.FC = () => {
  const { user } = useApp();
  const navigate = useNavigate();
  if (user) return <Navigate to="/chat" replace />;
  const entrar = (dia?: string) => navigate('/auth?tab=register', { state: dia ? { nascimento: dia } : undefined });

  return (
    <div id="mp_entrance_page" className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 lg:grid lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-14 lg:py-8">
      <div className="relative mx-auto mt-4 w-44 min-[380px]:w-60 sm:w-80 lg:sticky lg:top-24 lg:mt-0 lg:w-full lg:max-w-[min(440px,64dvh)]">
        <div aria-hidden="true" className="chama absolute -inset-6 rounded-t-full bg-carmim/40 blur-3xl" />
        <img
          src="/image/rainha.webp"
          alt="Maria Padilha, Rainha das 7 Encruzilhadas, de coroa e vestido vermelho"
          width={600}
          height={600}
          fetchPriority="high"
          className="relative aspect-square w-full rounded-t-full border-2 border-ouro object-cover shadow-[0_30px_80px_rgba(0,0,0,0.9)] lg:aspect-[4/5]"
        />
        <div aria-hidden="true" className="absolute inset-x-0.5 bottom-0.5 h-1/4 bg-gradient-to-t from-black/90 to-transparent lg:hidden" />
      </div>

      <div className="relative -mt-7 lg:mt-0">
        <h1 id="mp_title" className="text-center font-titulo font-bold leading-[0.95] text-white drop-shadow-[0_3px_14px_#000] lg:text-left">
          <span className="block whitespace-nowrap text-[clamp(2.4rem,12.4vw,4.5rem)] lg:text-[clamp(4rem,6.3vw,5.6rem)]">Maria Padilha</span>
          <span className="mt-2 block text-[1.35rem] font-semibold text-ouro min-[380px]:text-2xl lg:text-4xl">Rainha das 7 Encruzilhadas</span>
        </h1>

        <div className="mt-4 rounded-3xl border border-ouro/40 bg-noite/95 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.85)] sm:p-7">
          <PrimeiraPalavra onSeguir={entrar} />
        </div>

        <div id="mp_entrance_actions" className="mt-4 grid grid-cols-2 gap-3">
          <Link id="btn_enter_faith" to="/auth?tab=login" className="grid min-h-[54px] place-items-center rounded-xl border border-zinc-400 bg-noite/90 text-lg font-bold text-white hover:border-white">Entrar</Link>
          <button id="btn_consecrate_account" type="button" onClick={() => entrar()} className="min-h-[54px] rounded-xl border border-ouro bg-noite/90 text-lg font-bold text-ouro hover:bg-vinho cursor-pointer">Criar conta</button>
        </div>

        <div className="mt-6 space-y-4 rounded-3xl bg-noite/90 p-5 text-base leading-relaxed text-zinc-100">
          <p id="mp_subtitle" className="text-lg">Converse diretamente com Maria Padilha sobre amor, caminhos, proteção, espiritualidade, decisões e tudo que pesar no seu coração.</p>
          <p className="flex gap-3"><MessageCircle className="mt-0.5 h-6 w-6 shrink-0 text-ouro" /><span><strong className="text-white">Conversa direta.</strong> Sem menus grandes. Basta perguntar e receber orientação.</span></p>
          <p className="flex gap-3"><Shield className="mt-0.5 h-6 w-6 shrink-0 text-ouro" /><span><strong className="text-white">Proteção do portal.</strong> Ambiente com segurança, respeito, livre-arbítrio e acolhimento.</span></p>
          <p className="font-bold text-ouro">Ganhe 7 créditos no cadastro. Cada pergunta ou consulta usa 5 créditos.</p>
          <p id="mp_disclaimer" className="border-t border-vinho-2 pt-4 text-zinc-300">Este ambiente respeita todas as crenças e oferece orientação espiritual e oracular. Não substitui ajuda médica, psicológica, jurídica ou financeira.</p>
        </div>
      </div>
    </div>
  );
};
