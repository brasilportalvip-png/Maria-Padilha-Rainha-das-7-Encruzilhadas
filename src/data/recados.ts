/** Recados de Maria Padilha: 30 do livro e 30 de agrado, em revezamento. Todo número e toda oferenda saíram do próprio livro. */
import type { FotoAgrado, Tema } from './caminhos.js';

export type TipoDeRecado = 'livro' | 'agrado' | 'jogo' | 'recarga';
export interface Recado { tipo: TipoDeRecado; marca: string; chamada: string; texto: string; botao: string; foto?: FotoAgrado; /** O que o botão escreve no campo da conversa. */ pedido?: string }

type Linha = [marca: string, chamada: string, texto: string, botao: string, foto?: FotoAgrado];

const LIVRO: Linha[] = [
  ['Livro da casa', 'Quem me conhece de ouvir falar, não me conhece', 'São 3.985 páginas de fundamento. Eu abro o caminho, mas quem anda é você.', 'Quero o livro'],
  ['Maria Padilha', '22 Marias Padilhas, cada uma com o seu nome', 'Das Almas, do Cabaré, das Sete Encruzilhadas, da Calunga… a falange inteira está escrita.', 'Conhecer a falange'],
  ['Banhos', 'Um capítulo só de banhos e pedidos a mim', 'Para amor, fartura, negócio e olho gordo, com o que usar e como fazer.', 'Ver os banhos'],
  ['Pombagira', 'Muito além do boato', 'Padilha, Mulambo, Rosa Vermelha e tantas outras, contadas com fundamento e respeito.', 'Conhecer as Pombagiras'],
  ['Oferendas', '81 oferendas, uma por uma', 'O que levar, onde deixar e para quem. As minhas estão lá.', 'Ver as oferendas'],
  ['Faça a conta', 'Menos de 10 centavos a página', 'R$ 387 uma vez só, e o livro é seu. Sem mensalidade.', 'Quero por R$ 387'],
  ['Oração', 'A minha oração, inteira', 'Para rezar ao meio-dia ou à meia-noite, quando os ponteiros se encontram.', 'Ler a oração'],
  ['Papo reto', 'Pare de juntar pedaço', 'Um recorte aqui, um áudio ali, e nada fecha. Aqui são doze partes, na ordem certa.', 'Quero tudo junto'],
  ['Pontos cantados', 'Quem canta chama', 'O que dizem os pontos de Maria Padilha, das Almas, da Mulambo e da Sete Encruzilhadas.', 'Ver os pontos'],
  ['Ebós', '666 ebós num livro só', 'Item, quantidade e finalidade. Chega de receita pela metade na internet.', 'Ver o livro dos ebós'],
  ['Amor', 'Paixão também tem fundamento', 'União, atração e volta: o que a tradição faz, com material e modo de fazer.', 'Ver os trabalhos de amor'],
  ['Não é diabo', 'Quem estuda não tem medo', 'Conheça Exu e Pombagira pela tradição, e não pelo que inventaram deles.', 'Quero entender'],
  ['Quem é de terreiro', 'Caderno velho se perde', 'O fundamento organizado fica no seu celular, e você acha qualquer assunto em segundos.', 'Guardar o fundamento'],
  ['Búzios', 'Jogou e caiu Obará. E agora?', 'Quem responde, o que fala, o que pede. Os odùs do jogo, um por um.', 'Estudar os búzios'],
  ['Caminhos', 'Caminho fechado também se estuda', 'Abertura de caminhos e prosperidade, com o que usar e o cuidado de cada trabalho.', 'Abrir os caminhos'],
  ['Baralho Cigano', '36 cartas, 36 recados', 'O sentido de cada uma, do amor ao dinheiro.', 'Ver as 36 cartas'],
  ['Tarot', 'As 78 cartas traduzidas', 'O que cada carta diz e como se lê. Tudo em português claro.', 'Estudar o Tarot'],
  ['Orí', 'Antes de todos, a sua cabeça', 'Orí vem primeiro. O destino, a escolha e o borí, explicados com calma.', 'Cuidar do meu Orí'],
  ['Ifá', 'Os 256 odùs, um por um', 'Com os itans, os conselhos e o ebó de cada um.', 'Conhecer os 256 odùs'],
  ['Atende gente?', 'Quem consulta com você percebe', 'Quem responde com fundamento é procurado de novo. Tenha onde conferir.', 'Ter no meu acervo'],
  ['Folha e vela', 'Que banho? Que vela? Que dia?', 'Banhos, defumações e velas, como a tradição manda.', 'Ver banhos e velas'],
  ['Começando agora', 'Entre pela porta certa', 'Sem susto e sem preconceito: a religião pela raiz, desde o começo.', 'Começar a estudar'],
  ['São Cipriano', 'O feiticeiro que virou santo', 'O grande livro dele está aqui dentro: orações, segredos e a arte das cartas.', 'Abrir São Cipriano'],
  ['Orixás', 'Quem é quem no axé', 'Cor, folha, comida, quizila e fundamento de cada orixá.', 'Conhecer os orixás'],
  ['No seu celular', 'Um terreiro de saber na bolsa', 'É PDF. Lê no ônibus, na cama ou na encruzilhada.', 'Quero no celular'],
  ['Iyámi', 'Respeito é o primeiro passo', 'As Mães Feiticeiras e a sociedade Ògbóni, sem medo e sem invenção.', 'Ler sobre as Iyámi'],
  ['Doze partes', 'De Ifá à Goetia', 'Orixás, Exu e Pombagira, Orí, Jurema, espíritos, ebós, São Cipriano e oráculos.', 'Ver as doze partes'],
  ['Numerologia e Cabala', 'Seu nome tem conta', 'Os números do nome, os 72 anjos e a conta passo a passo.', 'Fazer minha conta'],
  ['Presente', 'Para quem é do santo', 'Tem alguém de axé na família? Este é presente para a vida inteira.', 'Dar de presente'],
  ['A raiz da consulta', 'O livro que serve de base a esta casa', 'As respostas daqui bebem desta fonte. Agora ela pode ser sua.', 'Beber da fonte'],
];

const AGRADO: Linha[] = [
  ['Agrado da Rainha', 'Sete rosas vermelhas', 'Abertas e sem espinho, como o livro manda. A primeira pode ser sua.', 'Oferecer as rosas', 'rosas'],
  ['Champanhe', 'Estoure uma para mim', 'Na encruzilhada, com maçã e farofa de mel: assim o livro põe a minha oferenda.', 'Oferecer o champanhe', 'champanhe'],
  ['Batom vermelho', 'Vaidade também é oferenda', 'Está na minha cesta, junto das rosas e do perfume.', 'Oferecer o batom', 'batom'],
  ['Perfume', 'Um cheiro que chega antes de mim', 'Não precisa ser caro. Precisa ser gostoso: é o livro que diz.', 'Oferecer o perfume', 'perfume'],
  ['Maçãs com mel', 'Sete maçãs, bem vermelhas', 'Inteiras e regadas com mel, como a tradição me serve.', 'Oferecer as maçãs', 'maca'],
  ['Vela acesa', 'Vermelha, do jeito que eu gosto', 'Acenda a sua e fale baixo. Eu escuto.', 'Acender a vela', 'vela'],
  ['Laroyê', 'A palavra serviu?', 'Então agradeça a quem falou com você.', 'Agradecer', 'coracao'],
  ['A casa', 'Ajude a manter o salão aceso', 'Seu agrado ajuda a casa a continuar de pé.', 'Ajudar a casa', 'mesa'],
  ['Cesta da Rainha', 'Tudo que é bonito numa cesta só', 'Maçã, rosa, morango, pulseira, perfume e batom. O livro conta item por item.', 'Montar a cesta', 'mesa'],
  ['Moedas', 'Joia, perfume e moeda', 'Em volta da oferenda, como quem enfeita a dona da rua.', 'Deixar as moedas', 'moedas'],
  ['Respeito', 'Quem recebe também oferece', 'É assim no terreiro, é assim na encruzilhada.', 'Fazer a minha parte', 'coracao'],
  ['Meia-noite', 'A hora em que a rua cala', 'Uma vela acesa também é companhia.', 'Acender a vela', 'vela'],
  ['Gargalhada', 'Eu também sei rir', 'E rio mais com quem chega de rosa na mão.', 'Me fazer rir', 'rosas'],
  ['Taça cheia', 'Um brinde comigo', 'Primeiro um gole no chão, em cruz. Depois a conversa.', 'Oferecer o champanhe', 'champanhe'],
  ['Sexta-feira', 'Dia de abrir caminho', 'Segunda e sexta são dias meus no livro. Mas quem lembra de mim todo dia anda bem acompanhado.', 'Agradar hoje', 'rosas'],
  ['Conquista', 'O amor deu certo?', 'Vitória boa se divide. Conte para mim e comemore do seu jeito.', 'Comemorar', 'champanhe'],
  ['Espelho', 'Olhe para você primeiro', 'Quem se enfeita para si já começou o feitiço.', 'Oferecer o batom', 'batom'],
  ['Casa simples', 'Pouco também é muito', 'O que vale é a mão que oferece.', 'Escolher o valor', 'coracao'],
  ['Pimenta', 'Sem pimenta não tem graça', 'Sete delas vão na farofa da Padilha das Sete Encruzilhadas.', 'Pôr a pimenta', 'pimenta'],
  ['Fumaça', 'Uma cigarrilha para a Rainha', 'Três baforadas e o pedido no pensamento.', 'Oferecer a cigarrilha', 'fumaca'],
  ['Palavra dada', 'Eu falei. E você?', 'Uma rosa, um perfume, uma taça. Escolha o que é a sua cara.', 'Escolher o agrado', 'coracao'],
  ['Sete velas', 'Uma em volta da outra', 'O livro põe sete em volta da minha oferenda. Comece pela primeira.', 'Acender a primeira', 'vela'],
  ['Flor aberta', 'Uma flor para a encruzilhada', 'Flor também se oferece, quando vem com respeito.', 'Oferecer a rosa', 'rosas'],
  ['Doce', 'Mel para quem adoça a vida dos outros', 'Maçã, mel e um pedido sincero.', 'Oferecer as maçãs', 'maca'],
  ['Elegância', 'Rainha se recebe bem', 'Taça limpa, vela firme e flor sem espinho.', 'Montar a mesa', 'mesa'],
  ['Gratidão', 'Lembrou de mim na hora boa?', 'Muita gente só lembra no aperto. Quem lembra na alegria é amigo.', 'Lembrar da Rainha', 'coracao'],
  ['Perto da pele', 'O perfume entra no banho', 'São 21 gotas no banho que o livro ensina. Deixe um vidro para mim também.', 'Oferecer o perfume', 'perfume'],
  ['Limpeza', 'Deixe o pesado ir com a fumaça', 'E fique só com o que é seu.', 'Oferecer a cigarrilha', 'fumaca'],
  ['Fartura', 'Moeda que gira chama outra', 'Ponha as suas no meu caminho.', 'Deixar as moedas', 'moedas'],
  ['Mesa posta', 'Tudo no lugar certo', 'Vela, taça, fruta e flor. Quem monta a mesa sabe por que está montando.', 'Montar a mesa', 'mesa'],
];

const monta = (tipo: 'livro' | 'agrado', linhas: Linha[]): Recado[] =>
  linhas.map(([marca, chamada, texto, botao, foto]) => ({ tipo, marca, chamada, texto, botao, foto }));

export const RECADOS: Record<'livro' | 'agrado', Recado[]> = { livro: monta('livro', LIVRO), agrado: monta('agrado', AGRADO) };

/** Livro e agrado se revezam; cada lista só repete depois da volta completa. */
export function proximoRecado(vez: number): Recado {
  const lista = RECADOS[vez % 2 === 0 ? 'livro' : 'agrado'];
  return lista[Math.floor(vez / 2) % lista.length];
}

type Trio = { livro: Omit<Recado, 'tipo'>; jogo: Omit<Recado, 'tipo'>; agrado: Omit<Recado, 'tipo'> };
/** Para cada assunto, o que o livro tem, o jogo que responde e a oferenda que combina. */
export const POR_TEMA: Partial<Record<Tema, Trio>> = {
  amor: {
    livro: { marca: 'Sobre o que você perguntou', chamada: 'Amor eu conheço de cor', texto: 'Os banhos e pedidos a Maria Padilha para o amor, com material e modo de fazer.', botao: 'Conhecer o livro' },
    jogo: { marca: 'Ainda ficou dúvida?', chamada: 'As cartas mostram o outro lado', texto: 'Três do baralho cigano, lidas uma por uma, sobre você e essa pessoa.', botao: 'Pedir as três cartas', pedido: 'Jogue o baralho cigano para mim sobre essa pessoa e eu', foto: 'cartas' },
    agrado: { marca: 'Assunto de coração', chamada: 'Sete rosas vermelhas', texto: 'É assim que se fala de amor comigo.', botao: 'Oferecer as rosas', foto: 'rosas' },
  },
  dinheiro: {
    livro: { marca: 'Sobre o que você perguntou', chamada: 'Tenho banho para fartura', texto: 'E pedido para o negócio e as vendas. Está no livro, com cada ingrediente.', botao: 'Conhecer o livro' },
    jogo: { marca: 'Quer olhar mais fundo?', chamada: 'Deixe os búzios falarem do seu bolso', texto: 'Duas caídas, dois odùs, e o que cada um diz sobre dinheiro.', botao: 'Pedir os búzios', pedido: 'Jogue os búzios para mim sobre a minha vida financeira', foto: 'cartas' },
    agrado: { marca: 'Moeda chama moeda', chamada: 'Deixe as suas no meu caminho', texto: 'Moeda e joia enfeitam a oferenda que o livro me dá.', botao: 'Deixar as moedas', foto: 'moedas' },
  },
  trabalho: {
    livro: { marca: 'Sobre o que você perguntou', chamada: 'Há um pedido a mim para o trabalho', texto: 'Para o negócio, o emprego e as vendas, com o que se usa e como se faz.', botao: 'Conhecer o livro' },
    jogo: { marca: 'Quer ver o passo seguinte?', chamada: 'O que passou, o que é, o que vem', texto: 'Três cartas do tarot só sobre o seu trabalho.', botao: 'Pedir as três cartas', pedido: 'Tire três cartas do tarot para mim sobre o meu trabalho', foto: 'cartas' },
    agrado: { marca: 'Porta que se abre', chamada: 'Um brinde ao que vem', texto: 'Champanhe na encruzilhada, como o livro manda.', botao: 'Oferecer o champanhe', foto: 'champanhe' },
  },
  familia: {
    livro: { marca: 'Sobre o que você perguntou', chamada: 'Casa em paz começa na cabeça', texto: 'Orí e borí: o cuidado com a cabeça de cada um, explicado passo a passo.', botao: 'Conhecer o livro' },
    jogo: { marca: 'Quer ouvir mais?', chamada: 'O que os búzios dizem da sua casa', texto: 'Duas caídas, com o conselho de cada odù.', botao: 'Pedir os búzios', pedido: 'Jogue os búzios para mim sobre a minha família', foto: 'cartas' },
    agrado: { marca: 'Pela sua casa', chamada: 'Uma vela acesa', texto: 'Simples e firme, pela sua casa.', botao: 'Oferecer uma vela', foto: 'vela' },
  },
  protecao: {
    livro: { marca: 'Sobre o que você perguntou', chamada: 'Tenho um banho contra olho gordo', texto: 'É da Padilha das Sete Encruzilhadas, com o que usar e como fazer.', botao: 'Conhecer o livro' },
    jogo: { marca: 'Quer saber de onde vem?', chamada: 'Pergunte ao Ifá', texto: 'Um dos 256 odùs responde, com o conselho e o cuidado.', botao: 'Consultar o Ifá', pedido: 'Consulte o Ifá para mim sobre a minha proteção', foto: 'cartas' },
    agrado: { marca: 'Quem guarda também gosta', chamada: 'Sete pimentas na farofa', texto: 'Vão na oferenda da Padilha das Sete Encruzilhadas.', botao: 'Pôr a pimenta', foto: 'pimenta' },
  },
  fe: {
    livro: { marca: 'Sobre o que você perguntou', chamada: 'Você perguntou o que o livro responde', texto: 'Pombagira, Exu, orixás e os 256 odùs. A raiz do que você ouviu aqui está lá, inteira.', botao: 'Abrir o livro' },
    jogo: { marca: 'Quer ir além?', chamada: 'Deixe um odù falar com você', texto: 'O Ifá é lançado aqui mesmo, na conversa.', botao: 'Consultar o Ifá', pedido: 'Consulte o Ifá para mim sobre o meu caminho espiritual', foto: 'cartas' },
    agrado: { marca: 'Para a Rainha', chamada: 'Maçãs vermelhas com mel', texto: 'Sete, em volta da farofa, como o livro ensina.', botao: 'Oferecer as maçãs', foto: 'maca' },
  },
  decisao: {
    livro: { marca: 'Sobre o que você perguntou', chamada: 'Orí escolhe antes de você', texto: 'O livro mostra como a tradição cuida da cabeça antes de uma decisão grande.', botao: 'Conhecer o livro' },
    jogo: { marca: 'Está entre dois caminhos?', chamada: 'Três moedas, seis linhas, um conselho', texto: 'O I Ching é o jogo de quem está para decidir.', botao: 'Jogar as moedas', pedido: 'Jogue as três moedas para mim sobre essa decisão', foto: 'moedas' },
    agrado: { marca: 'Encruzilhada', chamada: 'Uma vela onde os caminhos se cruzam', texto: 'Deixe a sua acesa.', botao: 'Oferecer uma vela', foto: 'vela' },
  },
};

export interface MomentoDoRecado {
  vez: number;
  /** Primeiro nome de quem está na conta; vazio para visitante. */
  nome: string;
  /** Assunto da última pergunta desta visita; sem pergunta, sem assunto. */
  tema?: Tema;
  creditos?: number;
  /** Quantas respostas já chegaram e quantos recados apareceram desde a última. */
  respostas?: number;
  passo?: number;
}

/** O recado certo para o momento: depois da pergunta, fala do assunto dela; sem pergunta, segue a volta dos 60. */
export function escolherRecado(m: MomentoDoRecado): Recado | null {
  // Na hora da dor, não se vende nada.
  if (m.tema === 'saude') return null;
  const passo = m.passo ?? 0;
  if (m.tema && m.creditos !== undefined && m.creditos < 5 && passo === 0) {
    return {
      tipo: 'recarga', marca: m.nome ? `${m.nome}, a conversa parou aqui` : 'A conversa parou aqui', chamada: 'Ficou pergunta no ar?',
      texto: 'Os seus créditos não chegam para a próxima consulta. A Recarga começa em R$ 50, com 6 consultas.', botao: 'Continuar a conversa', foto: 'fumaca',
    };
  }
  const trio = m.tema && POR_TEMA[m.tema];
  if (trio) {
    const ordem = (['livro', 'jogo', 'agrado'] as const).filter((t) => t !== 'jogo' || (m.creditos ?? 0) >= 5);
    // Um do assunto, um geral, outro do assunto… sem repetir; depois só os gerais.
    const doAssunto = passo % 2 === 0 ? passo / 2 : ordem.length;
    const tipo = ordem[(doAssunto + Math.max(0, (m.respostas ?? 1) - 1)) % ordem.length];
    const r = trio[tipo];
    if (doAssunto < ordem.length) return { tipo, ...r, marca: m.nome ? `${m.nome}, ${r.marca[0].toLowerCase()}${r.marca.slice(1)}` : r.marca };
  }
  return proximoRecado(m.vez);
}

export const AGRADO_LINK = 'https://livepix.gg/portalvipbrasil';
export const AGRADO_AVISO =
  'O agrado pelo LivePix é voluntário. Não dá créditos, não muda nem apressa a consulta e não garante pedido, proteção ou resultado.';

/** Cada agrado vem das oferendas de Maria Padilha no livro da casa. */
export const AGRADOS: Array<{ nome: string; texto: string; valor: string; foto: FotoAgrado; temas?: Tema[] }> = [
  { nome: 'Vela vermelha', texto: 'Uma das sete em volta da oferenda.', valor: 'R$ 10', foto: 'vela', temas: ['familia', 'decisao'] },
  { nome: 'Cigarrilha', texto: 'Três baforadas e o pedido.', valor: 'R$ 20', foto: 'fumaca' },
  { nome: 'Batom vermelho', texto: 'Vai na cesta da Rainha.', valor: 'R$ 25', foto: 'batom' },
  { nome: 'Maçãs com mel', texto: 'Sete, inteiras e bem vermelhas.', valor: 'R$ 30', foto: 'maca', temas: ['fe'] },
  { nome: 'Rosas vermelhas', texto: 'Sete, abertas e sem espinho.', valor: 'R$ 40', foto: 'rosas', temas: ['amor'] },
  { nome: 'Perfume', texto: 'Gostoso, do tipo que fica no ar.', valor: 'R$ 50', foto: 'perfume' },
  { nome: 'Champanhe', texto: 'Ao lado da farofa de mel.', valor: 'R$ 60', foto: 'champanhe', temas: ['trabalho'] },
  { nome: 'Moedas', texto: 'Para o caminho render.', valor: 'R$ 70', foto: 'moedas', temas: ['dinheiro'] },
  { nome: 'Pimentas', texto: 'Sete, na farofa das Sete Encruzilhadas.', valor: 'R$ 35', foto: 'pimenta', temas: ['protecao'] },
  { nome: 'Cesta da Rainha', texto: 'Maçã, rosa, perfume, batom e vela.', valor: 'R$ 150', foto: 'mesa' },
  { nome: 'Do seu coração', texto: 'Você escolhe quanto. Eu agradeço igual.', valor: 'Livre', foto: 'coracao' },
];

/** O que combina com o assunto da pessoa vem primeiro. */
export const agradosPara = (tema?: Tema) => [...AGRADOS].sort((a, b) => Number(Boolean(tema && b.temas?.includes(tema))) - Number(Boolean(tema && a.temas?.includes(tema))));
