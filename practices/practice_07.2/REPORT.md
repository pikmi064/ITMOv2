# Практика 7.2 — отчёт о работе

Репозиторий для демонстрации: [`pikmi064/ITMOv2`](https://github.com/pikmi064/ITMOv2/issues?q=is%3Aissue+%22Тест+7.2%22). Порядок импорта и настройки — в [README](README.md).

| Сценарий | Что сделано и проверено |
|---|---|
| [`issue-triage.json`](issue-triage.json) | Опубликован GitHub Trigger на `issues`. Фильтр пропускает только `opened`. После вызова классификатора Switch выбирает метку; при `confidence < 0.8` или неизвестном типе выставляется `needs-triage`, без комментария. Повторное событие пропускается, если Issue уже записан в Data Table. |
| [`classifier.json`](classifier.json) | Отдельный workflow принимает `title` и `body`, модель классифицирует Issue, Structured Output Parser проверяет формат. Вызов из основного workflow виден в [дочернем запуске №10070](evidence/06-classifier-subworkflow.png). |
| [`weekly-report.json`](weekly-report.json) | Cron: понедельник, 09:00 по Москве. Четыре запроса GitHub Search API собирают открытые и закрытые Issues, открытые и слитые PR. Code node группирует статистику по типам Issues и авторам. Data Table хранит неделю и её статистику; отчёт показывает Δ к предыдущей неделе и аннотацию Basic LLM Chain. |

## Подтверждения

- В GitHub: [#10 — `bug`](https://github.com/pikmi064/ITMOv2/issues/10), [#11 — `task`](https://github.com/pikmi064/ITMOv2/issues/11), [#12 — `needs-triage`, без комментария](https://github.com/pikmi064/ITMOv2/issues/12), [#13 — `feature`](https://github.com/pikmi064/ITMOv2/issues/13). Новые Issues #12 и #13 получили метки автоматически после публикации вебхука. В [повторном прогоне](evidence/05-triage-deduplication.png) классификатор не вызывается.
- В n8n: [запросы к GitHub и группировка](evidence/01-weekly-queries-and-report.png), [ручной запуск с Δ](evidence/03-weekly-delta-execution.png), [две недели в Data Table](evidence/04-weekly-data-table.png), [сформированный HTML](evidence/weekly-report-preview.html). Вторая неделя в примере неполная, что отмечено в отчёте.
- Gmail: [запуск №10080](https://n8n-itmo.cyrweb.ru/workflow/g8q6NaHjMe7z6cMH/executions/10080) отправил HTML за полную неделю. В [прогоне №10082](https://n8n-itmo.cyrweb.ru/workflow/g8q6NaHjMe7z6cMH/executions/10082) проверена отправка за неполную неделю: [письмо во входящих показывает Δ +4 Issues и +2 PR](evidence/07-gmail-inbox.png), ниже — [группировка и AI-комментарий](evidence/08-gmail-ai-comment.png). Сценарий опубликован с расписанием на понедельник, 09:00 по Москве.
