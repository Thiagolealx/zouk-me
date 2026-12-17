import { test, expect } from '@playwright/test';
import { seed, abrirAba, lerDados } from './helpers';

const hoje = new Date();
const ano = hoje.getFullYear();
const mes = hoje.getMonth();
const key = `${ano}-${String(mes + 1).padStart(2, '0')}`;
const NOMES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

// nº de quintas-feiras no mês (o mesmo cálculo automático do app)
function quintas(a, m) {
  let n = 0;
  for (let d = 1; d <= new Date(a, m + 1, 0).getDate(); d++) if (new Date(a, m, d).getDay() === 4) n++;
  return n >= 5 ? 5 : 4;
}

test.describe('Aba Config — aulas por mês', () => {
  test.beforeEach(async ({ page }) => {
    await seed(page);
    await abrirAba(page, '⚙️ Config');
  });

  test('mostra o valor automático (quintas-feiras) de cada mês', async ({ page }) => {
    for (let m = 0; m < 12; m++) {
      const card = page.getByTestId(`config-mes-${ano}-${String(m + 1).padStart(2, '0')}`);
      await expect(card.getByTestId('valor')).toContainText(String(quintas(ano, m)));
      await expect(card.getByText('automático')).toBeVisible();
    }
  });

  test('alterar as aulas do mês muda a frequência e fica salvo', async ({ page }) => {
    const auto = quintas(ano, mes);
    const card = page.getByTestId(`config-mes-${key}`);
    await card.getByRole('button', { name: `Menos aulas em ${NOMES[mes]}` }).click();
    await expect(card.getByTestId('valor')).toContainText(String(auto - 1));
    await expect(card.getByText(`↺ auto (${auto})`)).toBeVisible();

    expect((await lerDados(page)).config.aulasPorMes[key]).toBe(auto - 1);

    await abrirAba(page, 'Frequência');
    await expect(page.getByText(`${auto - 1} aulas`, { exact: true })).toBeVisible();

    // sobrevive a recarregar a página
    await page.reload();
    await abrirAba(page, 'Frequência');
    await expect(page.getByText(`${auto - 1} aulas`, { exact: true })).toBeVisible();
  });

  test('↺ volta para o automático', async ({ page }) => {
    const auto = quintas(ano, mes);
    const card = page.getByTestId(`config-mes-${key}`);
    await card.getByRole('button', { name: `Mais aulas em ${NOMES[mes]}` }).click();
    await expect(card.getByTestId('valor')).toContainText(String(auto + 1));
    await card.getByText(`↺ auto (${auto})`).click();
    await expect(card.getByText('automático')).toBeVisible();
    expect((await lerDados(page)).config.aulasPorMes[key]).toBeUndefined();
  });

  test('navega entre anos', async ({ page }) => {
    await page.getByRole('button', { name: 'Próximo ano' }).click();
    await expect(page.getByTestId(`config-mes-${ano + 1}-01`)).toBeVisible();
  });
});
