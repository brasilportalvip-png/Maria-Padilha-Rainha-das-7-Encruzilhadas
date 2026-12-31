import type { OracleReadingRecord } from '../types/spiritual.js';
import type { Fala } from './caminhos.js';

/** Leituras antigas foram guardadas com marcação de página; na conversa vai só o texto. */
const semMarcacao = (t: string) => t.replace(/<(br|\/p|\/h\d|\/li)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();

/** As consultas guardadas, em forma de conversa e na ordem em que aconteceram. */
export function falasDasLeituras(leituras: Array<Partial<OracleReadingRecord>>): Fala[] {
  return leituras
    .filter((l) => l.question && l.interpretationHtml && l.createdAt)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .flatMap((l) => [
      { id: `p_${l.id}`, de: 'pessoa' as const, texto: String(l.question), quando: String(l.createdAt) },
      { id: String(l.id), de: 'ela' as const, texto: semMarcacao(String(l.interpretationHtml)), quando: String(l.createdAt), ...(l.mesa?.length ? { mesa: l.mesa } : {}) },
    ]);
}


/** Pergunta e resposta têm a mesma chave: são excluídas juntas. */
export const chaveDaConversa = (f: Fala) => f.id.replace(/^p_/, '');
