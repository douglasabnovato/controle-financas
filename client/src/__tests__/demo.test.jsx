/* Demonstração: entra sem token, usa as telas de verdade e não faz nenhum pedido de rede */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import api, { keys } from '../services/api';
import { demo, responder } from '../services/demo';

let rede;
beforeEach(() => {
  localStorage.clear();
  rede = vi.fn(() => Promise.reject(new Error('sem rede no teste')));
  api.defaults.adapter = rede;
});
afterEach(() => {
  cleanup();
  demo.desligar();
});

async function entrar() {
  render(<App />);
  await vi.waitFor(() => expect(rede).toHaveBeenCalled()); /* só a conferência de /health da entrada */
  rede.mockClear();
  await userEvent.click(screen.getByRole('button', { name: 'Ver demonstração' }));
}

describe('demonstração', () => {
  it('a entrada diz o que o projeto faz', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Controle de finanças' })).toBeTruthy();
    expect(screen.getByText(/foto do cupom fiscal/)).toBeTruthy();
  });

  it('mostra resumo e cupons de exemplo, sem rede e sem gravar no navegador', async () => {
    await entrar();
    expect(await screen.findByText('Farmácia Fictícia (1 visita)')).toBeTruthy();
    expect(screen.getByText(/dados inventados/)).toBeTruthy();
    expect(await screen.findAllByRole('button', { name: /detalhes|itens/i })).toHaveLength(4);
    expect(rede).not.toHaveBeenCalled();
    expect(localStorage.getItem(keys.PROFILE_KEY)).toBeNull();
    expect(localStorage.getItem(keys.TOKEN_KEY)).toBeNull();
  });

  it('avaliar um cupom fica só na memória, e sair volta à entrada', async () => {
    await entrar();
    await userEvent.click((await screen.findAllByRole('button', { name: /detalhes|itens/i }))[0]);
    const dialogo = await screen.findByRole('dialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sim, sem correção' }));
    expect(await within(dialogo).findByText('Leitura aceita.')).toBeTruthy();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sair da demonstração' }));
    expect(screen.getByRole('button', { name: 'Ver demonstração' })).toBeTruthy();
    expect(demo.ativa()).toBe(false);
  });

  it('recarregar continua na demonstração, com os cupons do começo; depois de sair, não', async () => {
    await entrar();
    await screen.findByText('Farmácia Fictícia (1 visita)');
    cleanup();
    /* Página nova: o módulo começa do zero e só a marca da aba continua */
    vi.resetModules();
    const { default: AppNovo } = await import('../App');
    const { default: apiNova } = await import('../services/api');
    apiNova.defaults.adapter = rede;
    render(<AppNovo />);
    expect(await screen.findByText('Farmácia Fictícia (1 visita)')).toBeTruthy();
    expect(screen.getByText(/dados inventados/)).toBeTruthy();
    expect(rede).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Sair da demonstração' }));
    expect(sessionStorage).toHaveLength(0);
    cleanup();
    render(<AppNovo />);
    expect(screen.getByRole('button', { name: 'Ver demonstração' })).toBeTruthy();
  });

  it('a foto não é enviada: a resposta explica o motivo', () => {
    demo.ligar();
    expect(responder('post', '/receipts/process')).toMatchObject({ status: 400, data: { error: expect.stringMatching(/não é enviada nem lida/) } });
  });

  it('os itens somam o total de cada cupom', () => {
    demo.ligar();
    for (const { id, total_amount } of responder('get', '/receipts').data.receipts) {
      const soma = responder('get', `/receipts/${id}`).data.products.reduce((s, p) => s + p.total_price, 0);
      expect(soma).toBeCloseTo(total_amount, 2);
    }
  });
});
/* Fim de demo.test.jsx */
