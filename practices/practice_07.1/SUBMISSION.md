# Практика 7.1 — результаты

Workflow опубликован в учебном n8n. Для проверки использован [тестовый PR №8](https://github.com/pikmi064/ITMOv2/pull/8).

## Подтверждения

| Критерий | Что видно при проверке | Артефакты |
|---|---|---|
| Вторая модель | `/make_other_ai_review` запустила `deepseek/deepseek-v3.2` и опубликовала второй разбор. | [Запуск №10058](https://n8n-itmo.cyrweb.ru/workflow/u4V4iEKtydSvmSTu/executions/10058), [скриншот](evidence/02-second-model-execution.png) |
| Data Table | После публикации ревью записан GitHub ID PR `5622028769`. После ответа второй модели в таблице по-прежнему одна строка с этим ID. | [Запуск №10057](https://n8n-itmo.cyrweb.ru/workflow/u4V4iEKtydSvmSTu/executions/10057), [скриншот запуска](evidence/01-primary-review-and-table.png), [скриншот таблицы](evidence/04-data-table.png) |
| Повторная команда | Второй `/make_ai_review` остановился на проверке таблицы. Модель и публикация пропущены. | [Запуск №10059](https://n8n-itmo.cyrweb.ru/workflow/u4V4iEKtydSvmSTu/executions/10059), [скриншот](evidence/03-duplicate-skipped.png) |
| Точечные комментарии | Обе модели оставили комментарии на изменённых строках в обоих файлах. | [Files changed](https://github.com/pikmi064/ITMOv2/pull/8/changes), [первый файл](evidence/05-inline-average-score.png), [второй файл](evidence/06-inline-first-rating.png) |

GPT-5.2 предложила явно отклонять пустой ввод, например через `ValueError`. DeepSeek предложила возвращать значение по умолчанию или `None`. Обе модели нашли деление на ноль и обращение к первому элементу пустого списка.

## Как работает сценарий

GitHub Trigger принимает события открытия PR и новые комментарии. Открытие PR и `/make_ai_review` выбирают `openai/gpt-5.2`. Для `/make_ai_review` нода Data Table проверяет `pr_id` до чтения diff. Команда `/make_other_ai_review` выбирает DeepSeek и проходит напрямую к чтению diff. После успешной публикации результат записывается через Upsert.

Сценарий делит патч каждого файла по заголовкам `@@` и сам вычисляет координаты изменённых строк. Модель получает ID блоков и возвращает текст. Сценарий сопоставляет текст с координатами и отправляет комментарии в GitHub одним запросом с SHA коммита.

Для повторного импорта [workflow.json](workflow.json) подключите свои GitHub API и OpenAI API credentials. В том же проекте n8n нужна Data Table `practice_07_1_reviews` со строковой колонкой `pr_id`. В экспорте сохранены настройки нод, а привязки к учётным данным аккаунта удалены.
