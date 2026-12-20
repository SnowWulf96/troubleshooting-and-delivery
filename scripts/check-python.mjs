import * as curriculum from '../curriculum.js';
import { SQL_EXECUTION } from '../sql-runtime.js';
import { sqlRuntimeCases } from '../sql-runtime-cases.js';
const { lessons, exampleInput, adversarialCases = [], reference = [] } = curriculum;
import { spawnSync } from 'node:child_process';

const harness = `
import json, sys, io, contextlib, tempfile, os, traceback
payload = json.loads(sys.stdin.read())
failed = []
count = 0
for lesson in payload:
    for mode in lesson.get('modes', ('example', 'solution', 'starter')):
        code = lesson[mode]
        namespace = {'__name__': '__main__', '__source__': code}
        inputs = iter(lesson['example_input' if mode == 'example' else 'input'].splitlines())
        def read_input(prompt=''):
            print(prompt, end='')
            return next(inputs)
        namespace['input'] = read_input
        old = os.getcwd()
        with tempfile.TemporaryDirectory() as directory:
            os.chdir(directory)
            stage = 'program'
            try:
                output = io.StringIO()
                with contextlib.redirect_stdout(output):
                    exec(lesson['setup'], namespace)
                    if lesson['language'] == 'sql':
                        namespace['__sql__'] = code
                        exec(${JSON.stringify(SQL_EXECUTION)}, namespace)
                    else:
                        exec(compile(code, 'your_code.py', 'exec'), namespace)
                namespace['__output__'] = output.getvalue()
                stage = 'check'
                if mode != 'example':
                    exec(compile(lesson['tests'], 'practice_check.py', 'exec'), namespace)
                if mode in ('starter', 'counterexample'):
                    failed.append(lesson['id'] + ': incorrect program unexpectedly passes')
            except BaseException:
                if mode not in ('starter', 'counterexample') or (mode == 'counterexample' and stage != 'check'):
                    failed.append(lesson['id'] + ' ' + mode + ': ' + traceback.format_exc())
            finally:
                connection = namespace.get('connection')
                if connection is not None:
                    connection.close()
                os.chdir(old)
        count += 1
if failed:
    raise AssertionError('\\n'.join(failed))
print(str(count) + ' execution checks passed (examples, solutions, starters, and adversarial counterexamples).')
`;
const payload = lessons.map(l => ({id:l.id, example:l.example, solution:l.exercise.solution, starter:l.exercise.starter, tests:l.exercise.tests, input:l.exercise.input || '', example_input:exampleInput[l.id] || '', setup:l.setup || '', language:l.language || 'python'}));
for (const item of adversarialCases) {
  payload.push({...payload.find(l => l.id === item.lesson), id:`adversarial:${item.name}`, counterexample:item.code, modes:['counterexample']});
}
for (const item of reference) {
  payload.push({id:`reference:${item.lesson}`,example:item.playgroundCode || item.code,example_input:item.input || '',setup:'',language:'python',modes:['example']});
}
for (const item of sqlRuntimeCases) payload.push({id:`sql-runtime:${item.name}`,solution:item.code,tests:item.tests,input:'',setup:item.setup,language:'sql',modes:['solution']});
if (process.env.PYODIDE_MODULE) {
  const {loadPyodide} = await import(process.env.PYODIDE_MODULE);
  const runtime = await loadPyodide({ indexURL: new URL('./',process.env.PYODIDE_MODULE).pathname.replace(/^\/([A-Za-z]:)/,'$1') });
  runtime.globals.set('_check_payload', JSON.stringify(payload));
  try {
    if (payload.some(l => l.language === 'sql')) await runtime.loadPackage('sqlite3');
    await runtime.runPythonAsync(harness.replace('payload = json.loads(sys.stdin.read())', 'payload = json.loads(_check_payload)'));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
} else {
  const result = spawnSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-c',harness], {input:JSON.stringify(payload), encoding:'utf8'});
  if (result.error) throw result.error;
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.status || 0;
}
