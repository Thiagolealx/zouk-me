import { test, expect } from '@playwright/test';
import { seed, abrirAba } from './helpers';

test.describe('Aba Inativos — busca', () => {
  test.beforeEach(async ({ page }) => {
    await seed(page);
    await abrirAba(page, 'Inativos');
  });

  const cards = (page) => page.getByRole('button', { name: /Reativar/ });

  test('lista todos os inativos sem filtro', async ({ page }) => {
    await expect(page.getByText('4 aluno(s) inativo(s)')).toBeVisible();
    await expect(cards(page)).toHaveCount(4);
    await expect(page.getByText('Juca')).toHaveCount(0); // ativo não aparece
  });

  test('filtra por nome, sem diferenciar maiúsculas', async ({ page }) => {
    await page.getByPlaceholder('Buscar aluno inativo por nome...').fill('GIO');
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByText('Giovani')).toBeVisible();
  });

  test('ignora acentos', async ({ page }) => {
    await page.getByPlaceholder('Buscar aluno inativo por nome...').fill('antonia');
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByText('Maria Antônia')).toBeVisible();
  });

  test('mostra aviso quando nada é encontrado e limpa com ×', async ({ page }) => {
    const busca = page.getByPlaceholder('Buscar aluno inativo por nome...');
    await busca.fill('xyz');
    await expect(cards(page)).toHaveCount(0);
    await expect(page.getByText('Nenhum aluno inativo encontrado para "xyz".')).toBeVisible();

    await page.getByRole('button', { name: '×' }).click();
    await expect(busca).toHaveValue('');
    await expect(cards(page)).toHaveCount(4);
  });

  test('não mostra a busca quando não há inativos', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('zoukme_v1', JSON.stringify({ alunos: [], pagamentos: {}, frequencia: {} }));
    });
    await page.reload();
    await abrirAba(page, 'Inativos');
    await expect(page.getByText('Nenhum aluno inativo no momento.')).toBeVisible();
    await expect(page.getByPlaceholder('Buscar aluno inativo por nome...')).toHaveCount(0);
  });
});
