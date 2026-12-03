import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Alert, Box, Button, Card, Chip, CircularProgress, Container, CssBaseline,
  Stack, TextField, ThemeProvider, Typography,
} from '@mui/material';
import { colors, theme } from './theme';

const emptyForm = { title: '', subject: '', deadline: '' };
const formatDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeZone: 'UTC' });

async function requestTasks(options) {
  const response = await fetch('/api/tasks', options);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function compareTasks(first, second) {
  return first.done - second.done
    || Number(!first.deadline) - Number(!second.deadline)
    || first.deadline.localeCompare(second.deadline)
    || second.id - first.id;
}

function validate(form, invalidDate) {
  const errors = {};
  const title = Array.from(form.title.trim()).length;
  if (!title) errors.title = 'Введи название задачи.';
  if (title > 160) errors.title = 'Название должно содержать не больше 160 символов.';
  if (Array.from(form.subject.trim()).length > 80) errors.subject = 'Предмет должен содержать не больше 80 символов.';
  if (invalidDate) errors.deadline = 'Введи корректную дату.';
  return errors;
}

function TaskForm({ onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const pending = useRef(false);
  const titleInput = useRef(null);
  const subjectInput = useRef(null);
  const deadlineInput = useRef(null);
  const saving = status === 'saving';

  function edit(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
    if (status !== 'error') setStatus('idle');
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;

    const issues = validate(form, !deadlineInput.current.validity.valid);
    setErrors(issues);
    const fields = { title: titleInput, subject: subjectInput, deadline: deadlineInput };
    const firstError = fields[Object.keys(issues)[0]];
    if (firstError) {
      firstError.current.focus();
      return;
    }

    pending.current = true;
    setStatus('saving');
    try {
      const task = await requestTasks({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: form.title.trim(), subject: form.subject.trim(), deadline: form.deadline }),
      });
      onCreated(task);
      setForm(emptyForm);
      setStatus('success');
    } catch {
      setStatus('error');
    } finally {
      pending.current = false;
    }
  }

  return (
    <Card component="section" aria-labelledby="form-heading" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 1.5 }}>
      <Typography id="form-heading" variant="h2" mb={0.75}>Новая задача</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>Название обязательно. Остальное можно пропустить.</Typography>
      <Stack component="form" aria-label="Добавление задачи" noValidate onSubmit={submit} spacing={2}>
        <TextField fullWidth required id="task-title" name="title" label="Название задачи" value={form.title}
          disabled={saving} inputRef={titleInput} onChange={edit} error={Boolean(errors.title)}
          helperText={errors.title} placeholder="Например, сдать лабораторную" />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField fullWidth id="task-subject" name="subject" label="Предмет" value={form.subject}
            disabled={saving} inputRef={subjectInput} onChange={edit} error={Boolean(errors.subject)} helperText={errors.subject} />
          <TextField fullWidth id="task-deadline" name="deadline" label="Срок" type="date" value={form.deadline}
            disabled={saving} inputRef={deadlineInput} onChange={edit} error={Boolean(errors.deadline)} helperText={errors.deadline}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: '9999-12-31', min: '0001-01-01' } }} />
        </Stack>
        {status === 'error' && <Alert severity="error">Не удалось сохранить задачу. Проверь подключение и повтори попытку.</Alert>}
        <Button type="submit" variant="contained" disabled={saving} sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}
          startIcon={saving ? <CircularProgress color="inherit" size={16} aria-hidden="true" /> : undefined}>
          {saving ? 'Сохраняем…' : status === 'error' ? 'Повторить попытку' : 'Добавить задачу'}
        </Button>
        <Box role="status">
          {saving && <Typography variant="body2" color="text.secondary">Задача сохраняется.</Typography>}
          {status === 'success' && <Alert severity="success" role="presentation">Задача добавлена.</Alert>}
        </Box>
      </Stack>
    </Card>
  );
}

function TaskList({ tasks, status, retry }) {
  return (
    <Card component="section" aria-labelledby="list-heading" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 1.5 }}>
      <Stack direction="row" spacing={1} alignItems="center" mb={2.5}>
        <Typography id="list-heading" variant="h2">Список задач</Typography>
        {status === 'ready' && <Chip size="small" color="primary" variant="outlined" label={tasks.length} aria-label={`Всего задач: ${tasks.length}`} />}
      </Stack>
      {status === 'loading' && (
        <Stack direction="row" role="status" spacing={1.5} alignItems="center" py={2}>
          <CircularProgress size={22} aria-hidden="true" />
          <Typography>Загружаем задачи…</Typography>
        </Stack>
      )}
      {status === 'error' && (
        <Stack spacing={1.5}>
          <Alert severity="error">Не удалось загрузить список задач.</Alert>
          <Button variant="outlined" onClick={retry} sx={{ alignSelf: 'flex-start' }}>Загрузить снова</Button>
        </Stack>
      )}
      {status === 'ready' && tasks.length === 0 && (
        <Box sx={{ bgcolor: colors.soft, border: `1px dashed ${colors.softBorder}`, borderRadius: 1, px: 2, py: 4, textAlign: 'center' }}>
          <Typography fontWeight={700}>Пока задач нет</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>Добавь первую задачу через форму.</Typography>
        </Box>
      )}
      {tasks.length > 0 && (
        <Stack component="ul" aria-label="Учебные задачи" spacing={1.25} sx={{ p: 0, m: 0, listStyle: 'none' }}>
          {tasks.map((task) => (
            <Card component="li" key={task.id} sx={{ bgcolor: 'background.default', p: 2, overflowWrap: 'anywhere' }}>
              <Typography component="h3" fontWeight={700}>{task.title}</Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {[task.subject, task.deadline && `Срок: ${formatDate.format(new Date(task.deadline))}`].filter(Boolean).join(' · ') || 'Без предмета и срока'}
              </Typography>
              {task.done === 1 && <Chip size="small" label="Выполнено" sx={{ mt: 1 }} />}
            </Card>
          ))}
        </Stack>
      )}
    </Card>
  );
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    requestTasks({ signal: controller.signal }).then((rows) => {
      if (controller.signal.aborted) return;
      // A creation can finish before an earlier list request; retain both results.
      setTasks((current) => [...new Map([...rows, ...current].map((row) => [row.id, row])).values()].sort(compareTasks));
      setStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, [attempt]);

  function addTask(task) {
    setTasks((current) => [...current.filter((row) => row.id !== task.id), task].sort(compareTasks));
  }

  function retry() {
    setStatus('loading');
    setAttempt((current) => current + 1);
  }

  return (
    <>
      <Box component="header" sx={{ bgcolor: colors.hero, color: 'white', py: { xs: 4, sm: 5 } }}>
        <Container maxWidth="lg">
          <Stack direction="row" alignItems="center" spacing={1.25} mb={2}>
            <Box aria-hidden="true" sx={{ display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: 0.75, bgcolor: '#d9c8ff', color: colors.hero, fontWeight: 800 }}>✓</Box>
            <Typography variant="overline" sx={{ letterSpacing: '0.12em', fontWeight: 750 }}>После пары</Typography>
          </Stack>
          <Typography variant="h1">Учебные задачи</Typography>
          <Typography sx={{ mt: 1, color: colors.heroText }}>Запиши, что нужно сделать, и держи дедлайны под рукой.</Typography>
        </Container>
      </Box>
      <Container component="main" maxWidth="lg" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 5fr) minmax(0, 7fr)' }, alignItems: 'start', gap: 3, py: 4 }}>
        <TaskForm onCreated={addTask} />
        <TaskList tasks={tasks} status={status} retry={retry} />
      </Container>
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <ThemeProvider theme={theme}><CssBaseline /><App /></ThemeProvider>,
);
