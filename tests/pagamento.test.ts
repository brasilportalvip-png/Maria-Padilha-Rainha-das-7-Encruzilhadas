import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import account from '../api/account.js';
import chat from '../api/chat.js';
import createPayment from '../api/create-payment.js';
import webhook from '../api/mercadopago-webhook.js';
import specialOrder from '../api/special-order.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { siteUrl } from '../serverlib/services/paymentService.js';

const call = async (handler: any, req: any) => {
  let code = 0;
  let json: any;
  const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json(b: any) { json = b; return this; } };
  await handler({ method: 'POST', query: {}, body: {}, headers: {}, socket: {}, ...req }, res);
  return { code, json };
};
const as = (uid: string) => ({ authorization: `Bearer test_token_${uid}` });
const db = (col: string, id: string) => firestore.collection(col).doc(id);
const person = (uid: string, extra = {}) => ({ uid, fullName: 'Ana Souza', email: `${uid}@x.com`, birthDate: '1990-05-15', credits: 7, isBlocked: false, role: 'user', createdAt: '2026-01-01', ...extra });

describe('Pagamento: nenhuma compra se perde', () => {
  const orderId = `ord_${crypto.randomUUID()}`;
  let payment: any;
  let apiStatus = 200;
  beforeEach(async () => {
    apiStatus = 200;
    payment = { id: 777, status: 'approved', currency_id: 'BRL', transaction_amount: 50, external_reference: orderId };
    vi.stubEnv('MERCADO_PAGO_ACCESS_TOKEN', 'token-de-teste');
    vi.stubEnv('MERCADO_PAGO_WEBHOOK_SECRET', 'segredo');
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: apiStatus === 200, status: apiStatus,
      json: async () => (String(url).includes('/search') ? { results: payment ? [payment] : [] } : payment),
    }));
    payment.id = Math.floor(Math.random() * 1e9);
    await db('users', 'comprador').set(person('comprador'));
    await db('payment_orders', orderId).set({ orderId, uid: 'comprador', planId: 'prata', expectedAmount: 50, expectedCredits: 30, currency: 'BRL', status: 'pending' });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  const notify = (over: any = {}, ageMs = 0) => {
    const ts = String(Math.floor((Date.now() - ageMs) / 1000));
    const v1 = crypto.createHmac('sha256', 'segredo').update(`id:${payment.id};request-id:r1;ts:${ts};`).digest('hex');
    return call(webhook, { headers: { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': 'r1' }, body: { id: 999, type: 'payment', data: { id: String(payment.id) } }, ...over });
  };
  const credits = async () => (await db('users', 'comprador').get()).data().credits;

  it('credita uma única vez, mesmo com aviso repetido horas depois', async () => {
    expect((await notify()).json.credited).toBe(true);
    expect((await notify({}, 6 * 3600_000)).json.alreadyCredited).toBe(true);
    expect(await credits()).toBe(37);
  });
  it('aviso falso é recusado', async () => {
    expect((await notify({ headers: { 'x-signature': 'ts=1,v1=aa', 'x-request-id': 'r1' } })).code).toBe(401);
    expect(await credits()).toBe(7);
  });
  it('se o Mercado Pago estiver fora, pede para avisar de novo', async () => {
    apiStatus = 500;
    expect((await notify()).code).toBe(503);
  });
  it('aviso que não é de pagamento é ignorado, sem erro', async () => {
    expect((await call(webhook, { query: { topic: 'merchant_order', id: '5' } })).json.reason).toBe('not_a_payment');
  });
  it('sem aviso nenhum, a volta para o site confere e libera', async () => {
    const r = await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } });
    expect(r.json).toMatchObject({ credited: true, credits: 30, newCreditsBalance: 37 });
    await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } });
    expect(await credits()).toBe(37);
  });
  it('valor diferente ou pedido de outra pessoa não credita', async () => {
    payment.transaction_amount = 1;
    expect((await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } })).json.credited).toBe(false);
    expect((await call(createPayment, { headers: as('outro'), body: { action: 'check_order', orderId } })).code).toBe(404);
    expect(await credits()).toBe(7);
  });
  it('recusado aparece como recusado', async () => {
    payment.status = 'rejected';
    expect((await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } })).json).toMatchObject({ credited: false, providerStatus: 'rejected' });
  });
  it('jogo com o Cigano também é conferido sem depender do aviso', async () => {
    const id = `esp_${crypto.randomUUID().replace(/-/g, '')}`;
    await db('special_orders', id).set({ orderId: id, uid: 'comprador', planId: 'tarot-reino-encantado', expectedAmount: 290, status: 'pending' });
    const { getSpecialPlan, TAROT_PLAN } = await import('../serverlib/specialPlans.js');
    await db('special_orders', id).set({ orderId: id, uid: 'comprador', planId: TAROT_PLAN.id, expectedAmount: getSpecialPlan(TAROT_PLAN.id)!.price, status: 'pending' });
    payment.external_reference = id;
    payment.transaction_amount = TAROT_PLAN.price;
    expect((await call(specialOrder, { method: 'GET', query: { id } })).json.data.paid).toBe(true);
  });
  it('na produção nunca manda o cliente para localhost', () => {
    vi.stubEnv('PUBLIC_SITE_URL', '');
    vi.stubEnv('APP_BASE_URL', '');
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(siteUrl()).toBe('https://maria-padilha-rainha-das-7-encruzil.vercel.app');
    vi.stubEnv('PUBLIC_SITE_URL', 'https://meusite.com/');
    expect(siteUrl()).toBe('https://meusite.com');
  });
});

describe('Créditos e conta', () => {
  it('devolução que falhou na hora é feita no reenvio, uma vez só', async () => {
    const uid = `volta_${crypto.randomUUID()}`;
    await db('users', uid).set(person(uid, { credits: 2 }));
    await db('oracle_operations', `${uid}_chave123`).set({ opId: `${uid}_chave123`, uid, idempotencyKey: 'chave123', type: 'chat', status: 'failed', ledgerId: 'led_x', createdAt: '2026-01-01', updatedAt: '2026-01-01' });
    for (let i = 0; i < 2; i++) {
      const r = await call(chat, { headers: as(uid), body: { message: 'ele volta para mim?', idempotencyKey: 'chave123' } });
      expect(r.json).toMatchObject({ code: 'OPERATION_PREVIOUSLY_FAILED', newCreditsBalance: 7 });
    }
    expect((await db('users', uid).get()).data().credits).toBe(7);
  });
  it('excluir a conta também desliga o pedido do jogo com o profissional', async () => {
    const uid = `sai_${crypto.randomUUID()}`;
    await db('users', uid).set(person(uid));
    await db('special_orders', `esp_${uid}`).set({ orderId: `esp_${uid}`, uid, userEmail: `${uid}@x.com`, status: 'paid' });
    expect((await call(account, { headers: as(uid), query: { action: 'delete_account' }, body: { confirmation: 'QUERO_EXCLUIR_MINHA_CONTA' } })).json.success).toBe(true);
    expect(JSON.stringify((await db('special_orders', `esp_${uid}`).get()).data())).not.toContain('@x.com');
    expect((await db('users', uid).get()).exists).toBe(false);
  });
});
