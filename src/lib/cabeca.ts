const SITE = 'https://maria-padilha-rainha-das-7-encruzil.vercel.app';
const INICIO = 'Maria Padilha Online | Consulta Espiritual, Amor, Caminhos e Proteção';
const TITULOS: Record<string, string> = {
  '/livro': 'O livro da casa: 3.985 páginas em PDF | Maria Padilha',
  '/credits': 'Recarga de créditos | Maria Padilha',
  '/auth': 'Entrar ou criar conta | Maria Padilha',
  '/chat': 'Conversa com Maria Padilha',
  '/perfil': 'O seu perfil | Maria Padilha',
  '/admin': 'Painel | Maria Padilha',
  '/privacidade': 'Política de Privacidade | Maria Padilha',
  '/termos': 'Termos de Uso | Maria Padilha',
};

/** Cada página diz ao Google o próprio nome e o próprio endereço. */
export function cabecaDaPagina(caminho: string) {
  document.title = TITULOS[caminho] || INICIO;
  document.querySelectorAll<HTMLLinkElement>('link[rel=canonical]').forEach((l) => { l.href = SITE + (TITULOS[caminho] ? caminho : '/'); });
}
