// Pinned runtime, loaded only when the learner runs their first program.
import { loadPyodide } from 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs';
import { SQL_EXECUTION } from './sql-runtime.js';

const ready = loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/' });
const OUTPUT_LIMIT = 12_000;

self.onmessage = async ({ data: { id, code, stdin, tests, setup = '', language = 'python' } }) => {
  let pyodide;
  let globals;
  let output = '';
  let truncated = false;
  let oldDirectory;
  const directory = `/home/pyodide/run-${id}`;
  const append = text => {
    const remaining = OUTPUT_LIMIT - output.length;
    if (remaining > 0) output += (text + '\n').slice(0, remaining);
    if (text.length + 1 > remaining) truncated = true;
  };
  try {
    pyodide = await ready;
    // sqlite3 is a separately packaged standard-library module in this runtime.
    if (language === 'sql' || /(?:^|\n)\s*(?:import sqlite3|from sqlite3\b)/.test(code + '\n' + setup)) await pyodide.loadPackage('sqlite3');
    self.postMessage({ type: 'ready' });
    self.postMessage({ type: 'running', id });
    const lines = stdin === '' ? [] : stdin.replace(/\r\n/g, '\n').split('\n');
    let inputIndex = 0;
    pyodide.setStdout({ batched: append });
    pyodide.setStderr({ batched: append });
    pyodide.setStdin({ stdin: () => inputIndex < lines.length ? lines[inputIndex++] : null });
    oldDirectory = pyodide.FS.cwd();
    pyodide.FS.mkdirTree(directory);
    pyodide.FS.chdir(directory);
    globals = pyodide.runPython('dict(__name__="__main__")');
    globals.set('__source__', code);
    if (setup) await pyodide.runPythonAsync(setup, { globals, filename: 'sample_data.py' });
    if (language === 'sql') {
      globals.set('__sql__', code);
      await pyodide.runPythonAsync(SQL_EXECUTION, {globals});
    } else await pyodide.runPythonAsync(code, { globals, filename: 'your_code.py' });
    let checkError = '';
    if (tests) {
      globals.set('__output__', output);
      try { await pyodide.runPythonAsync(tests, { globals, filename: 'practice_check.py' }); }
      catch (error) { checkError = error.message; }
    }
    self.postMessage({ type: 'result', id, output, truncated, passed: Boolean(tests) && !checkError, checkError });
  } catch (error) {
    self.postMessage({ type: 'result', id, output, truncated, error: error.message });
  } finally {
    if (globals?.has('connection')) {
      const connection = globals.get('connection');
      try { connection.close(); } catch { /* Learner may have closed it already. */ }
      finally { connection.destroy?.(); }
    }
    globals?.destroy();
    if (pyodide && oldDirectory) {
      pyodide.FS.chdir(oldDirectory);
      pyodide.runPython(`import shutil as _cleanup; _cleanup.rmtree(${JSON.stringify(directory)}, ignore_errors=True); del _cleanup`);
    }
  }
};
