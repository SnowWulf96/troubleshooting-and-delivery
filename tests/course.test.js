import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessons, modules, reference} from '../curriculum.js';
import {readProgress, writeProgress, emptyProgress, nextLesson, STORAGE_KEY} from '../progress.js';
import {PythonRunner} from '../runner.js';

test('curriculum has unique routes and complete learning activities', () => {
  assert.equal(lessons.length, new Set(lessons.map(l=>l.id)).size);
  assert.equal(modules.length, new Set(modules.map(m=>m.id)).size);
  for (const l of lessons) {
    assert.match(l.id,/^[a-z0-9-]+$/);
    assert.ok(l.paragraphs.length >= 2);
    assert.ok(l.exercise.tests && l.exercise.solution && l.exercise.starter);
    assert.ok(l.exercise.hints.length >= 2);
    assert.ok(l.quiz.correct >= 0 && l.quiz.correct < l.quiz.options.length);
    assert.ok(l.steps.length && l.takeaways.length && l.gotcha);
    assert.ok(l.exercise.solution !== l.exercise.starter);
  }
  for (const r of reference) assert.ok(lessons.some(l => l.id === r.lesson));
});
test('bad, stale, or hostile stored progress is filtered', () => {
  const ids = lessons.map(l=>l.id);
  for (const raw of ['{', 'null', '[]', '{"version":999}']) assert.deepEqual(readProgress({getItem:()=>raw},ids),emptyProgress());
  const value = {version:1, completed:[ids[0],ids[0],'missing'],passed:['missing'],quizzes:{[ids[0]]:2,[ids[1]]:-1},drafts:{[ids[0]]:'print("ok")',missing:'no',[ids[1]]:5},last:'missing'};
  const result = readProgress({getItem:()=>JSON.stringify(value)},ids);
  assert.deepEqual(result.completed,[ids[0]]);
  assert.deepEqual(result.passed,[]);
  assert.deepEqual(result.drafts,{[ids[0]]:'print("ok")'});
  assert.equal(result.last,'');
  assert.deepEqual(readProgress({getItem:()=>{throw Error();}},ids),emptyProgress());
  assert.equal(writeProgress({setItem:()=>{throw Error();}},result),false);
});
test('progress round-trips and next lesson handles course completion', () => {
  const memory = new Map();
  const storage = {getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const value = emptyProgress(); value.completed=[lessons[0].id]; value.drafts[lessons[0].id]='print(3)';
  assert.equal(writeProgress(storage,value),true);
  assert.ok(memory.has(STORAGE_KEY));
  assert.deepEqual(readProgress(storage,lessons.map(l=>l.id)),value);
  assert.equal(nextLesson(lessons,value.completed).id,lessons[1].id);
  assert.equal(nextLesson(lessons,lessons.map(l=>l.id)),null);
});
test('runner completes, rejects concurrent work, stops, and ignores stale replies',async () => {
  const workers = [];
  const original = globalThis.Worker;
  globalThis.Worker = class { constructor(){workers.push(this);} postMessage(value){this.sent=value;} terminate(){this.terminated=true;} };
  try {
    const runner = new PythonRunner();
    const first=runner.run('print(1)');
    await assert.rejects(runner.run('print(2)'),/already running/);
    workers[0].onmessage({data:{type:'ready'}});
    workers[0].onmessage({data:{id:1,type:'running'}});
    workers[0].onmessage({data:{id:1,type:'result',output:'1\n'}});
    assert.equal((await first).output,'1\n');
    const stopped=runner.run('while True: pass');
    runner.stop();
    await assert.rejects(stopped,/stopped/);
    assert.equal(workers[0].terminated,true);
    const fresh=runner.run('print(3)');
    workers[0].onmessage({data:{id:2,type:'result',output:'stale'}});
    workers[1].onmessage({data:{id:3,type:'result',output:'3\n'}});
    assert.equal((await fresh).output,'3\n');
    runner.stop();
  } finally {globalThis.Worker=original;}
});
test('page assets and module imports exist',async()=>{
  for (const file of ['index.html','styles.css','app.js','course.js','progress.js','runner.js','python-worker.js','curriculum.js']) {
    const text=await readFile(new URL(`../${file}`,import.meta.url),'utf8');
    for (const match of text.matchAll(/from ['"]\.\/([^'"]+)['"]/g)) await readFile(new URL(`../${match[1]}`,import.meta.url));
  }
});
