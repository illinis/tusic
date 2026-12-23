import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {EXERCISES,makeExcerpt} from '../core.mjs';

const require=createRequire(import.meta.url);
let JSDOM;
try { ({JSDOM}=require(process.env.PLUSIC_JSDOM_MODULE||'jsdom')); } catch {}
const html=await readFile(new URL('../index.html',import.meta.url),'utf-8');
let instance=0;
async function openApp(){
  const dom=new JSDOM(html,{url:'http://127.0.0.1:43172/plusic/',pretendToBeVisual:true});
  for(const key of ['window','document','navigator','location'])Object.defineProperty(globalThis,key,{value:key==='window'?dom.window:dom.window[key],configurable:true,writable:true});
  const downloads=[], originalCreate=URL.createObjectURL, originalRevoke=URL.revokeObjectURL, blobs=[];
  URL.createObjectURL=blob=>{blobs.push(blob);return 'blob:http://127.0.0.1:43172/'+blobs.length;};
  URL.revokeObjectURL=()=>{};
  dom.window.setTimeout=()=>0;
  dom.window.confirm=()=>true;
  dom.window.matchMedia=()=>({matches:true,addEventListener(){}});
  dom.window.HTMLAnchorElement.prototype.click=function(){if(this.download)downloads.push({name:this.download,blob:blobs.at(-1)});};
  await import('../app.mjs?test='+ ++instance);
  const query=s=>dom.window.document.querySelector(s);
  return {dom,downloads,query,
    buttons:name=>[...dom.window.document.querySelectorAll('button')].filter(x=>x.textContent.trim()===name),
    set:(e,value)=>{
      e.value=value;
      e.dispatchEvent(new dom.window.Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));
    },
    add:async (data,name='desktop-fixture.json')=>{
      const f={name,size:JSON.stringify(data).length,text:async()=>JSON.stringify(data)}, field=query('#open-file');
      Object.defineProperty(field,'files',{value:[f],configurable:true});
      field.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
      await new Promise(resolve=>setImmediate(resolve));
    },
    close:()=>{URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke;dom.window.close();}
  };
}
test('entry point does not save by itself, downloads explicit v1 and imports old notation', {skip:!JSDOM},async()=>{
  let app=await openApp(), saved;
  try{
    assert.match(app.query('h1').textContent,/Exercises/);
    app.set(app.query('input[type="number"]'),1);
    app.query('form button[type="submit"]').click();
    assert.match(app.query('#question-title').textContent,/highlighted/);
    app.buttons('Show answer / skip')[0].click();
    app.buttons('View results')[0].click();
    assert.match(app.query('h2').textContent,/Match results/);
    assert.equal(app.downloads.length,0);
    assert.equal(app.dom.window.localStorage.length,0);
    assert.equal(app.dom.window.sessionStorage.length,0);
    app.buttons('Save score')[0].click();
    assert.equal(app.downloads.length,1);
    const [file]=app.downloads;
    saved=JSON.parse(await file.blob.text());
    assert.equal(file.name,saved.id+'.json');
    assert.equal(saved.schema_version,1);
    assert.equal(saved.answers.length,1);
    assert.equal(saved.answers[0].skipped,true);
  }finally{app.close();}

  app=await openApp();
  try{
    app.query('[data-view="history"]').click();
    assert.match(app.query('h2').textContent,/No scores/);
    await app.add(saved);
    assert.match(app.query('summary').textContent,/Fretboard notes/);
    const old={schema_version:1,id:'desktop-notes',exercise_id:'sheet_reading',
      status:'completed',requested_questions:1,total_answered:1,correct_count:1,accuracy_percent:100,
      started_at:'2025-01-01T10:30:00+00:00',ended_at:'2025-01-01T10:30:05+00:00',duration_seconds:5,
      answers:[{answer:'E4 F#4',expected_answer:'E4 F#4',correct:true,question_number:1,
        note_results:[true,true],context:{notation:makeExcerpt('Treble',[{diatonic:30,alteration:0},{diatonic:31,alteration:1}],'G')}}]};
    await app.add(old);
    assert.match(app.query('#content').textContent,/100%/);
    assert.match(app.query('svg.staff').getAttribute('aria-label'),/E4, F#4/);
    app.query('[data-export]').click();
    const workspace=JSON.parse(await app.downloads[0].blob.text());
    assert.equal(workspace.format,'plusic-workspace');
    assert.deepEqual(workspace.scores.find(s=>s.id===old.id),old);
    assert.deepEqual(workspace.scores.find(s=>s.id===saved.id),saved);
    assert.equal(app.dom.window.localStorage.length,0);
    assert.equal(app.dom.window.sessionStorage.length,0);
  }finally{app.close();}
});

test('mobile drawer closes outside, on Escape and on the active item', {skip:!JSDOM},async()=>{
  const app=await openApp();
  try{
    const toggle=app.query('#sidebar-toggle'), sidebar=app.query('#sidebar');
    const state=open=>{
      assert.equal(sidebar.classList.contains('open'),open);
      assert.equal(toggle.getAttribute('aria-expanded'),String(open));
    };
    state(false);
    toggle.click();state(true);
    sidebar.querySelector('.sidebar-rule').click();state(true);
    app.query('#main').click();state(false);
    toggle.click();state(true);
    sidebar.dispatchEvent(new app.dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    state(false);assert.equal(app.dom.window.document.activeElement,toggle);
    toggle.click();app.query('[data-view="practice"]').click();state(false);
    toggle.click();app.query('[data-view="history"]').click();state(false);
    assert.match(app.query('h1').textContent,/Scores/);
  }finally{app.close();}
});

test('grouped exercises open the right setup and start the selected exercise', {skip:!JSDOM},async()=>{
  const app=await openApp();
  try{
    const groups=[...app.query('.exercise-groups').querySelectorAll('.exercise-group')];
    assert.deepEqual(groups.map(group=>group.querySelector('h3').textContent),['Fretboard','Notation','Theory','Ear & Voice']);
    const choices=groups.flatMap(group=>[...group.querySelectorAll('input[name="exercise"]')]);
    assert.deepEqual(choices.map(input=>input.value).sort(),Object.keys(EXERCISES).sort());
    assert.equal(app.query('input[name="exercise"]:checked').value,'fretboard_notes');
    app.set(app.query('#match-setup input[type="number"]'),1);

    for(const [exercise,fieldName] of [['scale_mapping','First fret'],['intervals','Interval set'],['singing','Tolerance (cents)'],['sheet_reading','Clef']]){
      const choice=app.query('input[name="exercise"][value="'+exercise+'"]');
      choice.focus();
      choice.click();
      assert.equal(app.dom.window.document.activeElement,choice);
      assert.equal(app.query('#match-setup h2').textContent,EXERCISES[exercise][0]);
      assert([...app.query('#match-setup').querySelectorAll('.field > span')].some(label=>label.textContent===fieldName));
    }

    assert.equal(app.query('#match-setup input[type="number"]').value,'1');
    app.query('#match-setup button[type="submit"]').click();
    assert.equal(app.query('.match-head .badge').textContent,'Sheet reading');
    assert.equal(app.query('.match-head .muted').textContent,'Question 1 of 1');
    assert(app.query('svg.staff'));
  }finally{app.close();}
});

test('each exercise has study material and advanced notation survives score export and review', {skip:!JSDOM},async()=>{
  const app=await openApp();
  try{
    const examples=new Set();
    for(const id of Object.keys(EXERCISES)){
      app.query('input[name="exercise"][value="'+id+'"]').click();
      const tutorial=app.query('#match-setup .exercise-tutorial');
      const steps=tutorial.querySelectorAll('ol li');
      assert.equal(steps.length,3);
      examples.add(steps[1].textContent);
      assert(tutorial.querySelector('a[href^="https://"]'));
    }
    assert.equal(examples.size,Object.keys(EXERCISES).length);
    app.query('input[value="sheet_reading"]').click();
    app.set(app.query('#sheet-difficulty'),'Advanced');
    const control=name=>[...app.query('#match-setup').querySelectorAll('.field')].find(label=>label.firstChild.textContent===name).lastChild;
    assert.equal(control('Tempo (BPM)').value,'100');
    app.set(control('Tempo (BPM)'),92);
    app.set(control('Questions'),1);
    app.query('#match-setup button[type="submit"]').click();
    assert(app.query('svg.staff .staff-flag'));
    assert.match(app.query('svg.staff').getAttribute('aria-label'),/92 BPM/);
    assert(app.buttons('Hear 4 beats')[0]&&app.buttons('Play excerpt')[0]);
    assert(app.query('.exercise-tutorial'));
    app.buttons('Show answer / skip')[0].click();
    app.buttons('View results')[0].click();
    app.buttons('Save score')[0].click();
    const score=JSON.parse(await app.downloads[0].blob.text());
    const notation=score.answers[0].context.notation;
    assert(notation.groups.some(group=>group.size===3));
    assert.equal(notation.bpm,92);
    await app.add({...score,id:'advanced-import'});
    app.query('[data-view="history"]').click();
    assert.equal(app.query('svg.staff').querySelectorAll('text').length,notation.notes.length+1);
    assert.match(app.query('svg.staff').getAttribute('aria-label'),/92 BPM/);
  }finally{app.close();}
});
