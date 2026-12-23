import {renderLessonTerms,renderGlossary,renderConceptPage,linkTerms} from './learning-notes.js';
import { course } from './course.js';
import { modules, lessons, reference, exampleInput } from './curriculum.js';
import { readProgress, writeProgress, emptyProgress, nextLesson } from './progress.js';
import { PythonRunner } from './runner.js';
import { checkReportedOutput } from './local-result.js';

const $ = selector => document.querySelector(selector);
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storage;
try { storage = localStorage; } catch { storage = {getItem: () => null, setItem: () => { throw Error(); }}; }
let progress = readProgress(storage, lessons.map(l => l.id));
let active = null;
let mode = 'example';
let busy = false;
let renderId = 0;
let exampleDraft = '';
let hintCount = 0;
let referenceQuery = '';
const lessonViews=new Map();
const localPowerShell = course.runtime === 'powershell';
const playgroundLanguage = course.playgroundLanguage || 'python';
const sandboxFixture = () => lessons.find(l=>l.id===progress.sandboxLesson) || lessons.find(l=>l.language===playgroundLanguage && l.setup);
const runner = new PythonRunner(state => {
  busy = state !== 'idle';
  if ($('#run-code')) $('#run-code').disabled = busy;
  if ($('#check-code')) $('#check-code').disabled = busy;
  if ($('#stop-code')) $('#stop-code').hidden = !busy;
  if ($('#runtime-status')) $('#runtime-status').textContent = state === 'loading' ? 'Loading Python… first run takes a moment' : state === 'running' ? 'Running…' : 'Ready when you are';
});

function save() {
  if (!writeProgress(storage, progress)) $('#storage-notice').hidden = false;
  updateHeader();
}
function updateHeader() {
  $('#header-progress').textContent = `${progress.completed.length} / ${lessons.length} complete`;
}
function announce(message) { $('#announcement').textContent = message; }
function button(href, text, primary = false) { return `<a class="button ${primary ? 'primary' : ''}" href="${href}">${text}</a>`; }
function meter() { return `<progress max="${lessons.length}" value="${progress.completed.length}" aria-label="Completed lessons">${progress.completed.length} of ${lessons.length}</progress>`; }
function moduleRows() {
  return modules.map((m, i) => `<a class="module-row" href="#/lesson/${m.lessons[0].id}"><span class="module-number">${String(i+1).padStart(2,'0')}</span><h3>${m.title}</h3><p>${m.tagline}</p><span class="module-count">${m.lessons.filter(l => progress.completed.includes(l.id)).length} / ${m.lessons.length} complete</span></a>`).join('');
}
function footer() {
  return `<footer class="page-footer"><span>${course.title} · Learn by doing</span>${course.companion ? `<a href="${course.companion[1]}">${course.companion[0]}</a>` : ''}<a href="${course.repository}" target="_blank" rel="noreferrer">Source on GitHub</a><a href="#/progress">Your progress</a></footer>`;
}
function home() {
  const next = nextLesson(lessons, progress.completed);
  const resume = lessons.find(l => l.id === progress.last) || next || lessons[0];
  $('#app').innerHTML = `<main id="main" class="home" tabindex="-1">
    <section class="hero"><div><p class="eyebrow"><span class="accent">A practical beginning</span> · ${lessons.length} lessons · your own pace</p><h1>${course.headline}</h1><p class="hero-note">Learn it. Try it. Make it yours.</p></div>
    <div class="hero-right"><p class="lead">${course.description}</p><p>${course.introduction}</p><div class="button-row">${button(`#/lesson/${resume.id}`, progress.last ? 'Continue learning' : 'Start from the beginning', true)}${button('#/playground','Just let me try it')}</div><p class="small-note">${localPowerShell ? 'Use PowerShell 7 for local practice. No sign-up. Progress stays in this browser.' : 'Browser exercises need no installation or sign-up. External labs may need tools. Progress stays in this browser.'}</p></div></section>
    <section class="preview-strip" aria-label="What learning looks like"><span class="eyebrow">${course.previewCode ? 'Follow the data' : 'Your first small win'}</span><pre><code>${course.previewCode ? escape(course.previewCode) : '<span class="code-yellow">print</span>(<span class="code-green">"I can do this."</span>)'}</code></pre><div class="preview-result"><span class="eyebrow">${course.previewCode ? 'The goal' : 'Output'}</span><span>${escape(course.previewOutput || 'I can do this.')}</span></div></section>
    <section class="path-cards"><a href="#/learn" class="path-card"><p class="eyebrow">The guided route</p><h2>A little more<br>each lesson.</h2><p>Clear explanations, working examples, checked exercises, and a quick question to make it stick.</p><span>${modules.length} modules · ${lessons.length} lessons</span></a><a href="#/reference" class="path-card"><p class="eyebrow">When you need a reminder</p><h2>Keep the useful<br>bits close.</h2><p>A searchable cheat sheet, an open playground, and examples you can change and download.</p><span>Look it up · try it out</span></a></section>
    <section class="curriculum-section"><div class="section-title"><h2>The course, step by step.</h2><span class="eyebrow">Start anywhere. Come back anytime.</span></div>${moduleRows()}</section>
    <section class="bottom-callout"><p class="eyebrow">A good way to start</p><h2>One lesson.<br>One small win.</h2><p>Read it. Run it. Change something. A mistake is something you can learn from.</p>${button(`#/lesson/${lessons[0].id}`, 'Take the first step', true)}</section>
  </main>${footer()}`;
  if (course.requirementsNotice) $('.hero-right>.small-note').textContent=course.requirementsNotice;
  if (localPowerShell) $('.path-card>p:not(.eyebrow)').textContent='Core concepts, working scripts, guided local practice, reported-output checks, and quick questions to make it stick.';
}
function sidebar(current) {
  return `<aside class="sidebar" id="lesson-sidebar"><div class="sidebar-heading"><h2 class="eyebrow">Your learning path</h2><button class="text-button mobile-close" data-action="menu">Close</button></div><label class="sr-only" for="lesson-search">Find a lesson</label><input type="search" id="lesson-search" placeholder="Find a lesson…" autocomplete="off"><nav aria-label="Lessons">${modules.map((m,i) => `<section class="nav-module"><h3><span style="color:${m.color}">${String(i+1).padStart(2,'0')}</span> ${m.title}</h3>${m.lessons.map(l => `<a class="lesson-link ${l.id === current?.id ? 'active' : ''}" href="#/lesson/${l.id}" ${l.id === current?.id ? 'aria-current="page"' : ''} data-search="${escape(`${m.title} ${l.title}`.toLowerCase())}"><span class="lesson-tick ${progress.completed.includes(l.id) ? 'done' : ''}" aria-label="${progress.completed.includes(l.id) ? 'Completed' : 'Incomplete'}">${progress.completed.includes(l.id) ? '✓' : ''}</span><span>${l.title}</span></a>`).join('')}</section>`).join('')}</nav><p class="small-note" id="lesson-search-empty" hidden>No lessons match. Try a different word.</p><a class="sidebar-progress" href="#/progress">${progress.completed.length} of ${lessons.length} lessons complete${meter()}</a></aside>`;
}
function editor(code, input, language = 'python') {
  if (language === 'powershell') return powershellEditor(code);
  return `<section class="code-panel" aria-label="Interactive code editor"><div class="code-toolbar"><span class="file-label">${language === 'sql' ? 'practice.sql' : 'practice.py'}</span><div><button class="text-button" data-action="reset-code">Reset code</button><button class="text-button" data-action="download">Download</button></div></div><div class="editor-wrap"><pre class="line-numbers" aria-hidden="true" id="line-numbers"></pre><label class="sr-only" for="code-editor">${language === 'sql' ? 'SQL' : 'Python'} code</label><textarea id="code-editor" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" maxlength="100000" wrap="off">${escape(code)}</textarea></div><p class="editor-help">${language === 'sql' ? 'Run one SQL statement at a time against the lesson’s sample data.' : 'Use four spaces to indent.'} <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to run.</p><details class="input-details" ${input ? 'open' : ''}><summary>Program input <span>one line for each input() call</span></summary><label class="sr-only" for="program-input">Program input</label><textarea id="program-input" rows="3" maxlength="10000" placeholder="Type input values here before running…">${escape(input)}</textarea></details><div class="run-toolbar"><div class="button-row"><button class="button primary" id="run-code" data-action="run">Run code</button>${active && mode === 'practice' ? '<button class="button" id="check-code" data-action="check">Check my work</button>' : ''}<button class="button danger" id="stop-code" data-action="stop" hidden>Stop</button></div><span id="runtime-status" class="small-note" role="status">Python loads on your first run</span></div><div class="output-heading"><h3 class="eyebrow">Output</h3><button class="text-button" data-action="clear-output">Clear</button></div><pre id="output" class="output" tabindex="0" aria-label="Program output">Your output will appear here.</pre><p id="run-feedback" class="feedback" role="status"></p><p class="runtime-note">Runs on your device with Pyodide. The first run needs an internet connection. Files are temporary and start fresh each run.</p></section>`;
}
function powershellEditor(code) {
  return `<section class="code-panel" aria-label="PowerShell practice editor"><div class="code-toolbar"><span class="file-label">practice.ps1</span><div><button class="text-button" data-action="reset-code">Reset code</button><button class="text-button" data-action="download">Download</button></div></div><div class="editor-wrap"><pre class="line-numbers" id="line-numbers" aria-hidden="true"></pre><label class="sr-only" for="code-editor">PowerShell code</label><textarea id="code-editor" spellcheck="false" autocapitalize="off" maxlength="100000" wrap="off">${escape(code)}</textarea></div><p class="editor-help">Run in PowerShell 7 in an empty practice folder on your computer. This page does not execute PowerShell. Ctrl + Enter copies the code.</p><textarea id="program-input" hidden></textarea><div class="run-toolbar"><div class="button-row"><button class="button primary" id="run-code" data-action="run">Copy for PowerShell</button>${active && mode==='practice' ? '<button class="button" id="check-code" data-action="check">Check pasted result</button>' : ''}</div><span id="runtime-status" class="small-note">Local PowerShell 7 practice</span></div><div class="local-output"><label for="observed-output">Paste your script’s output</label><p class="small-note">Paste only the output, without the terminal prompt. Result checks compare this text with the expected result; they do not verify your script.</p><textarea id="observed-output" rows="5" maxlength="20000" placeholder="Run the code locally, then paste its output here…"></textarea></div><pre id="output" class="output" aria-label="Practice feedback" tabindex="0">Copy the code, run it in PowerShell 7, and inspect the result.</pre><p id="run-feedback" class="feedback" role="status"></p></section>`;
}
function sampleTables(tables) {
  return `<details class="sample-data" open><summary>Inspect the sample data</summary>${tables.map(table => `<div class="table-scroll" tabindex="0" aria-label="${escape(table.name)} sample table"><table><caption>${escape(table.name)}</caption><thead><tr>${table.columns.map(column => `<th scope="col">${escape(column)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row => `<tr>${row.map(value => `<td>${escape(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}</details>`;
}
function architectureDiagram(diagram) {
  const titles = new Map(diagram.nodes.map(node => [node.id,node.title]));
  return `<figure class="architecture-diagram"><figcaption><h2>${escape(diagram.title)}</h2><p>${escape(diagram.description)}</p></figcaption><div class="diagram-nodes ${diagram.kind === 'layers' ? 'layer-nodes' : 'schema-nodes'}">${diagram.nodes.map(node => `<section class="diagram-node node-${escape(node.role)}"><h3>${escape(node.title)}</h3><ul>${node.lines.map(line => `<li>${escape(line)}</li>`).join('')}</ul></section>`).join('')}</div><ol class="diagram-relationships">${diagram.relationships.map(link => `<li><strong>${escape(titles.get(link.from))}</strong><span>${escape(link.label)}</span><strong>${escape(titles.get(link.to))}</strong></li>`).join('')}</ol></figure>`;
}
function lessonPage(item) {
  active = item;
  progress.last = item.id;
  save();
  const index = lessons.indexOf(item);
  const code = mode === 'example' ? (exampleDraft || item.example) : (progress.drafts[item.id] ?? item.exercise.starter);
  const input = mode === 'example' ? (exampleInput[item.id] || '') : (progress.inputs[item.id] ?? item.exercise.input ?? '');
  $('#app').innerHTML = `<div class="learning-layout">${sidebar(item)}<main id="main" class="lesson-main" tabindex="-1" style="--module-color:${item.color}"><button class="button mobile-menu" aria-controls="lesson-sidebar" aria-expanded="false" data-action="menu">Browse lessons</button><header class="lesson-heading"><p class="eyebrow"><span class="accent">${item.moduleTitle}</span><span>Lesson ${index+1} of ${lessons.length} · about ${item.minutes} min</span></p><h1>${item.title}</h1><p class="lead">${item.intro}</p></header>${renderLessonTerms(item)}<div class="lesson-explanation"><div class="prose">${item.paragraphs.map(p => `<p>${linkTerms(p,item)}</p>`).join('')}</div><aside class="plain-terms"><p class="eyebrow">In plain terms</p><p>${item.analogy}</p></aside></div><div class="lesson-notes"><section><h2 class="eyebrow">Keep these bits</h2><ul>${item.takeaways.map(t => `<li>${escape(t)}</li>`).join('')}</ul></section><section class="watch-out"><h2 class="eyebrow">Watch out</h2><p>${escape(item.gotcha)}</p></section></div><section class="workbench"><div class="section-title"><h2>Learn it by doing.</h2><div class="mode-switch" role="group" aria-label="Example or practice"><button data-action="example" aria-pressed="${mode === 'example'}">The example</button><button data-action="practice" aria-pressed="${mode === 'practice'}">Your turn</button></div></div>${mode === 'example' ? `<p>Run this example. Change a value, run it again, and see what happens.</p><details class="trace"><summary>Walk through the example</summary><ol>${item.steps.map(s => `<li>${escape(s)}</li>`).join('')}</ol></details>` : `<p class="exercise-prompt">${escape(item.exercise.prompt)}</p><div class="help-row"><button class="text-button" data-action="hint">Give me a hint</button><button class="text-button" data-action="solution">Show a worked solution</button></div><div id="hints" class="hint-box" hidden></div><div id="solution" hidden><p class="small-note">Read it, then try writing it yourself. Your editor is unchanged.</p><pre class="solution-code"><code>${escape(item.exercise.solution)}</code></pre></div>`}${editor(code, input, item.language || 'python')}</section><section class="quiz-section"><p class="eyebrow">A quick check</p><h2>${escape(item.quiz.question)}</h2><div class="quiz-options" role="group" aria-label="Answer choices">${item.quiz.options.map((answer,i) => `<button data-answer="${i}" aria-pressed="${progress.quizzes[item.id] === i}" class="quiz-option ${progress.quizzes[item.id] === i ? (i === item.quiz.correct ? 'correct' : 'incorrect') : ''}"><span>${String.fromCharCode(65+i)}</span>${escape(answer)}</button>`).join('')}</div><p id="quiz-feedback" class="feedback" role="status">${progress.quizzes[item.id] === undefined ? '' : progress.quizzes[item.id] === item.quiz.correct ? `Correct. ${escape(item.quiz.explanation)}` : 'Try again. Revisit the explanation above.'}</p></section><section class="completion-box"><div><h2>${progress.completed.includes(item.id) ? 'A small win. Well earned.' : 'Ready for the next step?'}</h2><p id="completion-help">Pass the practice check and the quick question to complete this lesson.</p></div><button class="button primary" id="complete-lesson" data-action="complete">Complete lesson</button></section><nav class="lesson-bottom" aria-label="Lesson navigation">${index ? button(`#/lesson/${lessons[index-1].id}`,'Previous lesson') : '<span>Start here. You have got this.</span>'}${index < lessons.length-1 ? button(`#/lesson/${lessons[index+1].id}`, 'Next lesson') : button('#/progress','See your progress')}</nav></main></div>`;
  if (item.tables) $('.workbench').insertAdjacentHTML('afterbegin', sampleTables(item.tables));
  if (item.diagram) $('.workbench').insertAdjacentHTML('beforebegin', architectureDiagram(item.diagram));
  if (item.sources?.length) $('.lesson-bottom').insertAdjacentHTML('beforebegin', `<aside class="lesson-sources"><h2 class="eyebrow">Read the references</h2><div class="button-row">${item.sources.map(([label,url]) => `<a class="text-button" href="${escape(url)}" target="_blank" rel="noreferrer">${escape(label)}</a>`).join('')}</div></aside>`);
  if (item.vendorLab) $('.workbench').insertAdjacentHTML('beforebegin', `<details class="vendor-lab"><summary>${escape(item.vendorLab.title)}</summary><p>${escape(item.vendorLab.instructions)}</p><p class="small-note">This ${escape(item.vendorLab.language)} lab runs in the named external tool. The browser exercise below uses its local teaching runtime.</p><pre><code>${escape(item.vendorLab.code)}</code></pre></details>`);
  if (!localPowerShell && item.language==='sql') $('.editor-help').innerHTML='Run SQL statements in order against this lesson’s fresh sample data. The last query result is shown. <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to run.';
  updateLines();
  updateCompletion();
}
function playground() {
  $('#app').innerHTML = `<main id="main" class="content-page playground" tabindex="-1"><header class="page-heading"><p class="eyebrow">A space to experiment</p><h1>What will you make?</h1><p class="lead">Try an idea. Break something. Start again. This is your Python playground.</p></header><div class="playground-tips"><span>Try a greeting</span><span>Build a calculator</span><span>Sort a list</span><a href="#/reference">Find a code example</a></div>${editor(progress.sandbox, progress.sandboxInput)}<p class="small-note">Code is saved in this browser. Download a .py file to keep a copy. Imports that need extra packages or access to local files are outside this beginner runner.</p></main>${footer()}`;
  updateLines();
  if (playgroundLanguage !== 'python') {
    $('.page-heading .lead').textContent = localPowerShell ? 'Write a script, copy it into PowerShell 7, and inspect its output. This page is an editor and result notebook; it does not execute PowerShell.' : 'Run SQL against the sample data. Opening a cheat-sheet example selects that lesson’s fixture. This is a local SQLite database, recreated on each run.';
    $('.code-panel').outerHTML = editor(progress.sandbox,progress.sandboxInput,playgroundLanguage);
    $('.playground-tips').innerHTML = `<a href="#/reference">Find a worked example</a><a href="#/learn">Return to the course</a>`;
    $('.playground>.small-note').textContent = 'Your code is saved in this browser. Download a copy to keep it. No production systems are connected.';
    if (!localPowerShell && sandboxFixture()?.tables) $('.code-panel').insertAdjacentHTML('beforebegin',sampleTables(sandboxFixture().tables));
    updateLines();
  }
}
function referencePage() {
  $('#app').innerHTML = `<main id="main" class="content-page" tabindex="-1"><header class="page-heading"><p class="eyebrow">A reminder, whenever you need one</p><h1>The useful bits.</h1><p class="lead">You do not need to memorise it all. Keep a few good examples close.</p></header><label for="reference-search" class="search-label">Find a topic or a piece of syntax</label><input id="reference-search" type="search" placeholder="Try lists, return, JSON…" value="${escape(referenceQuery)}"><p id="reference-count" class="small-note" role="status"></p><div id="concept-glossary"></div><div class="reference-grid" id="reference-grid"></div><section class="resources"><h2>Go a little further.</h2><p>Official documentation to come back to as you grow.</p><div class="button-row">${course.resources.map(([label,url]) => `<a class="button" href="${url}" target="_blank" rel="noreferrer">${label}</a>`).join('')}</div></section></main>${footer()}`;
  filterReference(referenceQuery);
}
function filterReference(query) {
  $('#concept-glossary').innerHTML = renderGlossary(query,lessons);
  const items = reference.filter(r => `${r.title} ${r.topic} ${r.code} ${r.note}`.toLowerCase().includes(query.toLowerCase()));
  $('#reference-count').textContent = `${items.length} examples`;
  $('#reference-grid').innerHTML = items.length ? items.map(r => `<article class="reference-card"><p class="eyebrow">${r.topic}</p><h2>${r.title}</h2><pre><code>${escape(r.code)}</code></pre><p>${escape(r.note)}</p><div class="button-row"><button class="text-button" data-try="${reference.indexOf(r)}">Try in playground</button><a class="text-button" href="#/lesson/${r.lesson}">Open lesson</a></div></article>`).join('') : '<p class="empty-state">No matches. Try a shorter search or a different topic.</p>';
}
function progressPage() {
  const next = nextLesson(lessons, progress.completed);
  const percent = Math.round(progress.completed.length / lessons.length * 100);
  $('#app').innerHTML = `<main id="main" class="content-page progress-page" tabindex="-1"><header class="page-heading"><p class="eyebrow">Your learning, at your pace</p><h1>${next ? 'Look how far<br>you can go.' : 'Look what<br>you can do.'}</h1><p class="lead">${next ? 'Every completed exercise is another small skill you can use. There is no deadline here.' : course.finish}</p></header><section class="progress-overview"><strong>${percent}<span>%</span></strong><div><h2>${progress.completed.length} of ${lessons.length} lessons complete</h2>${meter()}<p class="small-note">A lesson is complete after its practice check and quick question.</p></div></section><div class="button-row">${button(next ? `#/lesson/${next.id}` : '#/playground', next ? 'Keep learning' : 'Make something of your own', true)}${button('#/reference','Open cheat sheet')}</div><section class="progress-modules">${modules.map(m => `<section><div class="section-title"><h2>${m.title}</h2><span class="small-note">${m.lessons.filter(l => progress.completed.includes(l.id)).length} / ${m.lessons.length}</span></div><ul>${m.lessons.map(l => `<li><a href="#/lesson/${l.id}"><span class="lesson-tick ${progress.completed.includes(l.id) ? 'done' : ''}">${progress.completed.includes(l.id) ? '✓' : ''}</span>${l.title}<span class="small-note">${progress.completed.includes(l.id) ? 'Complete' : 'To explore'}</span></a></li>`).join('')}</ul></section>`).join('')}</section><section class="reset-section"><h2>A fresh start</h2><p>Your progress and practice code stay on this browser. They do not sync across devices. Clearing browser storage will remove them.</p><button class="button" data-action="reset-progress">Reset progress and saved code</button></section></main>${footer()}`;
}
function route() {
  if(active && $('#code-editor'))lessonViews.set(active.id,{mode,code:$('#code-editor').value,input:$('#program-input')?.value||'',output:$('#output')?.textContent||'',feedback:$('#run-feedback')?.textContent||'',reported:$('.local-output textarea')?.value||''});
  renderId++;
  runner.stop();
  active = null;
  const path = location.hash.replace(/^#\/?/, '');
  document.body.classList.remove('menu-open');
  for (const link of document.querySelectorAll('[data-nav]')) {
    const selected = (path.startsWith('lesson/') || path === 'learn') ? link.dataset.nav === 'learn' : path === link.dataset.nav;
    if (selected) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  }
  if (!path) home();
  else if (path === 'learn') { location.replace(`#/lesson/${progress.last || lessons[0].id}`); return; }
  else if (path.startsWith('lesson/')) {
    const item = lessons.find(l => l.id === path.slice(7));
    if (!item) { notFound(); return; }
    const view=lessonViews.get(item.id);
    mode=view?.mode||'example';exampleDraft=mode==='example'?(view?.code||''):'';hintCount=0;
    lessonPage(item);
    if(view){if($('#program-input'))$('#program-input').value=view.input;if($('#output'))$('#output').textContent=view.output;if($('#run-feedback'))$('#run-feedback').textContent=view.feedback;if($('.local-output textarea'))$('.local-output textarea').value=view.reported;}
  } else if (path === 'playground') playground();
  else if (path.startsWith('concept/')) {
    const [id,search='']=path.slice(8).split('?');
    const backId=new URLSearchParams(search).get('lesson')||progress.last;
    const backLesson=lessons.find(lesson=>lesson.id===backId);
    $('#app').innerHTML=renderConceptPage(id,backLesson);
  }
  else if (path === 'reference') referencePage();
  else if (path === 'progress') progressPage();
  else { notFound(); return; }
  document.title = `${active ? active.title : path.startsWith('concept/') ? ($('#main h1')?.textContent || 'Concept guide') : path === 'playground' ? 'Playground' : path === 'reference' ? 'Cheat sheet' : path === 'progress' ? 'Your progress' : 'Learn by doing'} | ${course.title}`;
  window.scrollTo(0,0);
  $('#main')?.focus({preventScroll:true});
}
function notFound() {
  document.title = `Page not found | ${course.title}`;
  $('#app').innerHTML = `<main id="main" class="content-page" tabindex="-1"><h1>Let’s find your place.</h1><p>That lesson or page does not exist.</p>${button('#/learn','Open the course',true)}</main>`;
  $('#main').focus();
}
function updateLines() {
  if ($('#line-numbers')) $('#line-numbers').textContent = $('#code-editor').value.split('\n').map((_,i) => i+1).join('\n');
  if (!busy && runner.ready && $('#runtime-status')) $('#runtime-status').textContent = 'Ready when you are';
}
function persistEditor() {
  if (!$('#code-editor')) return;
  if (active) {
    if (mode === 'example') exampleDraft = $('#code-editor').value;
    else {
      progress.drafts[active.id] = $('#code-editor').value;
      progress.inputs[active.id] = $('#program-input').value;
      progress.passed = progress.passed.filter(id => id !== active.id);
    }
    updateCompletion();
  } else { progress.sandbox = $('#code-editor').value; progress.sandboxInput = $('#program-input').value; }
  save();
}
function updateCompletion() {
  if (!active || !$('#complete-lesson')) return;
  const done = progress.completed.includes(active.id);
  const passed = progress.passed.includes(active.id);
  const answered = progress.quizzes[active.id] === active.quiz.correct;
  $('#complete-lesson').disabled = done || !passed || !answered;
  $('#complete-lesson').textContent = done ? 'Lesson completed ✓' : 'Complete lesson';
  $('#completion-help').textContent = done ? 'You can revisit this lesson whenever you like.' : !passed ? 'Open Your turn, then pass Check my work and answer the quick question.' : !answered ? 'Practice passed. Answer the quick question to finish.' : 'Practice passed. Question answered. Make it official.';
  if (localPowerShell && !done) $('#completion-help').textContent = !passed ? 'Run Your turn in PowerShell 7, check the pasted result, then answer the quick question.' : !answered ? 'Reported result matches. Answer the quick question to finish.' : 'Reported result and quick question complete. You can mark the lesson finished.';
}
async function execute(check) {
  if (localPowerShell) {
    const code = $('#code-editor').value;
    if (!check) {
      try { await navigator.clipboard.writeText(code); $('#output').textContent = 'Code copied. Paste it into PowerShell 7 in an empty practice folder, run it, and inspect the output.'; }
      catch { $('#code-editor').focus(); $('#code-editor').select(); $('#output').textContent = 'Select and copy the code, then run it in your local PowerShell 7 practice folder.'; }
      return;
    }
    if (!active || mode!=='practice') return;
    const changed = code.trim() !== active.exercise.starter.trim();
    const matches = checkReportedOutput($('#observed-output').value,active.exercise.expectedOutput);
    if (changed && matches) {
      if (!progress.passed.includes(active.id)) progress.passed.push(active.id);
      $('#run-feedback').textContent = 'The pasted output matches the expected result. This browser has not executed or verified your script.';
    } else {
      progress.passed = progress.passed.filter(id=>id!==active.id);
      $('#run-feedback').textContent = !changed ? 'Complete the starter script, run it locally, and paste its output.' : 'The pasted result differs. Check the instructions and run your script again; omit the terminal prompt when pasting.';
    }
    save(); updateCompletion(); return;
  }
  if (busy) return;
  const id = renderId;
  const item = active;
  const checking = check && item && mode === 'practice';
  const code = $('#code-editor').value;
  const input = $('#program-input').value;
  $('#output').textContent = 'Starting…';
  $('#run-feedback').textContent = '';
  $('#run-feedback').className = 'feedback';
  try {
    const fixture = item || sandboxFixture();
    const result = await runner.run(code, input, checking ? item.exercise.tests : '', fixture?.setup || '', item?.language || playgroundLanguage);
    if (id !== renderId) return;
    $('#output').textContent = (result.output || (result.error ? '' : '(No output. Use print() to display a value.)')) + (result.truncated ? '\n[Output shortened to 12,000 characters.]' : '') + (result.error ? `\n${result.error}` : '');
    $('#output').classList.toggle('output-error', Boolean(result.error));
    if (result.error) {
      $('#run-feedback').textContent = result.error.includes('EOFError') ? 'Your program asked for more input. Add one line per input() call in Program input, then run again.' : 'Read the last line of the error first, then check the line it mentions. You can edit and try again.';
    } else if (checking) {
      if ($('#code-editor').value !== code || $('#program-input').value !== input) {
        progress.passed = progress.passed.filter(value => value !== item.id);
        $('#run-feedback').textContent = 'Your code or input changed during this run. Check the current version again.';
        save(); updateCompletion(); return;
      }
      if (result.passed) {
        if (!progress.passed.includes(item.id)) progress.passed.push(item.id);
        $('#run-feedback').textContent = 'Practice passed. Your code meets this exercise’s checks.';
        $('#run-feedback').classList.add('success');
      } else {
        progress.passed = progress.passed.filter(value => value !== item.id);
        const message = result.checkError?.split('\n').filter(Boolean).at(-1) || 'Check the exercise instructions and try again.';
        $('#run-feedback').textContent = `Not quite yet. ${message.replace(/^AssertionError: /, '')}`;
      }
      save(); updateCompletion();
    } else $('#run-feedback').textContent = 'Program finished. Change something and try it again.';
  } catch (error) {
    if (id === renderId) { $('#output').textContent = error.message; $('#run-feedback').textContent = 'Your code is still here. Edit it or try running again.'; }
  }
}
document.addEventListener('input', event => {
  if (event.target.id === 'observed-output' && active && mode==='practice') { progress.passed=progress.passed.filter(id=>id!==active.id); save(); updateCompletion(); }
  if (event.target.id === 'code-editor' || event.target.id === 'program-input') { persistEditor(); updateLines(); }
  if (event.target.id === 'reference-search') { referenceQuery = event.target.value; filterReference(referenceQuery); }
  if (event.target.id === 'lesson-search') {
    const query = event.target.value.toLowerCase();
    for (const link of document.querySelectorAll('[data-search]')) link.hidden = !link.dataset.search.includes(query);
    for (const group of document.querySelectorAll('.nav-module')) group.hidden = ![...group.querySelectorAll('.lesson-link')].some(link => !link.hidden);
    $('#lesson-search-empty').hidden = [...document.querySelectorAll('.lesson-link')].some(link => !link.hidden);
  }
});
document.addEventListener('scroll', event => {
  if (event.target.id === 'code-editor') $('#line-numbers').scrollTop = event.target.scrollTop;
}, true);
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && $('#code-editor')) { event.preventDefault(); execute(false); }
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
    document.body.classList.remove('menu-open');
    $('.mobile-menu')?.setAttribute('aria-expanded','false');
    $('.mobile-menu')?.focus();
  }
});
document.addEventListener('click', async event => {
  if (event.target.closest('.skip-link')) { event.preventDefault(); $('#main')?.focus(); return; }
  const answer = event.target.closest('[data-answer]');
  if (answer && active) {
    const chosen = Number(answer.dataset.answer);
    progress.quizzes[active.id] = chosen;
    save();
    for (const option of document.querySelectorAll('[data-answer]')) {
      const selected = Number(option.dataset.answer) === chosen;
      option.setAttribute('aria-pressed', String(selected));
      option.classList.toggle('correct', selected && chosen === active.quiz.correct);
      option.classList.toggle('incorrect', selected && chosen !== active.quiz.correct);
    }
    $('#quiz-feedback').textContent = chosen === active.quiz.correct ? `Correct. ${active.quiz.explanation}` : 'Try again. Revisit the explanation above.';
    updateCompletion();
    return;
  }
  const tryButton = event.target.closest('[data-try]');
  if (tryButton) { const item = reference[Number(tryButton.dataset.try)]; progress.sandbox = playgroundLanguage==='python' ? item.playgroundCode || item.code : item.code; progress.sandboxLesson=item.lesson; progress.sandboxInput = item.input || ''; save(); location.hash = '/playground'; return; }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (action === 'run' || action === 'check') { await execute(action === 'check'); return; }
  if (action === 'stop') { runner.stop(); return; }
  if (action === 'menu') {
    const open = document.body.classList.toggle('menu-open');
    $('.mobile-menu').setAttribute('aria-expanded',String(open));
    (open ? $('#lesson-search') : $('.mobile-menu')).focus(); return;
  }
  if (action === 'example' || action === 'practice') {
    if (mode === action || busy) return;
    if (mode === 'example') exampleDraft = $('#code-editor').value;
    mode = action; hintCount = 0;
    const scroll = window.scrollY; lessonPage(active); window.scrollTo(0,scroll);
    $(`[data-action="${action}"]`).focus({preventScroll:true}); return;
  }
  if (action === 'reset-code') {
    if (busy) runner.stop();
    $('#code-editor').value = active ? mode === 'example' ? active.example : active.exercise.starter : emptyProgress().sandbox;
    $('#program-input').value = active ? mode === 'example' ? exampleInput[active.id] || '' : active.exercise.input || '' : '';
    persistEditor(); updateLines(); $('#output').textContent = 'Code reset. Ready for a fresh start.'; $('#run-feedback').textContent = ''; return;
  }
  if (action === 'download') {
    const url = URL.createObjectURL(new Blob([$('#code-editor').value], {type:'text/plain'}));
    const extension = {sql:'sql',powershell:'ps1',python:'py'}[active?.language || playgroundLanguage] || 'txt';
    const link = document.createElement('a'); link.href = url; link.download = `${active?.id || 'my-practice-program'}.${extension}`; link.click(); setTimeout(() => URL.revokeObjectURL(url),1000); announce('Code downloaded.'); return;
  }
  if (action === 'clear-output') { $('#output').textContent = 'Output cleared.'; $('#output').classList.remove('output-error'); $('#run-feedback').textContent = ''; return; }
  if (action === 'hint') { hintCount = Math.min(hintCount+1, active.exercise.hints.length); $('#hints').hidden = false; $('#hints').innerHTML = active.exercise.hints.slice(0,hintCount).map(h => `<p>${escape(h)}</p>`).join(''); return; }
  if (action === 'solution') { $('#solution').hidden = !$('#solution').hidden; return; }
  if (action === 'complete' && active && progress.passed.includes(active.id) && progress.quizzes[active.id] === active.quiz.correct) {
    if (!progress.completed.includes(active.id)) progress.completed.push(active.id);
    save(); announce('Lesson completed.');
    $('.completion-box h2').textContent = 'A small win. Well earned.';
    const tick = document.querySelector('.lesson-link.active .lesson-tick');
    tick.classList.add('done'); tick.textContent = '✓'; tick.setAttribute('aria-label','Completed');
    $('.sidebar-progress').innerHTML = `${progress.completed.length} of ${lessons.length} lessons complete${meter()}`;
    updateCompletion(); return;
  }
  if (action === 'reset-progress') $('#reset-dialog').showModal();
});
$('#reset-dialog').addEventListener('close', () => {
  if ($('#reset-dialog').returnValue === 'reset') { progress = emptyProgress(); save(); route(); announce('Progress and saved code reset.'); }
});
window.addEventListener('hashchange', route);
window.addEventListener('beforeunload', () => { runner.stop(); });
$('.brand').innerHTML = `<span class="brand-mark" aria-hidden="true">${course.mark}</span> ${course.title}`;
$('.brand').setAttribute('aria-label', `${course.title} home`);
updateHeader();
save();
route();
