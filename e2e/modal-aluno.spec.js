import { test, expect } from '@playwright/test';
import { seed, abrirAba, lerDados, dentroDaTela } from './helpers';

test.describe('Modal de aluno — rolagem e botão Salvar', () => {
  test.beforeEach(async ({ page }) => {
    await seed(page);
    await abrirAba(page, 'Alunos');
  });

  test('editar aluno: Salvar fica visível e salva a alteração', async ({ page }) => {
    await page.getByTitle('Editar').first().click();
    await expect(page.getByText('Editar Aluno')).toBeVisible();

    const salvar = page.getByRole('button', { name: 'Salvar', exact: true });
    const cancelar = page.getByRole('button', { name: 'Cancelar', exact: true });
    // Sem rolar nada, os botões já precisam estar na tela
    expect(await dentroDaTela(page, salvar)).toBe(true);
    expect(await dentroDaTela(page, cancelar)).toBe(true);

    await page.getByPlaceholder('Nome completo').fill('Juca Editado');
    await salvar.click();

    await expect(page.getByText('Editar Aluno')).toHaveCount(0);
    await expect(page.getByText('Juca Editado')).toBeVisible();
    const dados = await lerDados(page);
    expect(dados.alunos.find(a => a.id === '1').nome).toBe('Juca Editado');
  });

  test('o conteúdo do modal rola e o rodapé continua visível', async ({ page }) => {
    await page.getByTitle('Editar').first().click();

    const congelar = page.getByRole('button', { name: /Inativar aluno \(geral\)/ });
    await congelar.scrollIntoViewIfNeeded();
    expect(await dentroDaTela(page, congelar)).toBe(true);

    // Depois de rolar até o fim, Salvar continua visível e sem nada por cima
    const salvar = page.getByRole('button', { name: 'Salvar', exact: true });
    expect(await dentroDaTela(page, salvar)).toBe(true);
    await salvar.click({ trial: true }); // falha se outro elemento cobrir o botão

    // E dá para voltar ao topo
    const nome = page.getByPlaceholder('Nome completo');
    await nome.scrollIntoViewIfNeeded();
    expect(await dentroDaTela(page, nome)).toBe(true);
  });

  test('o modal não passa da altura da tela', async ({ page }) => {
    await page.getByTitle('Editar').first().click();
    const box = await page.getByText('Editar Aluno').locator('..').boundingBox();
    const vp = page.viewportSize();
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 1);
  });

  test('campo "Mês de entrada" não ultrapassa a largura do modal', async ({ page }) => {
    await page.getByTitle('Editar').first().click();
    const modal = await page.getByText('Editar Aluno').locator('..').boundingBox();
    const mes = await page.locator('input[type="month"]').boundingBox();
    expect(mes.x + mes.width).toBeLessThanOrEqual(modal.x + modal.width + 1);
  });

  test('novo aluno: cria e persiste', async ({ page }) => {
    await page.getByRole('button', { name: '+ Novo Aluno' }).click();
    await page.getByPlaceholder('Nome completo').fill('Rosi');
    await page.getByPlaceholder('Ex: 0, 1, 2, 3...').fill('1');

    const salvar = page.getByRole('button', { name: 'Salvar', exact: true });
    expect(await dentroDaTela(page, salvar)).toBe(true);
    await salvar.click();

    await expect(page.getByText('Rosi')).toBeVisible();
    const dados = await lerDados(page);
    expect(dados.alunos.some(a => a.nome === 'Rosi' && a.nivel === '1')).toBe(true);
  });

  test('Salvar fica desabilitado sem nome', async ({ page }) => {
    await page.getByRole('button', { name: '+ Novo Aluno' }).click();
    await expect(page.getByRole('button', { name: 'Salvar', exact: true })).toBeDisabled();
  });

  test('inativar pelo modal leva o aluno para a aba Inativos', async ({ page }) => {
    await page.getByTitle('Editar').first().click();
    await page.getByRole('button', { name: /Inativar aluno \(geral\)/ }).click();
    await abrirAba(page, 'Inativos');
    await page.getByPlaceholder('Buscar aluno inativo por nome...').fill('juca');
    await expect(page.getByRole('button', { name: /Reativar/ })).toHaveCount(1);
  });
});

test('modal do Plano de aula: Salvar visível', async ({ page }) => {
  await seed(page);
  await abrirAba(page, 'Plano');
  await page.getByRole('button', { name: '+ Adicionar' }).click();
  const salvar = page.getByRole('button', { name: 'Salvar', exact: true });
  expect(await dentroDaTela(page, salvar)).toBe(true);
});

test.describe('Modal de aluno — pausar meses x inativar', () => {
  test.beforeEach(async ({ page }) => {
    await seed(page);
    await abrirAba(page, 'Alunos');
    await page.getByTitle('Editar').first().click();
  });

  test('pausar um mês: basta selecionar o mês e Salvar', async ({ page }) => {
    const ano = new Date().getFullYear();
    // garante que o seletor está no ano atual e o mês é depois da entrada (2026-01)
    await expect(page.getByText(String(ano), { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Mar', exact: true }).click();
    await expect(page.getByText(`Pausado em: Mar/${String(ano).slice(2)}`)).toBeVisible();

    // antes de salvar, nada foi gravado
    expect((await lerDados(page)).alunos.find(a => a.id === '1').pausas).toEqual([]);

    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    const juca = (await lerDados(page)).alunos.find(a => a.id === '1');
    expect(juca.pausas).toEqual([`${ano}-03`]);
    expect(juca.ativo).not.toBe(false); // continua ativo
  });

  test('Cancelar descarta a pausa selecionada', async ({ page }) => {
    await page.getByRole('button', { name: 'Mar', exact: true }).click();
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
    expect((await lerDados(page)).alunos.find(a => a.id === '1').pausas).toEqual([]);
  });

  test('o botão de inativar fica separado, na seção "Situação geral"', async ({ page }) => {
    await expect(page.getByText('Situação geral do aluno')).toBeVisible();
    await expect(page.getByText(/Para por tempo indeterminado/)).toBeVisible();
  });

  test('inativar não perde o que foi editado no formulário', async ({ page }) => {
    await page.getByPlaceholder('Nome completo').fill('Juca Novo');
    await page.getByRole('button', { name: /Inativar aluno \(geral\)/ }).click();
    const juca = (await lerDados(page)).alunos.find(a => a.id === '1');
    expect(juca.nome).toBe('Juca Novo');
    expect(juca.ativo).toBe(false);
  });
});
