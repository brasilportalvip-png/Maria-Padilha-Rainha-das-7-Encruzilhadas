import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './contexts/AppContext.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';
import { JanelaAgrado } from './components/JanelaAgrado.js';
import { RecadosDela } from './components/RecadosDela.js';
import { SpecialOrderReturn } from './components/SpecialTarotPlan.js';
import { BarraDeBaixo, Topo } from './components/Topo.js';
import { horaDeAcolher, primeiroNome, temaDe } from './data/caminhos.js';
import { cabecaDaPagina } from './lib/cabeca.js';
import { compraEsperando, guardarCompra } from './lib/compra.js';
import { Auth } from './pages/Auth.js';
import { Chat } from './pages/Chat.js';
import { Entrance } from './pages/Entrance.js';

const Livro = lazy(() => import('./pages/Livro.js').then((m) => ({ default: m.Livro })));
const Perfil = lazy(() => import('./pages/Perfil.js').then((m) => ({ default: m.Perfil })));
const Diary = lazy(() => import('./pages/Diary.js').then((m) => ({ default: m.Diary })));
const CreditsStore = lazy(() => import('./pages/CreditsStore.js').then((m) => ({ default: m.CreditsStore })));
const AdminPanel = lazy(() => import('./pages/AdminPanel.js').then((m) => ({ default: m.AdminPanel })));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy.js').then((m) => ({ default: m.PrivacyPolicy })));
const TermsOfService = lazy(() => import('./pages/TermsOfService.js').then((m) => ({ default: m.TermsOfService })));

const Chegando = () => <div className="grid min-h-[60vh] place-items-center font-titulo text-2xl text-ouro">Só um instante…</div>;

const Privada: React.FC<{ children: React.ReactNode; admin?: boolean }> = ({ children, admin }) => {
  const { user, pronto } = useApp();
  if (!pronto) return <Chegando />;
  if (!user) return <Navigate to="/auth?tab=login" replace />;
  return admin && user.role !== 'admin' ? <Navigate to="/chat" replace /> : <>{children}</>;
};

/** Endereços das telas antigas: tudo que elas faziam agora se pede na conversa. */
const ANTIGAS = ['/dashboard', '/readings', '/pombagiras', '/compatibility', '/library'];
/** Aqui ela não interrompe: cadastro, pagamento, painel e textos legais. */
const SEM_RECADO = ['/auth', '/credits', '/admin', '/privacidade', '/termos', '/diary', '/perfil', '/livro'];

function Rodape() {
  const link = 'underline underline-offset-4 hover:text-ouro';
  return (
    <footer className="border-t border-vinho-2/70 bg-noite/95 px-4 py-7 text-center text-base text-zinc-200">
      <p className="font-titulo text-xl font-bold text-ouro">Reino de Maria Padilha Rainha das 7 Encruzilhadas</p>
      <p className="mx-auto mt-1 max-w-xl">Orientação espiritual e interpretativa. Respeito irrestrito a todas as crenças e ao livre-arbítrio.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-3">
        <Link to="/" className={link}>Início</Link>
        <Link to="/privacidade" className={link}>Política de Privacidade (LGPD)</Link>
        <Link to="/termos" className={link}>Termos de Uso</Link>
        <a href="/excluir-conta" className={link}>Excluir conta</a>
        <a href="mailto:brasilportalvip@gmail.com" className={link}>Contato e suporte</a>
      </div>
      <p className="mt-5 text-sm text-zinc-300">© {new Date().getFullYear()} Portal Vip Brasil. Todos os direitos reservados.</p>
    </footer>
  );
}

function Site() {
  const { user, pronto, visita, agradoAberto, abrirAgrado, fecharAgrado, setRascunho, apiFetch, setUserCredits } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [respondendo, setRespondendo] = useState(false);
  const nome = primeiroNome(user?.fullName);
  // Na dor não se vende: quem falou de saúde, luto ou desespero não recebe oferta.
  const assunto = visita.pergunta ? (horaDeAcolher(visita.pergunta) ? 'saude' : temaDe(visita.pergunta)) : undefined;

  useEffect(() => { window.scrollTo(0, 0); cabecaDaPagina(pathname); }, [pathname]);
  // Pix pago depois, sem voltar pelo Mercado Pago: confere em silêncio o pedido que ficou esperando.
  useEffect(() => {
    const orderId = compraEsperando();
    if (!user?.uid || !orderId || pathname === '/credits') return;
    apiFetch('/api/create-payment', { method: 'POST', body: JSON.stringify({ action: 'check_order', orderId }) })
      .then(async (r) => {
        const d = await r.json();
        if (r.ok && d.credited) setUserCredits(d.newCreditsBalance);
        if ((r.ok && (d.credited || ['rejected', 'cancelled'].includes(d.providerStatus))) || [400, 404].includes(r.status)) guardarCompra('');
      })
      .catch(() => undefined);
  }, [user?.uid]);
  // Enquanto ela responde, nenhum recado aparece.
  useEffect(() => {
    const olho = new MutationObserver(() => setRespondendo(Boolean(document.querySelector('[data-testid=espera-dela]'))));
    olho.observe(document.body, { childList: true, subtree: true });
    return () => olho.disconnect();
  }, []);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip pb-16 text-white antialiased selection:bg-carmim lg:pb-0">
      <picture aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 select-none">
        <source media="(max-width: 767px)" srcSet="/image/fundo-cel.webp" />
        <img src="/image/fundo.webp" alt="" className="h-full w-full object-cover brightness-[0.6]" />
      </picture>
      <Topo />
      <main className="relative w-full flex-1">
        <Suspense fallback={<Chegando />}>
          <Routes>
            <Route path="/" element={pronto ? <Entrance /> : <Chegando />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/livro" element={<Livro />} />
            <Route path="/chat" element={<Privada><Chat /></Privada>} />
            <Route path="/perfil" element={<Privada><Perfil /></Privada>} />
            <Route path="/diary" element={<Privada><Diary /></Privada>} />
            <Route path="/credits" element={<Privada><CreditsStore /></Privada>} />
            <Route path="/admin" element={<Privada admin><AdminPanel /></Privada>} />
            <Route path="/privacidade" element={<PrivacyPolicy />} />
            <Route path="/termos" element={<TermsOfService />} />
            <Route path="/login" element={<Navigate to="/auth?tab=login" replace />} />
            {ANTIGAS.map((p) => <Route key={p} path={p} element={<Navigate to="/chat" replace />} />)}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {pathname !== '/chat' && <Rodape />}
      <BarraDeBaixo />

      <RecadosDela
        pausado={!pronto || agradoAberto || respondendo || SEM_RECADO.some((p) => pathname.startsWith(p))}
        nome={nome}
        tema={assunto}
        creditos={user?.credits}
        respostas={visita.quantas}
        visitante={!user}
        onEscrever={(texto) => {
          setRascunho(texto);
          navigate('/chat');
          requestAnimationFrame(() => document.getElementById('campo_pergunta')?.focus());
        }}
        onAgrado={abrirAgrado}
        onRecarga={() => navigate('/credits')}
      />
      {agradoAberto && <JanelaAgrado nome={nome} tema={assunto} onFechar={fecharAgrado} />}
      {/* Volta do Mercado Pago do Plano Especial: envio do comprovante no WhatsApp */}
      <SpecialOrderReturn />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter><Site /></BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
