import { course } from './course.js';
export const STORAGE_KEY = course.storageKey;

export function emptyProgress() {
  return { version: 1, completed: [], passed: [], quizzes: {}, drafts: {}, inputs: {}, last: '', sandbox: course.starterCode || '# Make something small.\nprint("Hello, Python!")\n', sandboxInput: '', sandboxLesson: '' };
}

export function readProgress(storage, lessonIds) {
  const initial = emptyProgress();
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY));
    if (!saved || saved.version !== 1) return initial;
    const validIds = new Set(lessonIds);
    const ids = value => Array.isArray(value) ? [...new Set(value.filter(id => validIds.has(id)))] : [];
    const record = (value, validate) => value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).filter(([id, item]) => validIds.has(id) && validate(item))) : {};
    return {
      ...initial,
      completed: ids(saved.completed),
      passed: ids(saved.passed),
      quizzes: record(saved.quizzes, value => Number.isInteger(value) && value >= 0 && value < 4),
      drafts: record(saved.drafts, value => typeof value === 'string' && value.length <= 100_000),
      inputs: record(saved.inputs, value => typeof value === 'string' && value.length <= 10_000),
      last: validIds.has(saved.last) ? saved.last : '',
      sandbox: typeof saved.sandbox === 'string' && saved.sandbox.length <= 100_000 ? saved.sandbox : initial.sandbox,
      sandboxInput: typeof saved.sandboxInput === 'string' && saved.sandboxInput.length <= 10_000 ? saved.sandboxInput : '',
      sandboxLesson: validIds.has(saved.sandboxLesson) ? saved.sandboxLesson : ''
    };
  } catch { return initial; }
}

export function writeProgress(storage, progress) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(progress)); return true; }
  catch { return false; }
}

export function nextLesson(lessons, completed) {
  return lessons.find(lesson => !completed.includes(lesson.id)) || null;
}
