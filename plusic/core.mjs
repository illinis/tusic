export const KEYS = ['C','G','D','A','E','B','F#','F','Bb','Eb','Ab','Db','Gb'];
export const SCALES = {
  Major:[[0,2,4,5,7,9,11],[0,1,2,3,4,5,6]],
  'Natural minor':[[0,2,3,5,7,8,10],[0,1,2,3,4,5,6]],
  'Major pentatonic':[[0,2,4,7,9],[0,1,2,4,5]],
  'Minor pentatonic':[[0,3,5,7,10],[0,2,3,4,6]]
};
export const INTERVALS = {
  'Minor second':[1,1],'Major second':[1,2],'Minor third':[2,3],'Major third':[2,4],
  'Perfect fourth':[3,5],'Augmented fourth':[3,6],'Diminished fifth':[4,6],
  'Perfect fifth':[4,7],'Minor sixth':[5,8],'Major sixth':[5,9],
  'Minor seventh':[6,10],'Major seventh':[6,11],'Perfect octave':[7,12]
};
const BASIC=['Minor third','Major third','Perfect fourth','Perfect fifth','Perfect octave'];
export const CLEFS = {
  Treble:{bottom:30,anchor:2,sharps:[8,5,9,6,3,7],flats:[4,7,3,6,2,5]},
  Bass:{bottom:18,anchor:6,sharps:[6,3,7,4,1,5],flats:[2,5,1,4,0,3]},
  Alto:{bottom:24,anchor:4,sharps:[7,4,8,5,2,6],flats:[3,6,2,5,1,4]}
};
export const LEVELS=['Staff notes','Ledger lines','Accidentals','Key signatures'];
export const SHEET_DIFFICULTIES={
  Beginner:{tones:1,beats:[1],bpm:60,label:'Single notes · quarter notes'},
  Intermediate:{tones:2,beats:[2,1],bpm:80,label:'Single notes and dyads · quarter and half notes'},
  Advanced:{tones:3,beats:[.5,1,2],bpm:100,label:'Single notes, dyads and triads · eighth, quarter and half notes'}
};
const KEY_COUNTS={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,F:-1,Bb:-2,Eb:-3,Ab:-4,Db:-5,Gb:-6};
const LETTERS='CDEFGAB';
const NATURALS={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const SHARPS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const FLATS=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const markers=[3,5,7,9,12];
export const BUILTINS=[
  {id:'cavaquinho_brazilian',name:'Cavaquinho (Brazilian D-G-B-D)',tuning:['D4','G4','B4','D5'],fret_count:12,markers:[...markers],double_markers:[12],fretted:true},
  {id:'guitar_standard',name:'Guitar (standard tuning)',tuning:['E2','A2','D3','G3','B3','E4'],fret_count:12,markers:[...markers],double_markers:[12],fretted:true},
  {id:'violin_standard',name:'Violin (standard tuning)',tuning:['G3','D4','A4','E5'],fret_count:12,markers:[],double_markers:[],fretted:false}
];
export const EXERCISES={
  fretboard_notes:['Fretboard notes','Name the highlighted instrument note.'],
  sheet_reading:['Sheet reading','Read short staff excerpts in treble, bass, or alto clef.'],
  intervals:['Intervals','Identify intervals or build a note at a given distance.'],
  scales:['Build scales','Write major, minor, and pentatonic scales.'],
  scale_degrees:['Scale degrees','Connect notes to their position within a key.'],
  scale_mapping:['Scales on the instrument','Find every note in a scale across a fretboard region.'],
  diatonic_chords:['Chords from scales','Build diatonic triads and identify their quality.'],
  ear_training:['Ear training','Identify a scale degree after hearing the tonic and target.'],
  singing:['Sing on pitch','Match a note and use the live meter to hold it in tune.']
};
export const mod=(n,m)=>((n%m)+m)%m;
export const noteName=(n,spelling='sharps')=>(spelling==='flats'?FLATS:SHARPS)[mod(n,12)];
export const midiName=m=>noteName(m)+(Math.floor(m/12)-1);
export const frequency=m=>440*2**((m-69)/12);
export function normalizeNote(s){
  const m=/^([A-G])([#bBxX]{0,2})$/i.exec(String(s).trim().replaceAll('♯','#').replaceAll('♭','b').replaceAll('𝄪','##').replaceAll('𝄫','bb'));
  const a=m?.[2].toLowerCase().replaceAll('x','##');
  if(!m || !['','#','##','b','bb'].includes(a)) throw new Error('Use a note like C, F#, Bb, F##, or Gbb.');
  return m[1].toUpperCase()+a;
}
export function pitchClass(s){const n=normalizeNote(s);return mod(NATURALS[n[0]]+[...n.slice(1)].reduce((a,c)=>a+(c==='#'?1:-1),0),12);}
export function noteMidi(s,octave=4){const n=normalizeNote(s);return 12*(octave+1)+NATURALS[n[0]]+[...n.slice(1)].reduce((a,c)=>a+(c==='#'?1:-1),0);}
export function spelledAbove(root,steps,semitones){
  const n=normalizeNote(root), l=LETTERS[mod(LETTERS.indexOf(n[0])+steps,7)];
  const accidental=mod(pitchClass(n)+semitones-NATURALS[l]+6,12)-6;
  if(Math.abs(accidental)>2) throw new Error('This spelling needs more than a double accidental.');
  return l+(accidental>0?'#'.repeat(accidental):'b'.repeat(-accidental));
}
export function scaleNotes(root,kind){return SCALES[kind][0].map((offset,i)=>spelledAbove(root,SCALES[kind][1][i],offset));}
export function triad(root,kind,degree){
  const scale=scaleNotes(root,kind), notes=[0,2,4].map(i=>scale[(degree-1+i)%7]);
  const quality={'0,4,7':'major','0,3,7':'minor','0,3,6':'diminished'}[notes.map(n=>mod(pitchClass(n)-pitchClass(notes[0]),12)).join(',')];
  const roman=['I','II','III','IV','V','VI','VII'][degree-1];
  return [notes,quality,quality==='major'?roman:roman.toLowerCase()+(quality==='diminished'?'°':'')];
}
export function parseNotes(s,octaves=false){
  const parts=String(s).trim().split(/[\s,;]+/).filter(Boolean);
  if(!parts.length)throw new Error('Enter the notes separated by spaces.');
  return parts.map(part=>{
    if(!octaves)return normalizeNote(part);
    const m=/^(.+?)([0-8])$/.exec(part);
    if(!m)throw new Error('Include an octave on every note, for example C4 F#4 Bb4.');
    return normalizeNote(m[1])+m[2];
  });
}
const randomInt=(lo,hi,rng=Math.random)=>lo+Math.floor(rng()*(hi-lo+1));
const pick=(a,rng)=>a[randomInt(0,a.length-1,rng)];
function shuffled(source,rng){const a=[...source];for(let i=a.length-1;i>0;i--){const j=randomInt(0,i,rng);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function validateInstrument(x){
  if(!x || !/^[a-z0-9_-]{1,100}$/.test(x.id)||typeof x.name!=='string'|| !x.name.trim()||x.name.length>180
    ||!Array.isArray(x.tuning)||!x.tuning.length||x.tuning.length>12|| x.tuning.some(n=>typeof n!=='string'|| !/^[A-G](?:#|b)?[0-8]$/.test(n))
    ||!Number.isInteger(x.fret_count)||x.fret_count<1||x.fret_count>36||
    (x.fretted!==undefined&&typeof x.fretted!=='boolean'))throw new Error('Invalid instrument definition. Use an id, name, tuning with octaves, and 1–36 frets.');
  const positions=k=>{
    const a=x[k]??[];if(!Array.isArray(a)||a.some(n=>!Number.isInteger(n)||n<1||n>x.fret_count))throw new Error('Invalid instrument fret markers.');
    return Array.from(new Set(a));
  };
  return {id:x.id,name:x.name.trim(),tuning:[...x.tuning],fret_count:x.fret_count,markers:positions('markers'),double_markers:positions('double_markers'),fretted:x.fretted??true};
}
export function positions(instrument,first,last){
  if(!instrument||!Number.isInteger(first)||!Number.isInteger(last)||first<0||last<first||last>instrument.fret_count)throw new Error('Choose a valid ascending range for this instrument.');
  return instrument.tuning.flatMap((_,i)=>Array.from({length:last-first+1},(_,j)=>({string_number:i+1,fret:first+j})));
}
export const posKey=p=>p.string_number+':'+p.fret;
export const pitchAt=(instrument,p)=>mod(pitchClass(instrument.tuning.at(-p.string_number).slice(0,-1))+p.fret,12);
export function makeExcerpt(clef,notes,key='C'){
  const spec=CLEFS[clef], count=KEY_COUNTS[key], previous=new Map();
  const keyMap=Object.fromEntries(scaleNotes(key,'Major').map(n=>[n[0],n.length-1===0?0:n[1]==='#'?n.length-1:1-n.length]));
  const signature=spec[count<0?'flats':'sharps'].slice(0,Math.abs(count)).map(step=>({step,glyph:count<0?'flat':'sharp'}));
  return {clef,key,signature,duration:'quarter',notes:notes.map(({diatonic,alteration})=>{
    const letter=LETTERS[diatonic%7], name=letter+({[-1]:'b',0:'',1:'#'}[alteration]);
    const accidental=(previous.has(diatonic)?previous.get(diatonic):keyMap[letter])===alteration?null:({[-1]:'flat',0:'natural',1:'sharp'}[alteration]);
    previous.set(diatonic,alteration);
    return {step:diatonic-spec.bottom,name,written_pitch:name+Math.floor(diatonic/7),alteration,accidental};
  })};
}
export function generateExcerpt(opts,rng=Math.random){
  const clef=opts.clef==='Mixed'?pick(Object.keys(CLEFS),rng):opts.clef;
  const key=opts.sheet_level==='Key signatures'?(opts.key==='Random'?pick(KEYS,rng):opts.key):'C';
  const keyMap=Object.fromEntries(scaleNotes(key,'Major').map(n=>[n[0],n.length===1?0:n[1]==='#'?1:-1]));
  const level=SHEET_DIFFICULTIES[opts.sheet_difficulty??'Beginner'];
  const chordAt=randomInt(0,opts.notes_per_excerpt-1,rng);
  const rhythmAt=randomInt(0,opts.notes_per_excerpt-1,rng);
  const notes=[],groups=[];
  for(let i=0;i<opts.notes_per_excerpt;i++){
    const size=i===chordAt?level.tones:randomInt(1,level.tones,rng);
    const spread=2*(size-1);
    const onStaff=opts.sheet_level==='Staff notes';
    let step=randomInt(onStaff?0:-4,(onStaff?8:12)-spread,rng);
    if(i===0&&opts.sheet_level==='Ledger lines')step=pick([-4,-2,10-spread,12-spread],rng);
    const beats=i===rhythmAt?level.beats[0]:pick(level.beats,rng);
    groups.push({size,beats});
    if(opts.sheet_level==='Accidentals'&&i===1&&size===groups[0].size&&rng()<.35){
      notes.push(...notes.slice(0,size));
      continue;
    }
    for(let tone=0;tone<size;tone++){
      const diatonic=CLEFS[clef].bottom+step+tone*2;
      const alteration=opts.sheet_level==='Accidentals'?pick(i===0&&tone===0?[-1,1]:[-1,0,1],rng):keyMap[LETTERS[diatonic%7]];
      notes.push({diatonic,alteration});
    }
  }
  const excerpt=makeExcerpt(clef,notes,key);
  return {...excerpt,groups,bpm:opts.tempo_bpm??level.bpm,duration:groups.every(g=>g.beats===1)?'quarter':'variable'};
}
// Older score files store one quarter note per position without a grouping table.
export function staffEvents(excerpt){
  if(!Array.isArray(excerpt?.notes)||!excerpt.notes.length||excerpt.notes.length>12)return [];
  const groups=excerpt.groups===undefined?excerpt.notes.map(()=>({size:1,beats:1})):excerpt.groups;
  if(!Array.isArray(groups)||!groups.length||groups.length>4||
    groups.some(g=>!g||![1,2,3].includes(g.size)||![.5,1,2].includes(g.beats))||
    groups.reduce((sum,g)=>sum+g.size,0)!==excerpt.notes.length)return [];
  let offset=0;
  return groups.map(({size,beats})=>{
    const notes=excerpt.notes.slice(offset,offset+size);
    offset+=size;
    return {notes,beats};
  });
}
export const defaults={key:'Random',scale:'Major',mode:'Mixed',difficulty:'Basic',first:0,last:5,low_midi:48,high_midi:72,tolerance:35,hold_seconds:.8,attempt_seconds:10,clef:'Treble',sheet_level:'Staff notes',sheet_difficulty:'Beginner',tempo_bpm:60,notes_per_excerpt:4,octave_mode:'Names only'};
const degrees=Array.from({length:7},(_,i)=>String(i+1));
const question=(prompt,kind,expected,explanation,choices=[],context={},audio=[])=>({prompt,kind,expected,explanation,choices,context,audio});
export function generateQuestions(id,count,options,instrument,rng=Math.random,spelling='sharps'){
  const opts={...defaults,...options};
  if(!Object.hasOwn(EXERCISES,id)||!Number.isInteger(count)||count<1||count>500)throw new Error('Choose 1–500 questions and a listed exercise.');
  let pool=[];
  if(['fretboard_notes','scale_mapping'].includes(id))pool=positions(instrument,opts.first,opts.last);
  if(opts.key!=='Random'&&!KEYS.includes(opts.key))throw new Error('Choose a listed key.');
  if(!Object.hasOwn(SCALES,opts.scale))throw new Error('Choose a listed scale.');
  if(['scale_degrees','diatonic_chords','ear_training'].includes(id)&&SCALES[opts.scale][0].length!==7)throw new Error('Choose a seven-note scale.');
  if(id==='sheet_reading'&&(!['Treble','Bass','Alto','Mixed'].includes(opts.clef)||!LEVELS.includes(opts.sheet_level)|| !Number.isInteger(opts.notes_per_excerpt)||opts.notes_per_excerpt<1||opts.notes_per_excerpt>4))throw new Error('Choose a clef, a notation focus and 1–4 positions per excerpt.');
  if(id==='sheet_reading'&&(!Object.hasOwn(SHEET_DIFFICULTIES,opts.sheet_difficulty)||!Number.isInteger(opts.tempo_bpm)||opts.tempo_bpm<40||opts.tempo_bpm>200))throw new Error('Choose a sheet difficulty and a tempo from 40 to 200 BPM.');
  if(id==='singing'){
    if(!Number.isInteger(opts.low_midi)||!Number.isInteger(opts.high_midi)||opts.low_midi<36||opts.high_midi>84||opts.high_midi<opts.low_midi)throw new Error('Choose an ascending range between C2 and C6.');
    if(!(opts.tolerance>=10&&opts.tolerance<=50&&opts.hold_seconds>=.4&&opts.hold_seconds<=3&&opts.attempt_seconds>=5&&opts.attempt_seconds<=30))throw new Error('Choose a tolerance of 10–50 cents, a hold of .4–3 seconds, and an attempt of 5–30 seconds.');
    pool=Array.from({length:opts.high_midi-opts.low_midi+1},(_,i)=>i+opts.low_midi);
  }
  const result=[];
  let batch=[],previous;
  for(let i=0;i<count;i++){
    if(['fretboard_notes','singing'].includes(id)){
      if(!batch.length){
        batch=shuffled(pool,rng);
        if(batch.length>1&&batch[0]===previous)[batch[0],batch[1]]=[batch[1],batch[0]];
      }
      previous=batch.shift();
      if(id==='singing'){
        const midi=previous;
        result.push(question('Sing '+midiName(midi),'voice',midi,'Target: '+midiName(midi)+' ('+frequency(midi).toFixed(1)+' Hz). Match both pitch and octave.',[],{target_midi:midi,target_hz:frequency(midi)},[[[midi],1]]));
      }else{
        const p=previous,n=pitchAt(instrument,p);
        result.push(question('Name the highlighted note.','fret',n,'String '+p.string_number+', position '+p.fret+': '+[...new Set([SHARPS[n],FLATS[n]])].join(' / ')+'.',spelling==='flats'?FLATS:SHARPS,{position:p}));
      }
      continue;
    }
    if(id==='sheet_reading'){
      const e=generateExcerpt(opts,rng), oct=opts.octave_mode==='Names and octaves';
      const events=staffEvents(e);
      const audio=events.map(({notes,beats})=>[notes.map(n=>noteMidi(n.name,Number(n.written_pitch.slice(-1)))),beats*60/e.bpm]);
      const written=events.map(event=>event.notes.map(n=>n.written_pitch).join('+')).join(' · ');
      result.push(question('Read this '+e.clef.toLowerCase()+'-clef excerpt from left to right.','staff',e.notes.map(n=>oct?n.written_pitch:n.name),'Written pitches: '+written+'.'+(opts.sheet_level==='Accidentals'?' Accidentals carry within the measure for the same letter and octave.':opts.sheet_level==='Key signatures'?' '+e.key+' major: '+scaleNotes(e.key,'Major').join(' ')+'.':''),[],{notation:e,octave_mode:opts.octave_mode,sheet_level:opts.sheet_level},audio));
      continue;
    }
    const root=opts.key==='Random'?pick(KEYS,rng):opts.key, kind=opts.scale, scale=scaleNotes(root,kind), scaleText=root+' '+kind.toLowerCase();
    const context={tonic:root,scale:kind,scale_notes:scale}, explain=scaleText+': '+scale.join(' · ')+'.';
    const mode=opts.mode==='Mixed'?pick(['Identify','Build'],rng):opts.mode;
    const d=randomInt(1,7,rng);
    if(id==='intervals'){
      const choices=opts.difficulty==='Basic'?BASIC:Object.keys(INTERVALS), name=pick(choices,rng),[steps,semis]=INTERVALS[name], target=spelledAbove(root,steps,semis);
      const oct=4+Math.floor((LETTERS.indexOf(root[0])+steps)/7);
      result.push(question(mode==='Identify'?'Name the ascending interval: '+root+'4 → '+target+oct:'Write the note a '+name.toLowerCase()+' above '+root+'.',mode==='Identify'?'choice':'notes',mode==='Identify'?name:[target],root+' → '+target+': '+name.toLowerCase()+', '+semis+' semitones. Letter spelling matters.',mode==='Identify'?choices:[],{root,target,interval:name,semitones:semis},[[[noteMidi(root)],.6],[[],.15],[[noteMidi(root)+semis],.7]]));
    }else if(id==='scales'){
      result.push(question('Write '+scaleText+', starting on '+root+' and ascending.','notes',scale,explain,[],{...context,complete_scale:true}));
    }else if(id==='scale_degrees'){
      result.push(question(mode==='Identify'?'In '+scaleText+', what scale degree is '+scale[d-1]+'?':'What note is degree '+d+' of '+scaleText+'?',mode==='Identify'?'choice':'notes',mode==='Identify'?String(d):[scale[d-1]],explain,mode==='Identify'?degrees:[],{...context,degree:d}));
    }else if(id==='scale_mapping'){
      const pitches=new Set(scale.map(pitchClass));
      result.push(question('Select every '+scaleText+' note in the indicated region.','positions',pool.filter(p=>pitches.has(pitchAt(instrument,p))),explain,[],context));
    }else if(id==='diatonic_chords'){
      const [notes,quality,roman]=triad(root,kind,d);
      result.push(question('Build the triad on degree '+d+' of '+scaleText+'.','chord',[notes,quality],roman+': '+notes.join(' · ')+' ('+quality+'). Stack alternate scale notes. '+explain,[],{...context,degree:d,roman}));
    }else{
      const n=noteMidi(root), offsets=SCALES[kind][0];
      result.push(question('Listen in '+scaleText+'. What is the degree of the final note?','choice',String(d),'The final note is '+scale[d-1]+', degree '+d+'. '+explain,degrees,{...context,degree:d},[[[n,n+offsets[2],n+offsets[4]],.8],[[],.25],[[n],.6],[[],.3],[[n+offsets[d-1]],.8]]));
    }
  }
  return result;
}
export function expectedText(q){
  if(q.kind==='positions')return q.expected.length+' positions';
  if(q.kind==='fret')return [...new Set([SHARPS[q.expected],FLATS[q.expected]])].join(' / ');
  if(q.kind==='voice')return midiName(q.expected);
  if(q.kind==='chord')return q.expected[0].join(' ')+' ('+q.expected[1]+')';
  return Array.isArray(q.expected)?q.expected.join(' '):q.expected;
}
export function evaluate(q,value){
  if(q.kind==='positions'){
    const selected=new Set(value), expected=new Set(q.expected.map(posKey));
    return {correct:selected.size===expected.size&&[...selected].every(k=>expected.has(k)),answer:selected.size+' positions selected',
      selected_positions:[...selected].map(k=>{const [string_number,fret]=k.split(':').map(Number);return {string_number,fret};}).sort((a,b)=>a.string_number-b.string_number||a.fret-b.fret),expected_positions:q.expected};
  }
  if(q.kind==='fret'){
    const entered=normalizeNote(value);
    if(entered.length>2)throw new Error('Enter a note with at most one sharp or flat.');
    const pc=pitchClass(entered);
    return {correct:pc===q.expected,answer:String(value).trim(),answer_pitch_class:pc};
  }
  if(q.kind==='choice'){
    if(!q.choices.includes(value))throw new Error('Choose one of the listed answers.');
    return {correct:value===q.expected,answer:value};
  }
  if(q.kind==='voice')throw new Error('Sing the answer into the microphone.');
  const [expected,quality]=q.kind==='chord'?q.expected:[q.expected,null];
  const input=q.kind==='chord'?value.notes:value;
  const entered=parseNotes(q.kind==='staff'?String(input).replace(/[+|]/g,' '):input,q.kind==='staff'&&q.context.octave_mode==='Names and octaves');
  if(q.context.complete_scale&&entered.length===expected.length+1&&entered.at(-1)===expected[0])entered.pop();
  if(entered.length!==expected.length)throw new Error('Enter all '+expected.length+' required note'+(expected.length===1?'':'s')+' in order.');
  if(q.kind==='chord'&&!['major','minor','diminished'].includes(value.quality))throw new Error('Choose a chord quality.');
  const results=entered.map((n,i)=>n===expected[i]), stats=q.kind==='staff'?{note_results:results,correct_notes:results.filter(Boolean).length,total_notes:results.length}:{};
  return {correct:results.every(Boolean)&&(!quality||value.quality===quality),answer:entered.join(' ')+(quality?' ('+value.quality+')':''),...stats};
}
const rounded=(n,d=3)=>Number(n.toFixed(d));
export function newMatch(id,count,options,instrument,spelling){
  const opts={...defaults,...options};
  const questions=generateQuestions(id,count,opts,instrument,Math.random,spelling), now=performance.now();
  const randomId=globalThis.crypto.randomUUID?.()??[...globalThis.crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join('');
  return {id:randomId.replaceAll('-',''),exercise_id:id,instrument,options:opts,questions,index:0,answers:[],started_at:new Date().toISOString(),started_time:now,question_time:now,ended_at:null,ended_time:null,status:'in_progress'};
}
export function finishMatch(match,status='abandoned'){
  if(match.status!=='in_progress')return;
  match.status=status;match.ended_at=new Date().toISOString();match.ended_time=performance.now();
}
export function recordAnswer(match,assessment){
  if(match.status!=='in_progress'||match.answers.length!==match.index)throw new Error('The current question was already answered.');
  const q=match.questions[match.index];
  let entry={...assessment,question_number:match.index+1,response_seconds:rounded((performance.now()-match.question_time)/1000),answered_at:new Date().toISOString()};
  if(match.exercise_id==='fretboard_notes')entry={...entry,...q.context.position,expected_pitch_class:q.expected,expected_notes:[...new Set([SHARPS[q.expected],FLATS[q.expected]])]};
  else entry={...entry,prompt:q.prompt,expected_answer:expectedText(q),context:q.context};
  match.answers.push(entry);
  if(match.answers.length===match.questions.length)finishMatch(match,'completed');
  return entry;
}
export function toScore(match){
  const total=match.answers.length, correct=match.answers.filter(a=>a.correct).length;
  const base={schema_version:1,id:match.id,started_at:match.started_at,ended_at:match.ended_at,status:match.status,requested_questions:match.questions.length,total_answered:total,correct_count:correct,accuracy_percent:total?rounded(100*correct/total,1):0,duration_seconds:rounded(((match.ended_time??performance.now())-match.started_time)/1000),answers:match.answers,exercise_id:match.exercise_id};
  if(match.instrument)base.instrument=match.instrument;
  if(match.exercise_id==='fretboard_notes')base.fret_range={first:match.options.first,last:match.options.last};
  else base.options={...match.options};
  return base;
}
