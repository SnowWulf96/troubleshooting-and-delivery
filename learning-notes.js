import {concepts} from './concepts.js';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const compile=pattern=>new RegExp(pattern.split('|').map(part=>/^[A-Za-z][A-Za-z0-9 -]*$/.test(part)?'\\b'+part+(part.length<=4?'(?:s|es)?\\b':''):part).join('|'),'i');
const rules=concepts.map(concept=>({concept,pattern:compile(concept.pattern)}));
const textOf=lesson=>[lesson.title,lesson.intro,...lesson.paragraphs,lesson.gotcha,...lesson.takeaways,lesson.exercise.prompt].join(' ').replace(/<[^>]*>/g,' ');
export function termsFor(lesson){
 const text=textOf(lesson);const heading=lesson.title+' '+lesson.intro;
 return rules.filter(({concept,pattern})=>concept.lessons?concept.lessons.includes(lesson.id):pattern.test(text))
  .map(({concept,pattern},index)=>({concept,score:concept.lessons?100:pattern.test(heading)?10:1,index}))
  .sort((a,b)=>b.score-a.score||a.index-b.index).map(item=>item.concept);
}
export const conceptURL=(concept,lesson)=>`#/concept/${encodeURIComponent(concept.id)}${lesson?'?lesson='+encodeURIComponent(lesson.id):''}`;
export function renderLessonTerms(lesson){
 const terms=termsFor(lesson);if(!terms.length)return '';
 return `<details class="concept-links"><summary>Concept guides for this lesson <span class="small-note">(${terms.length})</span></summary><p class="small-note">Short explanations using course examples, with official further reading.</p><ul>${terms.map(term=>`<li><a href="${conceptURL(term,lesson)}">${escape(term.title)}</a></li>`).join('')}</ul></details>`;
}
const stopWords=new Set(['program','function','table','row','column','source','consumer','value','item','record','example','case','read','write','state','True','False','return','input','output','name','version','key','scope','local','group','filter']);
export function linkTerms(html,lesson){
 const entries=termsFor(lesson).flatMap(term=>term.pattern.split('|').filter(word=>/^[A-Za-z][A-Za-z0-9 -]{2,30}$/.test(word)&&!stopWords.has(word)).map(word=>({word,term})));
 if(!entries.length)return html;
 const unique=new Map(entries.map(entry=>[entry.word.toLowerCase(),entry]));
 const pattern=new RegExp('\\b('+[...unique.values()].sort((a,b)=>b.word.length-a.word.length).map(entry=>entry.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\\b','gi');
 const used=new Set();let insideCode=false,insideLink=false;
 return html.split(/(<[^>]*>)/g).map(part=>{
  if(part.startsWith('<')){if(/^<code\b/i.test(part))insideCode=true;if(/^<\/code/i.test(part))insideCode=false;if(/^<a\b/i.test(part))insideLink=true;if(/^<\/a/i.test(part))insideLink=false;return part;}
  if(insideCode||insideLink)return part;
  return part.replace(pattern,word=>{const {term}=unique.get(word.toLowerCase());if(used.has(term.id)||used.size>=3)return word;used.add(term.id);return `<a class="term-link" href="${conceptURL(term,lesson)}" title="Read the course guide: ${escape(term.title)}">${word}</a>`;});
 }).join('');
}
function relatedLesson(term,lessons){return lessons.find(l=>term.lessons?.includes(l.id))||lessons.find(l=>compile(term.pattern).test(l.title))||lessons.find(l=>termsFor(l).includes(term));}
export function renderGlossary(query='',lessons=[]){
 const lower=query.trim().toLowerCase();const matches=concepts.filter(term=>[term.title,term.explanation,term.example,term.code||''].join(' ').toLowerCase().includes(lower));
 return `<section class="concept-glossary" aria-label="Concept glossary"><h2>Concept guides</h2><p class="small-note">${matches.length} guides match. Open one for an explanation, examples, and official reading.</p><div class="guide-grid">${matches.map(term=>`<article class="guide-summary"><h3><a href="${conceptURL(term,relatedLesson(term,lessons))}">${escape(term.title)}</a></h3><p>${escape(term.explanation.split(/(?<=\.)\s/)[0])}</p></article>`).join('')||'<p>No matching guides. Try a shorter word.</p>'}</div></section>`;
}
export function renderConceptPage(id,lesson){
 const term=concepts.find(item=>item.id===id);
 if(!term)return '<main id="main" class="content-page" tabindex="-1"><h1>Guide not found</h1><p><a href="#/reference">Search the concept guides</a></p></main>';
 const back=lesson?`<a class="button" href="#/lesson/${lesson.id}">Back to ${escape(lesson.title)}</a>`:'<a class="button" href="#/reference">Back to concept guides</a>';
 return `<main id="main" class="content-page concept-page" tabindex="-1"><header class="page-heading"><p class="eyebrow">Concept guide${lesson?' · '+escape(lesson.moduleTitle):''}</p><h1>${escape(term.title)}</h1></header>${back}<section><h2>What it means</h2><p>${escape(term.explanation)}</p></section><section><h2>A concrete example</h2><p>${escape(term.example)}</p>${term.code?`<div class="concept-code"><p class="eyebrow">Python${term.input?' · Program input: '+escape(term.input):''}</p><pre><code>${escape(term.code)}</code></pre><p class="eyebrow">What it prints</p><pre class="concept-output">${escape(term.output)}</pre></div>`:''}</section>${lesson?`<details class="guide-context"><summary>See the example from ${escape(lesson.title)}</summary><p>Use the explanation above to read this lesson’s example. Return to the lesson to run supported browser code or follow its labelled external lab.</p><pre><code>${escape(lesson.example)}</code></pre></details>`:''}<section class="resources"><h2>Official further reading</h2><p>This guide adapts the idea to the course. The linked documentation explains the full language or platform rules.</p><a href="${escape(term.reading)}" target="_blank" rel="noreferrer">${escape(term.title)} — documentation</a></section><div class="button-row">${back}<a class="text-button" href="#/reference">All concept guides</a></div></main>`;
}
