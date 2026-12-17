// Dados iniciais gravados no localStorage antes do app carregar.
export const ALUNOS = [
  { id: '1', nome: 'Juca', nivel: '1', tipo: 'aluno', mensalidade: 85, desconto: 0, whatsapp: '', entrada: '2026-01', pausas: [] },
  { id: '2', nome: 'Giovani', nivel: '3', tipo: 'aluno', mensalidade: 85, desconto: 0, whatsapp: '', entrada: '2026-01', pausas: [], ativo: false, inativoDesde: '2026-12' },
  { id: '3', nome: 'Wanessa', nivel: '2', tipo: 'aluno', mensalidade: 85, desconto: 0, whatsapp: '', entrada: '2026-01', pausas: [], ativo: false },
  { id: '4', nome: 'Maria Antônia', nivel: '0', tipo: 'aluno', mensalidade: 85, desconto: 0, whatsapp: '', entrada: '2026-01', pausas: [], ativo: false },
  { id: '5', nome: 'Amara', nivel: '1', tipo: 'meio', mensalidade: 85, desconto: 0, whatsapp: '', entrada: '2026-01', pausas: [], ativo: false },
];

export async function seed(page, alunos = ALUNOS) {
  // Grava só na primeira carga, para que reloads mostrem o que o app salvou.
  await page.addInitScript((alunos) => {
    if (!sessionStorage.getItem('__seeded')) {
      localStorage.setItem('zoukme_v1', JSON.stringify({ alunos, pagamentos: {}, frequencia: {} }));
      sessionStorage.setItem('__seeded', '1');
    }
  }, alunos);
  await page.goto('/');
}

export const abrirAba = (page, nome) =>
  page.getByRole('button', { name: nome, exact: true }).click();

export const lerDados = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('zoukme_v1')));

// true se o elemento está inteiramente dentro da área visível da tela
export async function dentroDaTela(page, locator) {
  const box = await locator.boundingBox();
  const vp = page.viewportSize();
  return !!box && box.y >= 0 && box.x >= 0 &&
    box.y + box.height <= vp.height + 1 && box.x + box.width <= vp.width + 1;
}
