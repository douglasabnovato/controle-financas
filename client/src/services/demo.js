/* Demonstração sem token: cupons inventados, guardados só na memória da aba; recarregar recomeça dos mesmos cupons. Com ela ligada, o cliente da API troca o
   transporte por este arquivo, então nenhum pedido sai do navegador e nada é gravado na API */
export const DEMO_PROFILE = 'demonstracao';
export const DEMO_UPLOAD_TEXT = 'Na demonstração, a foto não é enviada nem lida. Para ler um cupom de verdade, configure o acesso com um token.';

const item = (id, product_name, quantity, total_price) => ({ id, product_name, quantity, total_price });

/* Lojas, itens e valores são inventados; as somas dos itens batem com os totais */
const CUPONS = [
  { id: 'd1', code: 'C001', store_name: 'Mercado Exemplo', purchase_date: '2026-12-05', cnpj: null, review_status: 'accepted', products: [item(1, 'Arroz 5 kg', 1, 29.9), item(2, 'Feijão 1 kg', 2, 17.8), item(3, 'Café 500 g', 1, 21.5)] },
  { id: 'd2', code: 'C002', store_name: 'Padaria Modelo', purchase_date: '2026-12-07', cnpj: null, review_status: 'accepted', products: [item(4, 'Pão francês (kg)', 0.5, 9.9), item(5, 'Leite 1 L', 2, 11.6)] },
  { id: 'd3', code: 'C003', store_name: 'Farmácia Fictícia', purchase_date: '2026-12-12', cnpj: null, review_status: 'corrected', products: [item(6, 'Protetor solar', 1, 48.9)] },
  { id: 'd4', code: 'C004', store_name: 'Mercado Exemplo', purchase_date: '2026-12-19', cnpj: null, review_status: null, products: [item(7, 'Frutas (kg)', 2.3, 18.4), item(8, 'Queijo (kg)', 0.4, 19.6), item(9, 'Macarrão 500 g', 3, 14.7)] },
];

const centavos = (n) => Math.round(n * 100) / 100;

/* Lembra na aba que a demonstração está ligada; sem armazenamento, ela só não sobrevive a recarregar */
const CHAVE = 'cf_demonstracao';
const marca = {
  existe() {
    try { return window.sessionStorage.getItem(CHAVE) === '1'; } catch { return false; }
  },
  por() {
    try { window.sessionStorage.setItem(CHAVE, '1'); } catch { /* segue só na memória */ }
  },
  tirar() {
    try { window.sessionStorage.removeItem(CHAVE); } catch { /* nada a remover */ }
  },
};

let ligada = false;
let cupons = [];

export const demo = {
  /* Começa sempre dos mesmos cupons */
  ligar() {
    ligada = true;
    marca.por();
    cupons = CUPONS.map((c) => ({ ...c, total_amount: centavos(c.products.reduce((s, p) => s + p.total_price, 0)) }));
  },
  desligar() {
    ligada = false;
    cupons = [];
    marca.tirar();
  },
  /* Ao abrir a página: religa se a aba já estava na demonstração */
  retomar() {
    if (marca.existe()) this.ligar();
    return ligada;
  },
  ativa: () => ligada,
};

/* Cupom sem os itens, como na lista da API */
const semItens = ({ products: _products, ...receipt }) => receipt;

function resumo() {
  const total = centavos(cupons.reduce((s, c) => s + c.total_amount, 0));
  const lojas = {};
  for (const c of cupons) {
    lojas[c.store_name] ??= { store_name: c.store_name, visit_count: 0, spent_at_store: 0 };
    lojas[c.store_name].visit_count += 1;
    lojas[c.store_name].spent_at_store = centavos(lojas[c.store_name].spent_at_store + c.total_amount);
  }
  const aceitas = cupons.filter((c) => c.review_status === 'accepted').length;
  const avaliadas = cupons.filter((c) => c.review_status).length;
  return {
    summary: { total_receipts: cupons.length, total_spent: total, average_ticket: centavos(total / cupons.length) },
    top_stores: Object.values(lojas).sort((a, b) => b.spent_at_store - a.spent_at_store),
    reading_review: { acceptance_rate: Math.round((aceitas / avaliadas) * 100) },
  };
}

/* Resposta de cada rota que as telas usam: { status, data } */
export function responder(method, url, body = {}) {
  const verbo = String(method || 'get').toLowerCase();
  const [, id, review] = /^\/receipts\/(d\d+)(\/review)?$/.exec(url) || [];
  const cupom = cupons.find((c) => c.id === id);
  if (verbo === 'get' && url === '/receipts/dashboard/summary') return { status: 200, data: resumo() };
  if (verbo === 'get' && url === '/receipts') return { status: 200, data: { receipts: [...cupons].reverse().map(semItens) } };
  if (verbo === 'get' && cupom) return { status: 200, data: { receipt: semItens(cupom), products: cupom.products } };
  if (verbo === 'patch' && cupom) {
    if (review) cupom.review_status = body.status;
    else Object.assign(cupom, { store_name: body.store_name, purchase_date: body.purchase_date, total_amount: body.total_amount, review_status: 'corrected' });
    return { status: 200, data: { receipt: semItens(cupom) } };
  }
  return { status: 400, data: { error: DEMO_UPLOAD_TEXT } };
}

/* Transporte do axios na demonstração: responde da memória, sem rede */
export async function demoAdapter(config) {
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : {};
  const { status, data } = responder(config.method, config.url, body);
  const response = { data, status, statusText: '', headers: {}, config };
  if (status >= 400) throw Object.assign(new Error('demonstração'), { response });
  return response;
}
/* Fim de demo.js */
