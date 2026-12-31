import type { Request, Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';
import { ChatMessageSchema } from '../serverlib/validation/schemas.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { dorRecente, palavraDela } from '../serverlib/palavra.js';
import { checkRateLimit } from '../serverlib/services/rateLimiter.js';
import { careReply, isCrisisMessage, perguntaSobreSuicidio } from '../serverlib/services/careService.js';
import { debitCredits, refundCredits } from '../serverlib/services/creditService.js';
import { acquireOperation, completeOperation, failOperation, type OracleOperationRecord } from '../serverlib/services/operationService.js';
import { logger } from '../serverlib/services/logger.js';
import { saveOracleReading } from '../src/oraculos/readingStorage.js';
import { getTemporalContext } from '../src/oraculos/temporalEngine.js';
import { ORACLE_QUESTION_COST, INSUFFICIENT_CREDITS_MESSAGE } from '../src/config/pricing.js';
import type { OracleReadingRecord, UserProfile } from '../src/types/spiritual.js';

export type ChatMessageType = 'CONVERSATION' | 'SUPPORT' | 'ORACLE_QUESTION' | 'ORACLE_FOLLOWUP';

const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Só é conversa de graça quando não sobra pergunta: "Oi Padilha, ele volta?" é consulta, não cumprimento. */
const CORTESIA = /\b(oi+|ola|salve|laroye|mojuba|sarava|bom dia|boa tarde|boa noite|boa madrugada|tudo bem|tudo bom|como vai|como (voce|vc|a senhora) esta|(voce|vc) esta bem|obrigad[oa]|grat[oa]|gratidao|valeu|axe|amem|tchau|ate mais|ate logo|por tudo|pel[ao] (ajuda|resposta|conselho|atencao)|muito|maria|padilha|rainha|dona|senhora|minha|meu|sua|seu|comadre|voce|vc|a|e|o)\b/g;
const DE_CONTA = /\bquanto custa\b.*\b(consult\w*|credito\w*|pergunt\w*)|\b(comprar|valor|preco|pacote|plano|planos|recarga) (d[eo]s? )?creditos?\b|\bpolitica de privacidade\b|\bajuda com a (minha )?conta\b|\bsuporte\b|\bmeu pagamento\b|\bmeus creditos\b/;

export function classifyChatMessageType(message: string, historyLength: number = 0): ChatMessageType {
  const t = plano(message);
  if (DE_CONTA.test(t)) return 'SUPPORT';
  if (historyLength > 0 && /\b(primeira|segunda|terceira|ess[ae]|naquela|aquela) carta\b|\bexplique melhor\b|\bo que significa essa\b|\bsobre essa resposta\b/.test(t)) return 'ORACLE_FOLLOWUP';
  if (!t.replace(CORTESIA, ' ').replace(/[^a-z0-9]/g, '')) return 'CONVERSATION';
  return 'ORACLE_QUESTION';
}

const SUPORTE = 'Cada consulta usa 5 créditos. A Recarga tem o plano Prata, R$ 50 por 30 créditos; o Ouro, R$ 100 por 65; e o Diamante, R$ 150 por 110. O pagamento é pelo Mercado Pago.\n\nSe o problema é com a sua conta ou com um pagamento, toque em **Suporte**, aqui embaixo, e conte o que houve.';

function cumprimento(user: UserProfile, message: string): string {
  const t = plano(message);
  const nome = (user.fullName || '').split(' ')[0];
  if (/\b(obrigad[oa]|grat[oa]|gratidao|valeu)\b/.test(t)) return `Recebo a sua gratidão${nome ? `, ${nome}` : ''}. Vá em paz, e volte quando o coração pedir.`;
  if (/\b(tchau|ate mais|ate logo)\b/.test(t)) return `Vá com firmeza${nome ? `, ${nome}` : ''}. Quando precisar, é só chamar o meu nome.`;
  return `Laroyê! ${getTemporalContext(user.timezone || 'America/Sao_Paulo').greeting}${nome ? `, ${nome}` : ''}. Estou aqui. Conte o que pesa no seu coração.`;
}

/** Se o servidor caiu no meio da consulta, ela não fica presa: passado o tempo máximo, os créditos voltam. */
const CONSULTA_PERDIDA_MS = 120_000;
async function devolverConsultaPerdida(uid: string, chave: string, op: OracleOperationRecord): Promise<number | null> {
  if (Date.now() - new Date(op.updatedAt).getTime() < CONSULTA_PERDIDA_MS) return null;
  const debito = await firestore.collection('credit_operations').doc(`${uid}_${chave}`).get();
  await failOperation(uid, chave, 'CONSULTA_INTERROMPIDA', debito.data?.()?.ledgerId);
  if (!debito.exists) return -1;
  const { ledgerId, amount } = debito.data();
  return (await refundCredits({ uid, amount, referenceId: ledgerId, reason: 'Consulta interrompida antes da resposta.' })).newBalance;
}

export default async function handler(req: Request, res: Response) {
  const inicio = Date.now();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  const authReq = req as AuthenticatedRequest;
  if (!(await requireAuth(authReq, res))) return;
  const user = authReq.user!;
  const correlationId = authReq.correlationId;

  const limite = await checkRateLimit(`chat_${user.uid}`, 25, 60 * 1000);
  if (!limite.allowed) {
    return res.status(429).json({ error: 'Muitas mensagens em sequência. Aguarde alguns instantes.', code: 'RATE_LIMITED', retryAfterMs: limite.resetInMs });
  }

  const lido = ChatMessageSchema.safeParse(req.body);
  if (!lido.success) {
    return res.status(400).json({ error: 'A pergunta precisa ter de 1 a 2.000 letras.', code: 'INVALID_REQUEST', details: lido.error.format() });
  }
  const { message, history } = lido.data;
  const chave = lido.data.idempotencyKey?.trim() || '';

  const guardar = (extra: Partial<OracleReadingRecord> & { interpretationHtml: string }) => {
    const id = `read_chat_${crypto.randomUUID()}`;
    const registro = {
      id, readingId: id, uid: user.uid, oracleType: 'conversa', question: message, rawResult: {}, practicalAdvice: '',
      modelUsed: '', fallbackLevel: 0, creditCost: 0, createdAt: new Date().toISOString(), timezone: user.timezone || 'America/Sao_Paulo', ...extra,
    } as OracleReadingRecord;
    return saveOracleReading(registro, extra.creditCost ? chave : undefined);
  };

  // Sofrimento grave não vira consulta nem cobrança: a resposta é de cuidado e não gasta créditos.
  if (isCrisisMessage(message) || (perguntaSobreSuicidio(message) && (await dorRecente(user.uid)))) {
    const reply = careReply(message);
    const guardada = await guardar({ interpretationHtml: reply }).catch((e) => { logger.warn('Conversa de cuidado não foi guardada', { error: String(e) }); return null; });
    return res.status(200).json({ reply, creditsCost: 0, newCreditsBalance: user.credits, messageType: 'CONVERSATION', ...(guardada ? { readingId: guardada.readingId } : {}) });
  }

  const messageType = classifyChatMessageType(message, history?.length || 0);
  if (messageType === 'SUPPORT' || messageType === 'CONVERSATION') {
    return res.status(200).json({ reply: messageType === 'SUPPORT' ? SUPORTE : cumprimento(user, message), creditsCost: 0, newCreditsBalance: user.credits, messageType });
  }

  if (!chave) {
    return res.status(400).json({ error: 'Não foi possível identificar esta consulta. Atualize a página e envie de novo.', code: 'MISSING_IDEMPOTENCY_KEY' });
  }

  // Uma chave por consulta: a mesma chave devolve a mesma resposta, sem cobrar nem jogar de novo.
  const op = await acquireOperation(user.uid, chave, 'chat');
  if (op.status === 'completed') return res.status(200).json({ ...op.operation.resultPayload, newCreditsBalance: user.credits, isCached: true });
  if (op.status === 'failed' && op.operation.ledgerId) {
    // A devolução pode ter falhado naquela hora: ela é refeita aqui, e só entra uma vez.
    const volta = await refundCredits({ uid: user.uid, amount: ORACLE_QUESTION_COST, referenceId: op.operation.ledgerId, reason: 'A resposta não pôde ser concluída.' }).catch(() => null);
    if (volta) user.credits = (await firestore.collection('users').doc(user.uid).get()).data()?.credits ?? user.credits;
  }
  if (op.status === 'failed') return res.status(409).json({ error: 'Esta tentativa foi encerrada. Envie a pergunta de novo.', code: 'OPERATION_PREVIOUSLY_FAILED', newCreditsBalance: user.credits });
  if (op.status === 'processing') {
    const saldo = await devolverConsultaPerdida(user.uid, chave, op.operation).catch(() => null);
    if (saldo === null) return res.status(409).json({ error: 'Maria Padilha ainda está respondendo. Aguarde um instante.', code: 'OPERATION_IN_PROGRESS' });
    return res.status(409).json({ error: 'A consulta foi interrompida e nenhum crédito ficou gasto. Envie a pergunta de novo.', code: 'OPERATION_PREVIOUSLY_FAILED', refunded: true, newCreditsBalance: saldo < 0 ? user.credits : saldo });
  }

  const custo = ORACLE_QUESTION_COST;
  const semSaldo = async () => {
    await failOperation(user.uid, chave, 'INSUFFICIENT_CREDITS');
    return res.status(402).json({ error: INSUFFICIENT_CREDITS_MESSAGE, code: 'INSUFFICIENT_CREDITS' });
  };
  if (user.credits < custo) return semSaldo();

  let debito: Awaited<ReturnType<typeof debitCredits>>;
  try {
    debito = await debitCredits({ uid: user.uid, amount: custo, type: 'chat', description: 'Consulta com Maria Padilha', idempotencyKey: chave });
  } catch (err: any) {
    if (err.message === 'INSUFFICIENT_CREDITS') return semSaldo();
    await failOperation(user.uid, chave, err.message || 'DEBIT_FAILED');
    logger.error('Error debiting credits for chat', err, correlationId);
    return res.status(500).json({ error: 'Não foi possível abrir a consulta agora. Nenhum crédito foi gasto.' });
  }

  try {
    const palavra = await palavraDela({ ...user, credits: debito.newBalance }, message, inicio);
    const registro = await guardar({
      interpretationHtml: palavra.texto, oracleType: palavra.tipo, rawResult: palavra.raw || {}, creditCost: custo, ...(palavra.mesa.length ? { mesa: palavra.mesa } : {}),
    });
    const resposta = {
      reply: palavra.texto,
      mesa: palavra.mesa,
      creditsCost: custo,
      newCreditsBalance: debito.newBalance,
      messageType,
      readingId: registro.readingId,
      createdAt: registro.createdAt,
    };
    await completeOperation(user.uid, chave, { readingId: registro.readingId, ledgerId: debito.ledgerId, resultPayload: resposta });
    return res.status(200).json(resposta);
  } catch (err: any) {
    logger.error('Consulta sem resposta: devolvendo os créditos', err, correlationId);
    await failOperation(user.uid, chave, err.message || 'AI_FAILED', debito.ledgerId);
    const devolvido = await refundCredits({ uid: user.uid, amount: custo, referenceId: debito.ledgerId, reason: 'A resposta não pôde ser concluída.' }).catch((e) => {
      logger.error('Falha ao devolver créditos da consulta', e, correlationId);
      return null;
    });
    return res.status(503).json({
      error: devolvido
        ? 'Não consegui completar a sua resposta agora. Os 5 créditos já voltaram para você: envie a pergunta de novo.'
        : 'Não consegui completar a sua resposta agora. Toque em Suporte para receber os seus 5 créditos de volta.',
      code: 'AI_TEMPORARILY_UNAVAILABLE',
      refunded: Boolean(devolvido),
      ...(devolvido ? { newCreditsBalance: devolvido.newBalance } : {}),
    });
  }
}
