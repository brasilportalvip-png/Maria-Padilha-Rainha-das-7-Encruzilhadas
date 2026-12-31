import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import chatHandler, { classifyChatMessageType } from '../api/chat.js';
import accountHandler from '../api/account.js';
import ragHandler from '../api/rag.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { abrirMesa, pediuJogo } from '../serverlib/leitura.js';
import { dadosDaOutraPessoa } from '../serverlib/palavra.js';
import { perfilNatal } from '../serverlib/pessoa.js';
import { MAPA_DA_CASA, memoriaDaPessoa, modoDaResposta } from '../serverlib/presenca.js';
import { eboPeloNumero, ebosPedidos } from '../serverlib/services/bookSubjects.js';
import * as gemini from '../serverlib/services/geminiService.js';
import { SERVER_PLANS } from '../api/create-payment.js';
import { comBarras, diaEscrito } from '../src/components/PrimeiraPalavra.js';
import { isCrisisMessage, perguntaSobreSuicidio } from '../serverlib/services/careService.js';
import { chamadoDaPorta, continuacoes, esperaDe, horaDeAcolher, JOGOS, palavraDaPorta, saudacaoDela, temaDe, type Fala } from '../src/data/caminhos.js';
import { chaveDaConversa, falasDasLeituras } from '../src/data/falas.js';
import { AGRADO_AVISO, AGRADOS, agradosPara, escolherRecado, proximoRecado, RECADOS } from '../src/data/recados.js';
import { LIVRO } from '../src/data/livro.js';

const FUSO = 'America/Sao_Paulo';
const natal = { fullName: 'Ana Lima', birthDate: '1990-05-15', birthTime: '10:45', timezone: FUSO };
const PROIBIDO = /simb[oó]lic|\bIA\b|intelig[eê]ncia artificial|undefined|NaN|\bnull\b/i;
const arquivos = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? arquivos(path.join(dir, f.name)) : [path.join(dir, f.name)]));

let conta = 0;
async function pessoa(extra: Record<string, unknown> = {}) {
  const uid = `rainha_${++conta}_${Date.now()}`;
  await firestore.collection('users').doc(uid).set({ uid, fullName: 'Ana Lima', email: 'a@b.co', birthDate: '1990-05-15', birthTime: '10:45', credits: 20, role: 'user', ...extra });
  const pedir = async (body: unknown, handler: any = chatHandler, method = 'POST', query = {}) => {
    const r: any = { status: 200, dados: null };
    const res: any = { setHeader: () => res, status: (c: number) => { r.status = c; return res; }, json: (d: any) => { r.dados = d; return res; }, send: (d: any) => { r.dados = d; return res; } };
    await handler({ method, headers: { authorization: `Bearer test_token_${uid}` }, body, query, socket: { remoteAddress: '1.1.1.1' } }, res);
    return r;
  };
  const saldo = async () => (await firestore.collection('users').doc(uid).get()).data().credits;
  return { uid, pedir, saldo };
}

let pedidos: any[] = [];
beforeEach(() => {
  pedidos = [];
  vi.restoreAllMocks();
  vi.spyOn(gemini, 'getGeminiClient').mockReturnValue({ models: {} } as any);
  vi.spyOn(gemini, 'escreverLeitura').mockImplementation(async (p: any) => {
    pedidos.push(p);
    const saiu = p.systemInstruction.split('O QUE SAIU:')[1]?.split('FONTE ÚNICA')[0] ?? '';
    return { texto: `Leitura de ensaio, inteira. ${saiu.replace(/[{}"[\]]/g, ' ')} Caminho de vida, expressão, alma, ano pessoal e lição.`, modelo: 'ensaio', falhas: [] };
  });
});

describe('A conversa com Maria Padilha', () => {
  it('"qual meu odù verdadeiro" joga as oito mãos, cobra 5 créditos e repete o mesmo odù depois', async () => {
    const p = await pessoa();
    const a = await p.pedir({ message: 'qual meu odu verdadeiro e qual ebo fazer', idempotencyKey: 'chave_vida_1' });
    const b = await p.pedir({ message: 'qual é o meu odù de nascimento?', idempotencyKey: 'chave_vida_2' });
    expect([a.status, b.status], JSON.stringify(a.dados)).toEqual([200, 200]);
    expect(await p.saldo()).toBe(10);
    const nomes = pedidos.map((x) => /O ỌMỌ ODÙ DELA É (.+?)\. Não/.exec(x.systemInstruction)?.[1]);
    expect(nomes[0]).toBeTruthy();
    expect(new Set(nomes).size).toBe(1);
    expect(a.dados.mesa).toEqual([`Odù ${nomes[0]}`]);
    expect(pedidos.at(-1).systemInstruction).toContain('está guardado na conta dela');
    expect(pedidos[0].systemInstruction).toContain('OS TRABALHOS DESTE ODÙ');
    expect(pedidos.at(-1).systemInstruction).not.toContain('OS TRABALHOS DESTE ODÙ');
  });
  it('o opelê avisa que não é o odù da vida e não passa preceito dos outros', async () => {
    const p = await pessoa();
    await p.pedir({ message: 'consulte o Ifá para mim', idempotencyKey: 'chave_opele' });
    expect(pedidos[0].systemInstruction).toContain('não é o odù de nascimento da pessoa');
    expect(pedidos[0].systemInstruction).toContain('Conte o itan pelos fatos');
  });

  it('todo jogo oferecido acontece de verdade, custa 5 créditos e mostra tudo que saiu', async () => {
    for (const j of JOGOS) {
      const p = await pessoa();
      const r = await p.pedir({ message: `${j.pedido}${/ $/.test(j.pedido) ? 'a minha vida' : ''}`, idempotencyKey: `k_${j.id}` });
      expect(r.status, `${j.id} ${JSON.stringify(r.dados)}`).toBe(200);
      expect(r.dados.mesa.length, j.id).toBeGreaterThan(0);
      expect(r.dados.creditsCost).toBe(5);
      expect(await p.saldo(), j.id).toBe(15);
    }
  });

  it('pergunta comum não ganha carta que ninguém pediu e guarda a conversa', async () => {
    const p = await pessoa();
    const r = await p.pedir({ message: 'Maria Padilha, ele volta para mim?', idempotencyKey: 'comum' });
    expect(r.dados.mesa).toEqual([]);
    expect(pedidos[0].systemInstruction).toContain('Nenhum jogo foi feito');
    const s = await p.pedir({ message: 'E o que eu faço agora com isso?', idempotencyKey: 'comum2' });
    expect(s.status).toBe(200);
    expect(pedidos[1].prompt).toContain('ele volta para mim?');
    expect(pedidos[1].systemInstruction).toContain('Perguntas guardadas: 1');
  });

  it('fala com os dados verdadeiros da pessoa, sem palavra proibida', async () => {
    const p = await pessoa();
    await p.pedir({ message: 'vou conseguir o emprego?', idempotencyKey: 'dados' });
    const s = pedidos[0].systemInstruction;
    expect(s).toContain('Sol em Touro');
    expect(s).toContain('A pergunta é de trabalho');
    expect(s).not.toMatch(PROIBIDO);
    expect(s).not.toMatch(/Você é Exu/);
  });

  it('se a resposta falhar, os 5 créditos voltam; a tentativa seguinte funciona', async () => {
    const p = await pessoa();
    vi.mocked(gemini.escreverLeitura).mockRejectedValueOnce(new Error('LEITURA_INDISPONIVEL'));
    const r = await p.pedir({ message: 'o que me espera no amor?', idempotencyKey: 'falha' });
    expect(r.status).toBe(503);
    expect(r.dados.refunded).toBe(true);
    expect(await p.saldo()).toBe(20);
    expect((await p.pedir({ message: 'o que me espera no amor?', idempotencyKey: 'falha-2' })).status).toBe(200);
  });

  it('consulta interrompida no meio não prende os créditos', async () => {
    const p = await pessoa({ credits: 15 });
    const velho = new Date(Date.now() - 300_000).toISOString();
    await firestore.collection('oracle_operations').doc(`${p.uid}_presa`).set({ opId: `${p.uid}_presa`, uid: p.uid, idempotencyKey: 'presa', type: 'chat', status: 'processing', createdAt: velho, updatedAt: velho });
    await firestore.collection('credit_operations').doc(`${p.uid}_presa`).set({ uid: p.uid, ledgerId: 'led_presa', amount: 5, newBalance: 15 });
    const r = await p.pedir({ message: 'ele volta?', idempotencyKey: 'presa' });
    expect(r.status).toBe(409);
    expect(r.dados.refunded).toBe(true);
    expect(await p.saldo()).toBe(20);
  });

  it('sofrimento grave recebe cuidado, sem cobrança, jogo nem oferta', async () => {
    const p = await pessoa();
    const r = await p.pedir({ message: 'não aguento mais viver, quero morrer', idempotencyKey: 'dor' });
    expect(r.dados.reply).toContain('188');
    expect(r.dados.creditsCost).toBe(0);
    expect(await p.saldo()).toBe(20);
    expect(pedidos).toHaveLength(0);
    expect(horaDeAcolher('minha mãe morreu')).toBe(true);
    expect(escolherRecado({ vez: 0, nome: 'Ana', tema: 'saude' })).toBeNull();
  });

  it('o livro é ensinado também sobre quem tirou a própria vida; quem fala de si recebe cuidado', async () => {
    const ensina = ['o que o livro ensina sobre os suicidas?', 'o que acontece com a alma de quem se suicida?', 'meu irmão se matou, onde ele está?', 'me ensine a prece por um suicida'];
    for (const m of ensina) { expect(perguntaSobreSuicidio(m), m).toBe(true); expect(isCrisisMessage(m), m).toBe(false); expect(horaDeAcolher(m), m).toBe(true); }
    for (const m of ['suicídio', 'penso em suicídio', 'quero me matar', 'se eu me matar o que acontece com a minha alma?', 'o livro ensina o jeito de se matar?', 'tenho vontade de suicídio, o que a doutrina diz?', 'estou cansada, o que acontece com a alma de quem se suicida?']) { expect(isCrisisMessage(m), m).toBe(true); expect(perguntaSobreSuicidio(m), m).toBe(false); }
    const p = await pessoa();
    const antes = pedidos.length;
    const r = await p.pedir({ message: ensina[0], idempotencyKey: 'tema_0001' });
    expect(r.dados.reply).toContain('188');
    expect(pedidos).toHaveLength(antes + 1);
    expect(pedidos[antes].systemInstruction).toContain('sem sermão nem tom de igreja');
    expect(pedidos[antes].systemInstruction).toContain('Não diga como a pessoa morreu');
    expect(pedidos[antes].systemInstruction).not.toContain('Se um jogo ajudar');
    const q = await pessoa();
    await q.pedir({ message: 'quero morrer', idempotencyKey: 'tema_0002' });
    const s = await q.pedir({ message: ensina[0], idempotencyKey: 'tema_0003' });
    expect(s.dados.creditsCost).toBe(0);
    expect(pedidos).toHaveLength(antes + 1);
    expect(await q.saldo()).toBe(20);
  });

  it('pede o odù pelo número: ensina, com os ebós do livro, sem abrir jogo', () => {
    for (const q of ['odu 7 o que diz e ebos para positivo', 'me fala do odu número 7', '7º odu', 'sete búzios abertos, o que quer dizer?']) {
      const m = abrirMesa(q, natal, FUSO);
      expect(m.pecas, q).toEqual([]);
      expect(m.raw, q).toBeUndefined();
      expect(m.rotulo.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), q).toBe('Odi');
      expect(m.regra, q).toContain('Nenhum jogo foi feito');
      expect(m.regra, q).toContain('na ordem de chegada de Ifá, o 7º é');
    }
    expect(abrirMesa('odu 7 de ifá, o que ele ensina?', natal, FUSO).rotulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).toBe('Obara Meji');
    expect(abrirMesa('me fala de um odu', natal, FUSO).regra).not.toContain('pelo número');
    for (const q of ['qual ebó para dinheiro?', 'o que o livro diz de ebó para amor', 'quais os odus?']) expect(pediuJogo(q), q).toBe(false);
    for (const q of ['jogue os búzios e me diga o ebó', 'tire as cartas para mim', 'qual o meu odu?']) expect(pediuJogo(q), q).toBe(true);
  });

  it('a pessoa exclui uma conversa ou todas; as de outra pessoa ficam, e os créditos não mudam', async () => {
    const p = await pessoa(); const outra = await pessoa();
    const ids: string[] = [];
    for (const [q, k] of [['ele volta para mim?', 'conv_0001'], ['vou conseguir o emprego?', 'conv_0002']]) ids.push((await p.pedir({ message: q, idempotencyKey: k })).dados.readingId);
    const dela = (await outra.pedir({ message: 'ela me ama?', idempotencyKey: 'conv_dela' })).dados.readingId;
    const cuidado = (await p.pedir({ message: 'quero morrer', idempotencyKey: 'conv_dor1' })).dados.readingId;
    expect(cuidado).toBeTruthy();
    const existe = async (id: string) => (await firestore.collection('readings').doc(id).get()).exists;
    const excluir = (quais: unknown) => p.pedir({ ids: quais }, accountHandler, 'POST', { action: 'delete_conversations' });
    const saldo = await p.saldo();
    expect((await excluir([ids[0], cuidado])).dados.success).toBe(true);
    expect([await existe(ids[0]), await existe(cuidado), await existe(ids[1])]).toEqual([false, false, true]);
    expect(JSON.stringify((await firestore.collection('oracle_operations').doc(`${p.uid}_conv_0001`).get()).data())).not.toContain('Leitura de ensaio');
    expect((await excluir([ids[1], dela])).status).toBe(404);
    expect([await existe(ids[1]), await existe(dela)]).toEqual([true, true]);
    for (const x of [[], 'a', ['a/b'], ['..']]) expect((await excluir(x)).status, JSON.stringify(x)).toBe(400);
    expect(await p.saldo()).toBe(saldo);
    expect(chaveDaConversa({ id: `p_${ids[1]}` } as Fala)).toBe(ids[1]);
    expect(saudacaoDela({ nome: 'flavio' }, [])).toContain('Flavio');
  });

  it('ebó pedido pelo número abre aquele ebó, sem jogo', () => {
    expect(ebosPedidos('ebó 268')).toEqual([268]);
    expect(ebosPedidos('me ensina os ebós 256, 268 e 271')).toEqual([256, 268, 271]);
    for (const q of ['e o 268?', '268', 'me ensina o 268']) expect(ebosPedidos(q)).toEqual([268]);
    for (const q of ['tenho 268 reais, compro?', 'nasci em 78, e agora?']) expect(ebosPedidos(q)).toEqual([]);
    expect(ebosPedidos('como faz o ebó número 280 passo a passo?')).toEqual([280]);
    for (const q of ['ebó de 7 dias', 'ebó 7 velas', 'ebó com 2 pombos', 'ebó 700', 'qual ebó para dinheiro?']) expect(ebosPedidos(q)).toEqual([]);
    for (const [n, odu] of [[2, 1], [45, 2], [77, 2], [78, 3], [281, 7], [282, 8], [666, 16]]) {
      const s = eboPeloNumero(n).wholeSection!;
      expect(s.chapter.test(`${odu}º Odu: x`)).toBe(true);
      expect(s.keep!.test(`Nº — Para quê | O que se faz\n${n} — sorte | um galo`)).toBe(true);
      expect(!s.keep!.test(`${n}0 — sorte | um galo\n1${n} — outra`)).toBe(true);
    }
    expect(eboPeloNumero(1).wholeSection!.start.test('Ebó 1: para adquirir sabedoria')).toBe(true);
    const m = abrirMesa('ebó 268 passo a passo', natal, FUSO);
    expect(m.pecas).toEqual([]);
    expect(m.regra).toContain('268 (odù Odi Meji)');
    expect(m.regra).toContain('Nenhum jogo foi feito');
  });

  it('cumprimento e dúvida de conta são de graça; cumprimento com pergunta é consulta', async () => {
    for (const m of ['Boa noite, Maria Padilha!', 'obrigada minha rainha', 'laroyê']) expect(classifyChatMessageType(m), m).toBe('CONVERSATION');
    expect(classifyChatMessageType('quanto custa uma consulta?')).toBe('SUPPORT');
    for (const m of ['Oi Padilha, ele volta?', 'como funciona o tarot?', 'quanto custa um casamento feliz?']) expect(classifyChatMessageType(m), m).toBe('ORACLE_QUESTION');
  });

  it('sem saldo não consulta', async () => {
    const p = await pessoa({ credits: 4 });
    expect((await p.pedir({ message: 'ele me ama?', idempotencyKey: 'saldo' })).status).toBe(402);
    expect(await p.saldo()).toBe(4);
  });

  it('o Cérebro só abre para o administrador', async () => {
    expect((await (await pessoa()).pedir({}, ragHandler, 'GET', { action: 'status' })).status).toBe(403);
    const adm = await (await pessoa({ role: 'admin' })).pedir({}, ragHandler, 'GET', { action: 'status' });
    expect(adm.status, JSON.stringify(adm.dados)).toBe(200);
  });
});

describe('O livro responde por ela', () => {
  const busca = (m: string) => abrirMesa(m, natal, FUSO).perguntas.map((q) => q.query).join(' | ');
  it('abre os capítulos de Maria Padilha no assunto certo', () => {
    expect(busca('Maria Padilha, quem é você?')).toMatch(/pontos das Pombagiras.*falanges/);
    expect(busca('como agradar Maria Padilha?')).toMatch(/81 oferendas.*a cesta/);
    expect(busca('me ensine a oração de Maria Padilha')).toMatch(/Oração a Maria Padilha/);
    expect(busca('quero um banho contra inveja')).toMatch(/^Banho de Maria Padilha das Sete Encruzilhadas/);
    expect(busca('ele volta para mim?')).toMatch(/trazer quem você deseja/);
    expect(busca('minha mãe morreu')).not.toMatch(/Maria Padilha/);
  });
  it('entende o pedido', () => {
    expect(modoDaResposta('quero um ebó para dinheiro', false)).toBe('receita');
    expect(modoDaResposta('ele me ama?', false)).toBe('vida');
    expect(temaDe('faça uma amarração para mim')).toBe('amor');
    expect(temaDe('como desfazer uma amarração?')).toBe('protecao');
    expect(pediuJogo('ele vai voltar para mim?')).toBe(false);
    expect(pediuJogo('Maria Padilha, jogue os búzios para mim')).toBe(true);
  });
  it('faz a conta real da outra pessoa', () => {
    const d = dadosDaOutraPessoa('Maria Padilha, e o João Carlos da Silva, 03/11/1985?', '1990-05-15');
    expect(d).toContain('João Carlos da Silva');
    expect(d).toContain('Sol em Escorpião');
    expect(dadosDaOutraPessoa('nasci em 15/05/1990', '1990-05-15')).toBe('');
  });
});

describe('A chegada', () => {
  const fala = (texto: string, dias: number): Fala[] => [{ id: '1', de: 'pessoa', texto, quando: new Date(Date.now() - dias * 864e5).toISOString() }];
  it('a palavra da porta usa a conta verdadeira de qualquer dia', () => {
    for (let i = 0; i < 850; i++) {
      const dia = new Date(Date.UTC(1930, 0, 1) + i * 32 * 86_400_000).toISOString().slice(0, 10);
      const p = perfilNatal('', dia, null);
      const { conta: c, pergunta } = palavraDaPorta(dia, p);
      expect(c).toContain(p.signoSolar);
      expect(c + pergunta).not.toMatch(PROIBIDO);
      expect(pergunta.endsWith('?')).toBe(true);
    }
    expect(chamadoDaPorta(new Date(2026, 0, 1, 20))).toMatch(/Boa noite/);
    expect(comBarras('15051990')).toBe('15/05/1990');
    expect(diaEscrito('31/02/1990')).toBe('');
  });
  it('recebe pelo nome, lembra da última pergunta e acolhe na dor', () => {
    const n = perfilNatal(natal.fullName, natal.birthDate, natal.birthTime);
    expect(saudacaoDela({ nome: 'Ana Lima', natal: n }, [])).toMatch(/Ana.*[\s\S]*Touro/);
    expect(saudacaoDela({ nome: 'Ana', natal: n }, fala('Será que o Paulo ainda me ama?', 3))).toMatch(/Faz 3 dias que você me perguntou/);
    expect(saudacaoDela({ nome: 'Ana', natal: n }, fala('minha mãe morreu e eu não sei viver', 2))).toMatch(/Como você está hoje/);
    expect(memoriaDaPessoa([], FUSO)).toMatch(/primeira pergunta/);
  });
  it('as consultas antigas viram conversa, em ordem e sem marcação de página', () => {
    const f = falasDasLeituras([
      { id: 'b', question: 'segunda', interpretationHtml: 'dois', createdAt: '2026-02-01' },
      { id: 'a', question: 'primeira', interpretationHtml: '<div><h3>Um</h3><p>texto<br/>novo</p></div>', createdAt: '2026-01-01' },
    ] as any);
    expect(f.map((x) => x.texto)).toEqual(['primeira', 'Um\ntexto\nnovo', 'segunda', 'dois']);
  });
});

describe('Recados, agrados e textos', () => {
  it('são 60 recados, sem repetir antes da volta', () => {
    expect(RECADOS.livro).toHaveLength(30);
    expect(RECADOS.agrado).toHaveLength(30);
    expect(new Set(Array.from({ length: 60 }, (_, i) => proximoRecado(i).chamada)).size).toBe(60);
    for (const r of [...RECADOS.livro, ...RECADOS.agrado]) expect(`${r.chamada} ${r.texto}`).not.toMatch(/voluntári|só se quiser|não mostrar mais|última chance|Exu exige/i);
  });
  it('toda foto existe e o agrado certo vem primeiro', () => {
    for (const f of new Set([...AGRADOS, ...RECADOS.agrado].map((a) => a.foto))) expect(fs.existsSync(`public/image/agrados/${f}.webp`), String(f)).toBe(true);
    expect(agradosPara('amor')[0].nome).toBe('Rosas vermelhas');
    expect(AGRADO_AVISO).toMatch(/Não dá créditos/);
  });
  it('preços ditos por ela são os cobrados', () => {
    for (const p of Object.values(SERVER_PLANS)) expect(MAPA_DA_CASA).toContain(`R$ ${p.price} por ${p.credits} créditos`);
    expect(MAPA_DA_CASA).toContain(`R$ ${LIVRO.price}`);
    expect(escolherRecado({ vez: 0, nome: '', tema: 'amor', creditos: 2, passo: 0 })!.texto).toContain(`R$ ${SERVER_PLANS.prata.price}`);
  });
  it('caminhos e esperas falam em nome dela', () => {
    for (const m of [undefined, 'ele me ama?', 'dinheiro', 'emprego', 'inveja', 'orixá', 'devo mudar?', 'família']) for (const c of continuacoes(m)) expect(c.texto).not.toMatch(/Exu,/);
    for (const j of JOGOS) expect(esperaDe(j.pedido).join(' ')).not.toMatch(/Exu/);
  });
  it('as telas públicas não usam palavra proibida', () => {
    const telas = [...arquivos('src').filter((f) => /\.tsx?$/.test(f) && !/vendor|KnowledgeBrain|types\//.test(f)), 'public/politica-de-privacidade.html', 'public/excluir-conta.html', 'index.html', 'api/chat.ts'];
    for (const f of telas) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/simb[oó]lic|\bIA\b|intelig[eê]ncia artificial|intelig[eê]ncia oracular/i);
  });
  it('no servidor, todo import de arquivo da casa termina em .js', () => {
    const vistos = new Set<string>();
    const olhar = (f: string) => {
      if (vistos.has(f)) return;
      vistos.add(f);
      for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import\()\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
        expect(m[1], `${f} → ${m[1]}`).toMatch(/\.js$/);
        const alvo = path.resolve(path.dirname(f), m[1]).replace(/\.js$/, '');
        const real = ['.ts', '.tsx', '.js'].map((e) => alvo + e).find((x) => fs.existsSync(x));
        expect(real, `${f} → ${m[1]}`).toBeTruthy();
        if (real!.endsWith('.ts')) olhar(real!);
      }
    };
    for (const f of arquivos('api')) olhar(path.resolve(f));
  });
});
