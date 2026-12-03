import { expect, test } from '@playwright/test';

const endpoint = '**/api/tasks';

async function capture(page, filename) {
  if (process.env.CAPTURE_EVIDENCE === '1') {
    await page.screenshot({ path: `evidence/${filename}.png`, fullPage: true, animations: 'disabled' });
  }
}

test('реальный API практики 4: создать задачу и прочитать её из SQLite после перезагрузки', async ({ page }) => {
  await page.setViewportSize({ width: 1152, height: 680 });
  const list = page.getByRole('region', { name: 'Список задач' });
  const form = page.getByRole('form', { name: 'Добавление задачи' });
  const title = form.getByLabel('Название задачи');

  await page.goto('/');
  await expect(list.getByText('Пока задач нет')).toBeVisible();
  await capture(page, '01-empty');
  await page.keyboard.press('Tab');
  await expect(title).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(title).toHaveAccessibleDescription('Введи название задачи.');
  await capture(page, '07-validation-focus');

  await title.fill('Сдать лабораторную');
  await form.getByLabel('Предмет').fill('Алгоритмы');
  await form.getByLabel('Срок').fill('2026-12-15');
  await capture(page, '02-input');

  // Interrupt the first request at the browser for a deterministic network error.
  await page.route(endpoint, (route) => route.abort('failed'), { times: 1 });
  await form.getByRole('button', { name: 'Добавить задачу' }).click();
  await expect(form.getByRole('alert')).toContainText('Не удалось сохранить задачу');
  await expect(title).toHaveValue('Сдать лабораторную');
  await capture(page, '03-error');

  // The API still handles the retry and commits to SQLite. Hold its response only for the evidence screenshot.
  const responseGate = Promise.withResolvers();
  if (process.env.CAPTURE_EVIDENCE === '1') {
    await page.route(endpoint, async (route) => {
      const response = await route.fetch();
      await responseGate.promise;
      await route.fulfill({ response });
    }, { times: 1 });
  }
  const saved = page.waitForResponse((response) => response.url().endsWith('/api/tasks') && response.request().method() === 'POST');
  await form.getByRole('button', { name: 'Повторить попытку' }).click();
  try {
    if (process.env.CAPTURE_EVIDENCE === '1') {
      await expect(form.getByRole('button', { name: 'Сохраняем…' })).toBeDisabled();
      await capture(page, '04-saving');
    }
  } finally {
    responseGate.resolve();
  }
  expect((await saved).status()).toBe(201);
  await expect(list.getByRole('listitem')).toContainText('Сдать лабораторную');
  await expect(list.getByRole('listitem')).toContainText('Алгоритмы');
  await expect(form.getByText('Задача добавлена.')).toBeVisible();
  await capture(page, '05-success');

  await page.reload();
  await expect(list.getByRole('listitem')).toContainText('Сдать лабораторную');
  await expect(list.getByRole('listitem')).toContainText('Срок: 15.12.2026');
  await page.setViewportSize({ width: 360, height: 740 });
  await capture(page, '06-mobile');
});
