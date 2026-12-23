import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTINS, KEYS, SCALES, EXERCISES, normalizeNote, noteMidi, pitchClass, scaleNotes, triad,
  generateQuestions, makeExcerpt, staffEvents, evaluate, posKey, newMatch, recordAnswer, toScore
} from '../core.mjs';
import {detectPitch, PitchHold} from '../audio.mjs';
import {validateScore, snapshot, importJSON} from '../files.mjs';

const rng=()=>{
  let seed=27;
  return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};
};
test('theory preserves spelled intervals, sharps and flat keys',()=>{
  assert.equal(noteMidi('B#'),72);
  assert.equal(noteMidi('Cb'),59);
  assert.equal(normalizeNote('f♯'),'F#');
  assert.equal(normalizeNote('f𝄪'),'F##');
  assert.equal(pitchClass('Gb'),pitchClass('F#'));
  assert.deepEqual(scaleNotes('G','Major'),['G','A','B','C','D','E','F#']);
  assert.deepEqual(scaleNotes('Bb','Major'),['Bb','C','D','Eb','F','G','A']);
  assert.deepEqual(triad('C','Major',7),[['B','D','F'],'diminished','vii°']);
  for(const key of KEYS)for(const scale of Object.keys(SCALES))assert.doesNotThrow(()=>scaleNotes(key,scale));
});
test('every exercise generates and grades its intended answer',()=>{
  const guitar=BUILTINS.find(i=>i.id==='guitar_standard');
  for(const id of Object.keys(EXERCISES)){
    const opts={first:0,last:12,clef:'Mixed',sheet_level:'Key signatures',octave_mode:'Names and octaves',difficulty:'All'};
    const questions=generateQuestions(id,55,opts,guitar,rng());
    assert.equal(questions.length,55,id);
    for(const q of questions){
      if(q.kind==='voice'){
        assert.equal(q.audio[0][0][0],q.expected);
        continue;
      }
      const value=q.kind==='fret'?q.choices[q.expected]:q.kind==='positions'?q.expected.map(posKey):
        q.kind==='chord'?{notes:q.expected[0].join(' '),quality:q.expected[1]}:
        Array.isArray(q.expected)?q.expected.join(' '):q.expected;
      assert.equal(evaluate(q,value).correct,true,id+' / '+q.prompt);
    }
  }
});
test('written spelling is strict, fretboard spelling is enharmonic',()=>{
  const theory={kind:'notes',expected:['F#'],context:{}};
  const board={kind:'fret',expected:6,context:{}};
  assert.equal(evaluate(theory,'Gb').correct,false);
  assert.equal(evaluate(board,'Gb').correct,true);
});
test('staff accidentals apply to the same letter and octave, not another octave',()=>{
  const excerpt=makeExcerpt('Treble',[{diatonic:31,alteration:1},{diatonic:31,alteration:1},{diatonic:38,alteration:0},{diatonic:31,alteration:0}]);
  assert.deepEqual(excerpt.notes.map(n=>n.accidental),['sharp',null,null,'natural']);
  assert.deepEqual(excerpt.notes.map(n=>n.written_pitch),['F#4','F#4','F5','F4']);
  assert.equal(makeExcerpt('Bass',[{diatonic:27,alteration:1}],'G').signature.length,1);
});

test('sheet levels align chord stacks, written pitches, durations and BPM across clefs',()=>{
  const levels=[['Beginner',1,[1]],['Intermediate',2,[1,2]],['Advanced',3,[.5,1,2]]];
  for(const [level,maxSize,beats] of levels){
    for(const focus of ['Staff notes','Ledger lines','Accidentals','Key signatures']){
      const options={sheet_difficulty:level,tempo_bpm:120,sheet_level:focus,clef:'Mixed',octave_mode:'Names and octaves',key:'Gb'};
      for(const q of generateQuestions('sheet_reading',12,options,undefined,rng())){
        const events=staffEvents(q.context.notation);
        assert.equal(events.length,4);
        assert.equal(Math.max(...events.map(e=>e.notes.length)),maxSize);
        assert.deepEqual(q.expected,events.flatMap(e=>e.notes.map(n=>n.written_pitch)));
        for(const [index,event] of events.entries()){
          assert(beats.includes(event.beats));
          assert.deepEqual(q.audio[index],[event.notes.map(n=>noteMidi(n.name,+n.written_pitch.slice(-1))),event.beats*.5]);
          for(let j=1;j<event.notes.length;j++)assert.equal(event.notes[j].step-event.notes[j-1].step,2);
        }
        const answer=events.map(e=>e.notes.map(n=>n.written_pitch).join('+')).join(' | ');
        assert(evaluate(q,answer).correct);
        const wrong=[...q.expected];wrong[0]='C8';
        assert.equal(evaluate(q,wrong.join(' ')).correct_notes,q.expected.length-1);
      }
    }
  }
  for(const tempo_bpm of [39,201,NaN])assert.throws(()=>generateQuestions('sheet_reading',1,{tempo_bpm}),/tempo/);
  assert.throws(()=>generateQuestions('sheet_reading',1,{sheet_difficulty:'missing'}),/difficulty/);
  const old=makeExcerpt('Bass',[{diatonic:18,alteration:0}]);
  assert.deepEqual(staffEvents(old),[{notes:old.notes,beats:1}]);
  assert.deepEqual(staffEvents({...old,groups:[{size:3,beats:1}]}),[]);
});
test('synthetic local pitch and sustained hold, including silence reset',()=>{
  const rate=48000;
  for(const hz of [82.4069,220,440,659.255,1046.502]){
    const samples=Float32Array.from({length:8192},(_,i)=>.2*Math.sin(2*Math.PI*hz*i/rate)+.07*Math.sin(4*Math.PI*hz*i/rate));
    const found=detectPitch(samples,rate);
    assert.ok(found.hz&&Math.abs(1200*Math.log2(found.hz/hz))<8,JSON.stringify({hz,found}));
  }
  const h=new PitchHold(69,35,.8);
  for(let i=0;i<4;i++)h.update({hz:440,confidence:.99},.075);
  assert.equal(h.update(detectPitch(new Float32Array(8192),rate),.075),false);
  assert.equal(h.held,0);
  for(let i=0;i<9;i++)assert.equal(h.update({hz:440,confidence:.99},.08),false);
  assert.equal(h.update({hz:440,confidence:.99},.08),true);
});
const desktopFixture={
  schema_version:1,id:'11112222333344445555666677778888',exercise_id:'sheet_reading',
  started_at:'2025-01-01T10:30:00+00:00',ended_at:'2025-01-01T10:30:04+00:00',
  status:'completed',requested_questions:1,total_answered:1,correct_count:1,accuracy_percent:100,duration_seconds:4,
  answers:[{prompt:'Read this treble-clef excerpt from left to right.',answer:'E4 F#4',expected_answer:'E4 F#4',correct:true,context:{notation:makeExcerpt('Treble',[{diatonic:30,alteration:0},{diatonic:31,alteration:1}],'G'),octave_mode:'Names and octaves',sheet_level:'Key signatures'},note_results:[true,true],correct_notes:2,total_notes:2,question_number:1,response_seconds:4,answered_at:'2025-01-01T10:30:04+00:00'}]
};
test('desktop score, instrument and settings import plus workspace roundtrip',()=>{
  assert.deepEqual(importJSON(desktopFixture),{kind:'score',score:desktopFixture});
  const ins={id:'test_music',name:'Test music',tuning:['C3','Bb3'],fret_count:18,markers:[3,9],double_markers:[12],fretted:true};
  assert.deepEqual(importJSON(ins),{kind:'instrument',instrument:ins});
  assert.deepEqual(importJSON({schema_version:1,scores_directory:'C:/demo',spelling:'flats'}),{kind:'settings',spelling:'flats'});
  const exported=snapshot(new Map([[desktopFixture.id,desktopFixture]]),[...BUILTINS,ins],{spelling:'flats'});
  assert.deepEqual(importJSON(JSON.parse(JSON.stringify(exported))),{kind:'workspace',scores:[desktopFixture],instruments:[ins],spelling:'flats'});
  assert.throws(()=>importJSON({...exported,schema_version:2}),/Unsupported/);
  assert.throws(()=>importJSON({...exported,instruments:[BUILTINS[0]]}),/Duplicate/);
});
test('saved score preserves v1 lifecycle and fretboard fields',()=>{
  const guitar=BUILTINS.find(i=>i.id==='guitar_standard');
  const m=newMatch('fretboard_notes',1,{},guitar,'sharps');
  const q=m.questions[0];
  assert.equal(toScore(m).total_answered,0);
  recordAnswer(m,evaluate(q,q.choices[q.expected]));
  const score=toScore(m);
  assert.equal(score.status,'completed');
  assert.equal(score.correct_count,1);
  assert.equal(score.answers[0].string_number,q.context.position.string_number);
  assert.deepEqual(score.fret_range,{first:0,last:5});
  assert.deepEqual(validateScore(score),score);
});
