import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessons} from '../curriculum.js';
import {concepts} from '../concepts.js';
import {termsFor,renderLessonTerms,renderConceptPage,renderGlossary,linkTerms} from '../learning-notes.js';
test('every lesson has a linked guide with a concrete example and primary reading',()=>{
 const ids=new Set(lessons.map(l=>l.id));assert.equal(new Set(concepts.map(c=>c.id)).size,concepts.length);
 for(const concept of concepts){assert.ok(concept.explanation.split(/\s+/).length>=12);assert.ok(concept.example.length>=25);assert.equal(new URL(concept.reading).protocol,'https:');for(const id of concept.lessons||[])assert.ok(ids.has(id),id);if(concept.code)assert.equal(typeof concept.output,'string');}
 for(const lesson of lessons){assert.ok(termsFor(lesson).length,lesson.id);const compact=renderLessonTerms(lesson);assert.ok(compact.includes('#/concept/'));assert.ok(!compact.includes('class="concept-card"'));assert.ok(!compact.includes('<details open'));}
});
test('concept documents resolve, retain the lesson context, and keep source code intact',()=>{
 const lesson=lessons[0];for(const concept of concepts){const page=renderConceptPage(concept.id,lesson);assert.ok(page.includes('Official further reading'));assert.ok(page.includes('#/lesson/'+lesson.id));assert.ok(!page.includes('<script'));}
 const sample=lessons.find(l=>termsFor(l).some(t=>t.pattern.split('|').some(word=>/^[a-zA-Z -]{4,20}$/.test(word))));
 const term=termsFor(sample).find(t=>t.pattern.split('|').some(word=>/^[a-zA-Z -]{4,20}$/.test(word)));const word=term.pattern.split('|').find(word=>/^[a-zA-Z -]{4,20}$/.test(word));
 const html=`<code>${word}</code> <a href="https://example.test/">${word}</a>`;assert.equal(linkTerms(html,sample),html);
 assert.ok(renderConceptPage('<script>bad</script>',lesson).includes('Guide not found'));assert.ok(renderGlossary(concepts[0].title.toUpperCase(),lessons).includes(concepts[0].id));
});
test('every page has a persistent learning hub link',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/<a class="hub-link" href="https:\/\/snowwulf96.github.io\/data-learning-hub\/">Learning hub<\/a>/);});
