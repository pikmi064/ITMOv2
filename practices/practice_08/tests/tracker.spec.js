import { expect, test } from '@playwright/test';

const endpoint = '**/api/tasks';
const created = { id: 1, title: 'Сдать лабораторную', subject: 'Алгоритмы', deadline: '2026-12-15', done: 0 };

test('пустой список и поля формы видны', async ({ page }) => {
  await page.route(endpoint, (route) => route.fulfill({ json: [] }));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Учебные задачи' })).toBeVisible();
  await expect(page.getByLabel('Название задачи')).toBeEditable();
  await expect(page.getByLabel('Предмет')).toBeEditable();
  await expect(page.getByLabel('Срок')).toBeEditable();
  await expect(page.getByRole('button', { name: 'Добавить задачу' })).toBeEnabled();
  await expect(page.getByText('Пока задач нет')).toBeVisible();
});

test('валидация: пустое название, пробелы и превышение длины не отправляются', async ({ page }) => {
  let posts = 0;
  await page.route(endpoint, (route) => {
    if (route.request().method() === 'POST') posts += 1;
    return route.fulfill({ json: [] });
  });
  await page.goto('/');
  const title = page.getByLabel('Название задачи');
  const subject = page.getByLabel('Предмет');
  const submit = page.getByRole('button', { name: 'Добавить задачу' });

  await submit.click();
  await expect(title).toBeFocused();
  await expect(title).toHaveAccessibleDescription('Введи название задачи.');
  await title.fill('   ');
  await submit.click();
  await expect(title).toHaveAccessibleDescription('Введи название задачи.');
  await title.fill('я'.repeat(161));
  await submit.click();
  await expect(title).toHaveAccessibleDescription('Название должно содержать не больше 160 символов.');
  await title.fill('Корректное название');
  await subject.fill('я'.repeat(81));
  await submit.click();
  await expect(subject).toBeFocused();
  await expect(subject).toHaveAccessibleDescription('Предмет должен содержать не больше 80 символов.');
  await expect(title).not.toHaveAttribute('aria-invalid', 'true');
  expect(posts).toBe(0);
});

test('добавление задачи: ввод, отправка, карточка и очистка формы', async ({ page }) => {
  await page.route(endpoint, (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] });
    expect(route.request().postDataJSON()).toEqual({ title: created.title, subject: created.subject, deadline: created.deadline });
    return route.fulfill({ status: 201, json: created });
  });
  await page.goto('/');
  const title = page.getByLabel('Название задачи');
  await title.fill(` ${created.title} `);
  await page.getByLabel('Предмет').fill(created.subject);
  await page.getByLabel('Срок').fill(created.deadline);
  await page.getByRole('button', { name: 'Добавить задачу' }).click();

  const card = page.getByRole('listitem');
  await expect(card.getByRole('heading', { name: created.title })).toBeVisible();
  await expect(card).toContainText('Алгоритмы · Срок: 15.12.2026');
  await expect(page.getByText('Задача добавлена.')).toBeVisible();
  await expect(page.getByText('Пока задач нет')).toHaveCount(0);
  await expect(title).toHaveValue('');
  await expect(page.getByLabel('Предмет')).toHaveValue('');
  await expect(page.getByLabel('Срок')).toHaveValue('');
});

test('ожидающий POST блокирует повторные клики, Enter и событие отправки', async ({ page }) => {
  let posts = 0;
  const responseGate = Promise.withResolvers();
  await page.route(endpoint, async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] });
    posts += 1;
    await responseGate.promise;
    return route.fulfill({ status: 201, json: created });
  });
  await page.goto('/');
  await page.getByLabel('Название задачи').fill(created.title);
  const button = page.getByRole('button', { name: 'Добавить задачу' });
  const bounds = await button.boundingBox();
  await page.mouse.dblclick(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);

  try {
    await expect(page.getByRole('button', { name: 'Сохраняем…' })).toBeDisabled();
    await expect(page.getByText('Задача сохраняется.')).toBeVisible();
    await page.keyboard.press('Enter');
    await page.getByRole('form', { name: 'Добавление задачи' }).dispatchEvent('submit');
    await expect.poll(() => posts).toBe(1);
  } finally {
    responseGate.resolve();
  }
  await expect(page.getByRole('heading', { name: created.title })).toBeVisible();
  expect(posts).toBe(1);
});

test('ошибка сохранения оставляет введённое и позволяет повторить запрос', async ({ page }) => {
  let posts = 0;
  await page.route(endpoint, (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] });
    posts += 1;
    if (posts === 1) return route.fulfill({ status: 500, json: { error: 'Ошибка сохранения' } });
    return route.fulfill({ status: 201, json: created });
  });
  await page.goto('/');
  const title = page.getByLabel('Название задачи');
  const subject = page.getByLabel('Предмет');
  const deadline = page.getByLabel('Срок');
  await title.fill(` ${created.title} `);
  await subject.fill(created.subject);
  await deadline.fill(created.deadline);
  await page.getByRole('button', { name: 'Добавить задачу' }).click();

  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить задачу');
  await expect(title).toHaveValue(` ${created.title} `);
  await expect(subject).toHaveValue(created.subject);
  await expect(deadline).toHaveValue(created.deadline);
  await expect(page.getByText('Пока задач нет')).toBeVisible();
  await page.getByRole('button', { name: 'Повторить попытку' }).click();
  await expect(page.getByRole('heading', { name: created.title })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(posts).toBe(2);
});

test('загрузка списка, ошибка GET и восстановление списка', async ({ page }) => {
  const responseGate = Promise.withResolvers();
  await page.route(endpoint, async (route) => {
    await responseGate.promise;
    return route.fulfill({ status: 500, json: { error: 'Ошибка чтения' } });
  }, { times: 1 });
  await page.goto('/');
  try {
    await expect(page.getByText('Загружаем задачи…')).toBeVisible();
    await expect(page.getByText('Пока задач нет')).toHaveCount(0);
  } finally {
    responseGate.resolve();
  }
  await expect(page.getByRole('alert')).toContainText('Не удалось загрузить список задач');
  await page.route(endpoint, (route) => route.fulfill({ json: [{ ...created, done: 1 }] }));
  await page.getByRole('button', { name: 'Загрузить снова' }).click();
  await expect(page.getByRole('listitem')).toContainText(created.title);
  await expect(page.getByRole('listitem')).toContainText('Выполнено');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('на экране 360 px весь сценарий проходит с клавиатуры и видимым фокусом', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route(endpoint, (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [] });
    const data = route.request().postDataJSON();
    expect(data.title).toBe('Задача с клавиатуры');
    return route.fulfill({ status: 201, json: { id: 1, done: 0, ...data } });
  });
  await page.goto('/');

  await page.keyboard.press('Tab');
  const title = page.getByLabel('Название задачи');
  await expect(title).toBeFocused();
  await expect(page.locator('.MuiOutlinedInput-root').filter({ has: title })).toHaveCSS('outline-style', 'solid');
  await page.keyboard.type('Задача с клавиатуры');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Предмет')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Задача с клавиатуры' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('сохранение до завершения GET не теряет новую запись', async ({ page }) => {
  const responseGate = Promise.withResolvers();
  await page.route(endpoint, async (route) => {
    if (route.request().method() === 'POST') return route.fulfill({ status: 201, json: created });
    await responseGate.promise;
    return route.fulfill({ json: [{ ...created, id: 2, title: 'Уже была в списке' }] });
  });
  await page.goto('/');
  try {
    await page.getByLabel('Название задачи').fill(created.title);
    await page.getByRole('button', { name: 'Добавить задачу' }).click();
    await expect(page.getByRole('heading', { name: created.title })).toBeVisible();
  } finally {
    responseGate.resolve();
  }
  await expect(page.getByRole('heading', { name: 'Уже была в списке' })).toBeVisible();
  await expect(page.getByRole('heading', { name: created.title })).toBeVisible();
});
