// Keep Python off the UI thread. Terminating the worker also stops infinite loops.
export class PythonRunner {
  constructor(onState = () => {}) {
    this.onState = onState;
    this.worker = null;
    this.pending = null;
    this.sequence = 0;
    this.ready = false;
  }

  run(code, stdin = '', tests = '', setup = '', language = 'python') {
    if (this.pending) return Promise.reject(new Error('A program is already running. Stop it before starting another.'));
    return new Promise((resolve, reject) => {
      const id = ++this.sequence;
      this.pending = { id, resolve, reject };
      this.onState(this.ready ? 'running' : 'loading');
      this.timer = setTimeout(() => this.stop(this.ready ? 'Stopped after 15 seconds. Check for a loop that never finishes.' : 'Python took too long to load. Check your internet connection and try Run again.'), this.ready ? 15_000 : 90_000);
      if (!this.worker) {
        try {
          this.worker = new Worker(new URL('./python-worker.js', import.meta.url), { type: 'module' });
          const worker = this.worker;
          worker.onmessage = ({ data }) => { if (this.worker === worker) this.receive(data); };
          worker.onerror = () => { if (this.worker === worker) this.stop('Could not load Python. Check your connection to cdn.jsdelivr.net, then try Run again.'); };
        } catch { this.stop('This browser could not start the Python worker. Try a current Firefox, Chrome, Edge, or Safari.'); return; }
      }
      this.worker.postMessage({ id, code, stdin, tests, setup, language });
    });
  }

  receive(data) {
    if (data.type === 'ready') { this.ready = true; return; }
    if (!this.pending || data.id !== this.pending.id) return;
    if (data.type === 'running') {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.stop('Stopped after 15 seconds. Look for a loop that never finishes, then try again.'), 15_000);
      this.onState('running');
      return;
    }
    const { resolve } = this.pending;
    if (data.error && !this.ready) { this.worker?.terminate(); this.worker = null; }
    clearTimeout(this.timer);
    this.pending = null;
    this.onState('idle');
    resolve(data);
  }

  stop(message = 'Program stopped. You can edit it and run again.') {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    clearTimeout(this.timer);
    const pending = this.pending;
    this.pending = null;
    this.onState('idle');
    pending?.reject(new Error(message));
  }
}
