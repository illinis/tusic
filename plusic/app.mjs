import {
  KEYS,SCALES,CLEFS,LEVELS,SHEET_DIFFICULTIES,staffEvents,BUILTINS,EXERCISES,pitchClass,pitchAt,positions,posKey,noteName,
  midiName,scaleNotes,defaults,expectedText,evaluate,newMatch,finishMatch,recordAnswer,toScore
} from './core.mjs';
import {TOPICS,example,chordReadingExample,tutorials} from './reference.mjs';
import {importJSON,snapshot,downloadJSON} from './files.mjs';
import {audioContext,play,stopSound,detectPitch,PitchHold,heardNote} from './audio.mjs';

const translate = text => window.PioLanguage?.translate(text) ?? text;
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const E=(tag,attrs={},...children)=>{
  const node=document.createElement(tag);
  for(const [key,value] of Object.entries(attrs)){
    if(value===null||value===undefined||value===false)continue;
    if(key.startsWith('on'))node.addEventListener(key.slice(2),value);
    else if(key==='class')node.className=value;
    else node.setAttribute(key,value===true?'':value);
  }
  node.append(...children.flat().filter(child=>child!==null&&child!==undefined));
  return node;
};
const B=(label,fn,kind='secondary',attrs={})=>E('button',{class:'button '+kind,type:'button',onclick:fn,...attrs},label);
const T=(s,cls='')=>E('p',{class:cls},s);
const row=(...children)=>E('div',{class:'actions'},...children);
const panel=(...children)=>E('section',{class:'panel'},...children);
const heading=(label,title,description)=>E('div',{class:'page-heading'},E('div',{class:'eyebrow'},label),E('h1',{},title),T(description));
const fields=(...parts)=>E('div',{class:'fields'},...parts);
const field=(name,control)=>E('label',{class:'field'},E('span',{},name),control);
const section=$('#content');
let view='practice', referenceMode='fretboards', match=null, answerText='', answerQuality='', selected=new Set(), checked=null;
let instruments=[...BUILTINS], scores=new Map(), settings={spelling:'sharps'};
let workspaceDirty=false, sessionDirty=false, fileStatus='';
let config={...defaults,exercise:'fretboard_notes',count:10,instrument:'guitar_standard'};
let refConfig={instrument:'guitar_standard',spelling:'sharps',key:'C',scale:'Major',highlight:false,last:12};
let mediaToken=0, microphone=null, microphoneTimer=0, deviceList=[], deviceId='';
const title={practice:'Exercises',reference:'Reference',history:'Scores',settings:'Settings',disclaimer:'Disclaimer'};
const getInstrument=id=>instruments.find(x=>x.id===id)||instruments.find(x=>x.id==='guitar_standard');
const builtinName=id=>BUILTINS.some(instrument=>instrument.id===id);
const canExport=()=>scores.size>0||instruments.length>BUILTINS.length||settings.spelling!=='sharps'||Boolean(match?.answers.length)||workspaceDirty;
let beforeUnloadAttached=false;
function warnUnload(event){event.preventDefault();event.returnValue='';}
function updateWorkspace(){
  const dirty=workspaceDirty||sessionDirty;
  const hint=$('#workspace-status');
  hint.classList.toggle('dirty',dirty);
  $('#save-status').classList.toggle('dirty',dirty);
  $('#save-status').replaceChildren(E('span',{class:'dot'}),dirty?'Not exported':'Manual save only');
  hint.replaceChildren(dirty?'Changes are not on disk yet. Use Export workspace or Save score to keep them.':fileStatus||'Changes stay in this tab. Use Export workspace to keep a copy before leaving.');
  $('#nav-count').textContent=String(scores.size);
  $$('[data-export]').forEach(button=>{button.disabled=!canExport();});
  if(dirty&&!beforeUnloadAttached){window.addEventListener('beforeunload',warnUnload);beforeUnloadAttached=true;}
  if(!dirty&&beforeUnloadAttached){window.removeEventListener('beforeunload',warnUnload);beforeUnloadAttached=false;}
}
function notify(message){
  const element=$('#notice');element.textContent=message;element.hidden=!message;
}
function closeSounds(){
  mediaToken++;
  stopSound();
  clearInterval(microphoneTimer);
  microphoneTimer=0;
  if(microphone){microphone.disconnect?.();microphone.stream.getTracks().forEach(track=>track.stop());}
  microphone=null;
}
function momentaryStop(){
  closeSounds();
  if(view==='practice'&&match?.questions[match.index]?.kind==='voice'&&match.status==='in_progress'&&!checked)render();
}
const sidebar=$('#sidebar'), sidebarToggle=$('#sidebar-toggle');
const compactSidebar=window.matchMedia('(max-width: 760px)');
function setSidebar(open, restoreFocus=false){
  sidebar.classList.toggle('open',open);
  sidebarToggle.setAttribute('aria-expanded',String(open));
  if(restoreFocus)sidebarToggle.focus({preventScroll:true});
}
function go(next){
  if(next===view){
    if(sidebar.classList.contains('open'))setSidebar(false,true);
    return;
  }
  closeSounds();notify('');view=next;
  setSidebar(false);
  render();
  $('#main').focus({preventScroll:true});
}
function select(value,items,change,translateOption=()=>true){
  return E('select',{onchange:e=>change(e.target.value)},...items.map(item=>{
    const pair=Array.isArray(item)?item:[item,item];
    return E('option',{value:String(pair[0]),translate:translateOption(pair[0])?null:'no',selected:String(pair[0])===String(value)},String(pair[1]));
  }));
}
function number(value,min,max,step,change){
  return E('input',{type:'number',value,min,max,step,required:true,oninput:e=>change(e.target.value===''?NaN:Number(e.target.value))});
}
const cfg=(key,value)=>{config[key]=value;};
const modalKeys=['Random',...KEYS];
const exerciseGroups=[
  {id:'fretboard',name:'Fretboard',exercises:['fretboard_notes','scale_mapping']},
  {id:'notation',name:'Notation',exercises:['sheet_reading']},
  {id:'theory',name:'Theory',exercises:['intervals','scales','scale_degrees','diatonic_chords']},
  {id:'ear-voice',name:'Ear & Voice',exercises:['ear_training','singing']},
];
function setInstrument(id){
  config.instrument=id;
  const limit=getInstrument(id).fret_count;
  config.last=Math.min(config.last,limit);
  config.first=Math.min(config.first,config.last);
  render();
}
function exercisePicker(){
  const groups=exerciseGroups.map(({id,name,exercises})=>{
    const headingId='exercise-group-'+id;
    const choices=exercises.map(exercise=>E('label',{class:'exercise-option'},
      E('input',{type:'radio',name:'exercise',value:exercise,checked:config.exercise===exercise,onchange:()=>{
        cfg('exercise',exercise);
        $('#match-setup').replaceWith(matchSetup());
      }}),E('span',{},EXERCISES[exercise][0])));
    return E('div',{class:'exercise-group',role:'group','aria-labelledby':headingId},E('h3',{id:headingId},name),...choices);
  });
  return panel(E('h2',{id:'exercise-picker-title'},'Choose an exercise'),
    E('div',{class:'exercise-groups',role:'radiogroup','aria-labelledby':'exercise-picker-title'},...groups));
}
function exerciseTutorial(id){
  const {steps,links}=tutorials[id];
  return E('details',{class:'exercise-tutorial'},E('summary',{},'Exercise tutorial and study references'),
    E('ol',{},...steps.map(step=>E('li',{},step))),
    id==='sheet_reading'?renderStaff(chordReadingExample,true):null,
    E('h3',{},'Study references'),E('ul',{},...links.map(([label,href])=>E('li',{},E('a',{href,target:'_blank',rel:'noopener noreferrer'},label)))));
}
function matchSetup(){
  const id=config.exercise, instrument=getInstrument(config.instrument), instrumentMode=['fretboard_notes','scale_mapping'].includes(id);
  const values=[field('Questions',number(config.count,1,500,1,v=>cfg('count',v)))];
  if(instrumentMode){
    values.push(field('Instrument',select(config.instrument,instruments.map(i=>[i.id,i.name]),setInstrument,builtinName)));
    values.push(field(instrument.fretted?'First fret':'First semitone', number(config.first,0,instrument.fret_count,1,v=>cfg('first',v))));
    values.push(field(instrument.fretted?'Last fret':'Last semitone', number(config.last,0,instrument.fret_count,1,v=>cfg('last',v))));
  }
  const scaleDependent=['scales','scale_mapping','scale_degrees','diatonic_chords','ear_training'];
  if(scaleDependent.includes(id)||id==='intervals'||(id==='sheet_reading'&&config.sheet_level==='Key signatures')){
    values.push(field(id==='intervals'?'Starting note':'Key',select(config.key,modalKeys,v=>cfg('key',v))));
  }
  if(scaleDependent.includes(id)){
    const scales=['scale_degrees','diatonic_chords','ear_training'].includes(id)?['Major','Natural minor']:Object.keys(SCALES);
    if(!scales.includes(config.scale))cfg('scale','Major');
    values.push(field('Scale',select(config.scale,scales,v=>cfg('scale',v))));
  }
  if(['intervals','scale_degrees'].includes(id))values.push(field('Mode',select(config.mode,['Mixed','Identify','Build'],v=>cfg('mode',v))));
  if(id==='intervals')values.push(field('Interval set',select(config.difficulty,['Basic','All'],v=>cfg('difficulty',v))));
  if(id==='sheet_reading'){
    const difficulty=select(config.sheet_difficulty,Object.keys(SHEET_DIFFICULTIES),level=>{
      cfg('sheet_difficulty',level);cfg('tempo_bpm',SHEET_DIFFICULTIES[level].bpm);
      $('#match-setup').replaceWith(matchSetup());
      $('#sheet-difficulty').focus();
    });
    difficulty.id='sheet-difficulty';
    values.push(field('Difficulty',difficulty));
    values.push(field('Tempo (BPM)',number(config.tempo_bpm,40,200,1,v=>cfg('tempo_bpm',v))));
    values.push(field('Clef',select(config.clef,[...Object.keys(CLEFS),'Mixed'],v=>cfg('clef',v))));
    values.push(field('Notation focus',select(config.sheet_level,LEVELS,v=>{cfg('sheet_level',v);render();})));
    values.push(field('Notes or chords per excerpt',number(config.notes_per_excerpt,1,4,1,v=>cfg('notes_per_excerpt',v))));
    values.push(field('Answer format',select(config.octave_mode,['Names only','Names and octaves'],v=>cfg('octave_mode',v))));
  }
  if(id==='singing'){
    const range=Array.from({length:49},(_,i)=>[i+36,midiName(i+36)]);
    values.push(field('Lowest note',select(config.low_midi,range,v=>cfg('low_midi',+v))),field('Highest note',select(config.high_midi,range,v=>cfg('high_midi',+v))));
    values.push(field('Tolerance (cents)',number(config.tolerance,10,50,1,v=>cfg('tolerance',v))));
    values.push(field('Hold (seconds)',number(config.hold_seconds,.4,3,.1,v=>cfg('hold_seconds',v))));
    values.push(field('Attempt (seconds)',number(config.attempt_seconds,5,30,1,v=>cfg('attempt_seconds',v))));
  }
  const err=T('','error');err.setAttribute('role','alert');
  const form=E('form',{onsubmit:e=>{
    e.preventDefault();
    try{
      const options={};for(const key of Object.keys(defaults))options[key]=config[key];
      match=newMatch(id,config.count,options,instrumentMode?instrument:undefined,settings.spelling);
      notify('');resetResponse();render();
    }catch(error){err.textContent=error.message;}
  }},fields(...values),row(E('button',{type:'submit',class:'button primary'},'Start match'),B('Open reference',()=>go('reference'),'quiet')),err);
  return E('section',{class:'panel',id:'match-setup','aria-labelledby':'match-setup-title'},
    E('h2',{id:'match-setup-title'},EXERCISES[id][0]),T(EXERCISES[id][1],'muted'),exerciseTutorial(id),
    id==='sheet_reading'?T(SHEET_DIFFICULTIES[config.sheet_difficulty].label,'inline-tip'):null,form);
}
const svgNS='http://www.w3.org/2000/svg', imageSizes={alto:[42,60,-1,-30],bass:[42,53,-2,-16],flat:[15,37,-1,-26],natural:[12,41,-1,-21],notehead:[19,16,-1,-8],sharp:[16,42,-1,-21],treble:[40,101,-1,-63]};
function S(tag,attributes={},label){
  const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attributes))e.setAttribute(k,v);
  if(label)e.textContent=label;
  return e;
}
function renderStaff(excerpt,revealed=false,results=[]){
  const events=staffEvents(excerpt);
  if(!events.length||!Object.hasOwn(CLEFS,excerpt.clef)||excerpt.notes.some(n=>!Number.isInteger(n?.step)||Math.abs(n.step)>30))return T('Notation unavailable for this score.','inline-tip');
  const marks=Array.isArray(excerpt.signature)?excerpt.signature.slice(0,7):[];
  const width=500+marks.length*16, maxTones=Math.max(...events.map(event=>event.notes.length));
  const height=184+(revealed?16*(maxTones-1):0);
  const tempo=Number.isFinite(excerpt.bpm)?'Quarter note = '+excerpt.bpm+' BPM':'';
  const sheet=S('svg',{viewBox:'0 0 '+width+' '+height,class:'staff',role:'img','aria-label':excerpt.clef+' clef score, '+excerpt.notes.length+' notes'+(tempo?', '+tempo:'')+(revealed?': '+excerpt.notes.map(n=>n.written_pitch).join(', '):'')});
  const y=step=>118-step*7, line=(x1,y1,x2,y2)=>sheet.append(S('line',{x1,y1,x2,y2}));
  const glyph=(name,x,cy)=>{
    if(!Object.hasOwn(imageSizes,name))return;
    const [width,height,dx,dy]=imageSizes[name];
    sheet.append(S('image',{href:'./notation/'+name+'.png',x:x+dx,y:cy+dy,width,height}));
  };
  if(tempo)sheet.append(S('text',{x:18,y:20},tempo));
  for(let step=0;step<=8;step+=2)line(16,y(step),width-16,y(step));
  glyph(excerpt.clef.toLowerCase(),30,y(CLEFS[excerpt.clef].anchor));
  marks.forEach((m,i)=>{if(Number.isFinite(m?.step)&&Math.abs(m.step)<=30)glyph(m.glyph,84+i*16,y(m.step));});
  const start=109+marks.length*16, spacing=(width-34-start)/events.length;
  let noteIndex=0;
  events.forEach(({notes,beats},i)=>{
    const x=start+(i+.5)*spacing, low=notes[0].step, high=notes.at(-1).step;
    for(let k=-2;k>=low;k-=2)line(x-14,y(k),x+14,y(k));
    for(let k=10;k<=high;k+=2)line(x-14,y(k),x+14,y(k));
    const up=low+high<8, stem=x+(up?8:-7);
    const tip=up?y(high)-40:y(low)+40;
    line(stem,up?y(low):y(high),stem,tip);
    if(beats===.5)sheet.append(S('path',{class:'staff-flag',d:'M'+stem+' '+tip+(up?' q18 10 8 29 q3 -12 -8 -18Z':' q16 -11 8 -29 q2 12 -8 18Z')}));
    notes.forEach((n,j)=>{
      const ny=y(n.step);
      if(beats===2)sheet.append(S('ellipse',{cx:x,cy:ny,rx:8,ry:5,transform:'rotate(-18 '+x+' '+ny+')',class:'half-note'}));
      else glyph('notehead',x-8,ny);
      if(n.accidental)glyph(n.accidental,x-27-j*12,ny);
      if(revealed)sheet.append(S('text',{x,y:173+16*(notes.length-1-j),'text-anchor':'middle',class:typeof results[noteIndex]==='boolean'?(results[noteIndex]?'hit':'wrong'):''},String(n.written_pitch??'')));
      noteIndex++;
    });
    if(!revealed)sheet.append(S('text',{x,y:173,'text-anchor':'middle'},String(i+1)));
  });
  line(width-16,y(8),width-16,y(0));
  return E('div',{class:'staff-scroll'},sheet);
}
function board(instrument,first,last,{target,interactive=false,highlight,tonic,feedback,all=false,spelling=settings.spelling, expectedMap=new Set()}={}){
  const range=[...new Set([0,...Array.from({length:last-first+1},(_,i)=>first+i)])];
  const table=E('div',{class:'board',style:'grid-template-columns:repeat('+range.length+',minmax('+((last-first)>12?42:46)+'px,1fr))','aria-label':instrument.name+' fretboard'});
  for(const fret of range){
    const mark=instrument.double_markers.includes(fret)?' ••':instrument.markers.includes(fret)?' •':'';
    table.append(E('span',{class:'board-col'},(fret===0?'Open':String(fret))+mark));
  }
  for(const p of range.length?positions(instrument,0,last).filter(p=>range.includes(p.fret)):[]){
    const inRange=p.fret>=first, key=posKey(p), pc=pitchAt(instrument,p), open=p.fret===0, note=noteName(pc,spelling), chosen=selected.has(key);
    const markTarget=target&&target.string_number===p.string_number&&target.fret===p.fret;
    const classes=['board-note',open?'open':'',markTarget?'target':'',highlight?.has(pc)?(pc===tonic?'tonic':'scale'):''];
    if(feedback&&inRange)classes.push(expectedMap.has(key)?chosen?'hit':'miss':chosen?'wrong':'');
    else if(interactive&&chosen)classes.push('chosen');
    const label='String '+p.string_number+', '+(open?'open':(instrument.fretted?'fret ':'semitone ')+p.fret);
    let text=all?note:open?instrument.tuning.at(-p.string_number):'';
    if(markTarget&&!all)text=feedback?note:'?';
    if(interactive&&inRange){
      const node=E('button',{type:'button',class:classes.join(' '),'aria-label':label,'aria-pressed':String(chosen),disabled:Boolean(feedback),onclick:()=>{
        if(selected.has(key))selected.delete(key);else selected.add(key);
        node.classList.toggle('chosen',selected.has(key));
        node.setAttribute('aria-pressed',String(selected.has(key)));
        if($('#selection-count'))$('#selection-count').textContent=selected.size+' selected';
      }},text||'·');
      table.append(node);
    }else table.append(E('span',{class:classes.join(' '),'aria-label':label+(markTarget?' (highlighted)':'')},text||'·'));
  }
  return E('div',{class:'board-scroll',tabindex:0},table);
}
function resetResponse(){answerText='';answerQuality='';selected=new Set();checked=null;}
function playQuestion(q,events=q.audio){
  const token=++mediaToken;
  play(events,()=>token===mediaToken).catch(error=>notify(error.message));
}
function currentRecord(assessment){
  if(!match||checked||match.status!=='in_progress')return;
  try{
    closeSounds();
    checked=recordAnswer(match,assessment);
    sessionDirty=true;
    if(match.status==='completed')scores.set(match.id,toScore(match));
    render();
    $('#feedback')?.focus({preventScroll:true});
  }catch(error){const box=$('#answer-error');if(box)box.textContent=error.message;}
}
function submit(q,value){
  try{currentRecord(evaluate(q,value));}
  catch(error){const box=$('#answer-error');if(box)box.textContent=error.message;}
}
function saveScore(score){
  if(!score?.answers.length){notify('Answer at least one question before saving a score.');return;}
  downloadJSON(score,score.id+'.json');
  if(match?.id===score.id){
    if(match.status!=='in_progress')scores.set(match.id,score);
    sessionDirty=false;
  }
  fileStatus='Score downloaded. To reload, open its JSON file.';
  notify('Score downloaded as '+score.id+'.json.');
  updateWorkspace();
}
function finishCurrent(){
  if(!window.confirm(translate('End this match? Answered questions will remain in memory until you save or export them.')))return;
  closeSounds();
  finishMatch(match);
  if(match.answers.length){scores.set(match.id,toScore(match));sessionDirty=true;}
  checked=null;
  render();
}
async function startListening(q,meter,bar,holdLabel,button){
  if(!navigator.mediaDevices?.getUserMedia){notify('Microphone access requires a supported browser on HTTPS or localhost.');return;}
  closeSounds();
  const token=mediaToken;
  button.disabled=true;meter.textContent='Requesting microphone access…';bar.value=0;
  let stream;
  try{
    const ctx=await audioContext();
    if(token!==mediaToken)return;
    const audio={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
    if(deviceId)audio.deviceId={exact:deviceId};
    stream=await navigator.mediaDevices.getUserMedia({audio,video:false});
    if(token!==mediaToken){stream.getTracks().forEach(t=>t.stop());return;}
    const source=ctx.createMediaStreamSource(stream), analyser=ctx.createAnalyser();
    analyser.fftSize=8192;source.connect(analyser);
    const wave=new Float32Array(analyser.fftSize);
    microphone={stream,disconnect:()=>source.disconnect()};
    stream.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>{
      if(token!==mediaToken)return;
      closeSounds();button.disabled=false;meter.textContent='Microphone disconnected. Reconnect it and try again.';bar.value=0;
    },{once:true}));
    navigator.mediaDevices.enumerateDevices?.().then(devices=>{deviceList=devices.filter(d=>d.kind==='audioinput');}).catch(()=>{});
    const opts=match.options, hold=new PitchHold(q.expected,opts.tolerance,opts.hold_seconds);
    const now=performance.now();let last=now;
    meter.textContent='Listening. Sing the displayed note.';holdLabel.textContent='Hold a steady note.';
    microphoneTimer=setInterval(()=>{
      if(token!==mediaToken)return;
      const current=performance.now(), elapsed=(current-now)/1000, delta=(current-last)/1000;
      last=current;analyser.getFloatTimeDomainData(wave);
      const r=detectPitch(wave,ctx.sampleRate), passed=hold.update(r,delta);
      bar.value=Math.min(1,hold.held/opts.hold_seconds);
      meter.textContent=r.hz?heardNote(r.hz)+' · '+(hold.cents>=0?'+':'')+Math.round(hold.cents)+' cents':r.reason;
      holdLabel.textContent=hold.held.toFixed(2)+' / '+opts.hold_seconds.toFixed(2)+' s in tune · '+Math.max(0,opts.attempt_seconds-elapsed).toFixed(1)+' s left';
      if(passed||elapsed>=opts.attempt_seconds){
        const display=hold.hz?heardNote(hold.hz)+(hold.best!==null?' (best '+Math.round(hold.best)+' cents)':''):'No reliable pitch';
        currentRecord({correct:passed,answer:display,...hold.summary(),timed_out:!passed});
      }
    },55);
  }catch(error){
    if(stream)stream.getTracks().forEach(t=>t.stop());
    if(token!==mediaToken)return;
    closeSounds();meter.textContent=error.name==='NotAllowedError'?'Microphone access was not granted. You can retry or skip.':error.name==='OverconstrainedError'?'The selected microphone is no longer available. Choose the default and retry.':'Could not start the microphone: '+error.message;
    button.disabled=false;
  }
}
function voiceControls(q){
  const meter=E('output',{'aria-live':'off'},'Microphone is off.');
  const hold=E('small',{},'Use headphones and a quiet room.');
  const progress=E('progress',{max:1,value:0,'aria-label':'Sustained pitch progress'});
  const start=B('Start listening',()=>startListening(q,meter,progress,hold,start),'primary',{disabled:Boolean(checked)});
  const heard=B('Hear reference',()=>{closeSounds();meter.textContent='Microphone is off.';progress.value=0;hold.textContent='Start listening when you are ready.';start.disabled=Boolean(checked);playQuestion(q);},'secondary');
  const devices=[['','System microphone'],...deviceList.filter(d=>d.deviceId&&d.deviceId!=='default').map((d,i)=>[d.deviceId,d.label||'Microphone '+(i+1)])];
  return E('div',{},field('Microphone',select(deviceId,devices,v=>{deviceId=v;},id=>!id||!deviceList.some(d=>d.deviceId===id&&d.label))),row(heard,start,B('Stop listening',()=>{closeSounds();meter.textContent='Microphone is off.';progress.value=0;hold.textContent='Start listening when you are ready.';start.disabled=Boolean(checked);},'quiet')),E('div',{class:'meter'},E('label',{},'Pitch and held duration'),meter,progress,hold));
}
function matchPractice(){
  const answered=match.answers.length, q=match.questions[match.index];
  if(match.status!=='in_progress'&&!checked)return scoreDetails(toScore(match),true);
  const next=()=>{
    closeSounds();
    if(match.status==='completed'){checked=null;render();return;}
    match.index++;match.question_time=performance.now();resetResponse();render();
    $('#question-title')?.focus({preventScroll:true});
  };
  const parts=[
    E('div',{class:'match-head'},E('span',{class:'badge'},EXERCISES[match.exercise_id][0]),E('span',{class:'muted'},'Question '+(match.index+1)+' of '+match.questions.length)),
    E('progress',{class:'progress',value:answered,max:match.questions.length,'aria-label':'Match progress'}),
    E('h2',{id:'question-title',tabindex:-1},q.prompt)
  ];
  if(q.kind==='staff'){
    const beat=60/q.context.notation.bpm;
    const pulse=Array.from({length:4},()=>[[[84],.06],[[],beat-.06]]).flat();
    parts.push(renderStaff(q.context.notation,Boolean(checked),checked?.note_results),
      row(B('Hear 4 beats',()=>playQuestion(q,pulse)),B('Play excerpt',()=>playQuestion(q))),
      T('Enter pitches from left to right, with spaces between them. Read each stack from bottom to top. '+(q.context.octave_mode==='Names and octaves'?'Include each octave number.':'Use note names only.'),'inline-tip'));
  }
  if(q.kind==='fret'||q.kind==='positions'){
    parts.push(board(match.instrument,match.options.first,match.options.last,{target:q.context.position,interactive:q.kind==='positions',feedback:checked,expectedMap:q.kind==='positions'?new Set(q.expected.map(posKey)):undefined}));
    if(!match.instrument.fretted)parts.push(T('Guide lines mark semitone positions, not physical frets.','inline-tip'));
  }
  if(q.audio.length&&q.kind!=='voice'&&q.kind!=='staff')parts.push(row(B('Play audio',()=>playQuestion(q))));
  if(q.kind==='voice')parts.push(voiceControls(q));
  if(['choice','fret'].includes(q.kind))parts.push(E('div',{class:'choices actions'},...q.choices.map(c=>B(String(c),()=>submit(q,c),'secondary',{disabled:Boolean(checked)}))));
  if(['notes','staff','chord','fret'].includes(q.kind)){
    const inp=E('input',{id:'answer',type:'text',autocomplete:'off',autocapitalize:'off',spellcheck:'false',value:answerText,placeholder:q.kind==='staff'&&q.context.octave_mode==='Names and octaves'?'C4 F#4 Bb4':'C F# Bb',maxlength:200,disabled:Boolean(checked),oninput:e=>{answerText=e.target.value;}});
    const form=E('form',{class:'answer-form',onsubmit:e=>{e.preventDefault();submit(q,q.kind==='chord'?{notes:answerText,quality:answerQuality}:answerText);}},field('Your answer',inp));
    if(q.kind==='chord')form.append(field('Chord quality',select(answerQuality,[['','Choose a quality'],'major','minor','diminished'],v=>{answerQuality=v;})));
    form.append(E('button',{class:'button primary',type:'submit',disabled:Boolean(checked)},'Check answer'));
    parts.push(form);
  }
  if(q.kind==='positions')parts.push(row(B('Check selection',()=>submit(q,[...selected]),'primary',{disabled:Boolean(checked)}),E('span',{id:'selection-count',class:'muted'},selected.size+' selected')));
  const err=T('','error');err.id='answer-error';err.setAttribute('role','alert');parts.push(err);
  if(checked){
    parts.push(E('div',{id:'feedback',class:'feedback '+(checked.correct?'good':'bad'),tabindex:-1,role:'status'},E('strong',{},checked.correct?'Correct':'Not quite · '+String(expectedText(q))),T(q.explanation)));
  }
  parts.push(row(
    checked?B(match.status==='completed'?'View results':'Next question',next,'primary'):B('Show answer / skip',()=>currentRecord({correct:false,answer:'Skipped',skipped:true}),'quiet'),
    B('Save score',()=>saveScore(toScore(match)),'secondary',{disabled:!answered}),
    match.status==='in_progress'?B('End match',finishCurrent,'quiet'):null));
  return panel(...parts,exerciseTutorial(match.exercise_id));
}
function scoreDetails(score,current=false){
  const name=EXERCISES[score.exercise_id]?.[0]||score.exercise_id;
  const headingText=current?'Match results':'Answer review';
  const list=E('div',{class:'table-scroll',tabindex:0});
  const table=E('table',{},E('thead',{},E('tr',{},...['#','Prompt','Your answer','Expected','Result'].map(x=>E('th',{scope:'col'},x)))));
  const tbody=E('tbody');
  score.answers.forEach((a,i)=>{
    const title=typeof a.prompt==='string'?a.prompt:(typeof a.string_number==='number'?'String '+a.string_number+', position '+a.fret:'Question '+(i+1));
    const expect=typeof a.expected_answer==='string'?a.expected_answer:(Array.isArray(a.expected_notes)?a.expected_notes.join(' / '):'—');
    tbody.append(E('tr',{},E('td',{},String(i+1)),E('td',{},title),E('td',{translate:a.skipped||['intervals','diatonic_chords','scale_mapping','singing'].includes(score.exercise_id)?null:'no'},a.answer),E('td',{},expect),E('td',{},a.correct?'Correct':a.skipped?'Skipped':'Incorrect')));
  });
  table.append(tbody);list.append(table);
  const notation=score.answers.map((a,i)=>[a,i]).filter(([a])=>a.context?.notation);
  const staffReview=notation.length?E('div',{class:'panel'},E('h3',{},'Review a written excerpt'),...notation.map(([a,i])=>E('details',{},E('summary',{},'Excerpt '+(i+1)),renderStaff(a.context.notation,true,Array.isArray(a.note_results)?a.note_results:[])))):null;
  return panel(E('div',{class:'result-head'},E('div',{},E('span',{class:'badge'},name),E('h2',{},headingText)),E('strong',{},score.correct_count+' / '+score.total_answered+' correct · '+score.accuracy_percent+'%')),
    T(score.status==='completed'?'Completed match.':score.status==='in_progress'?'Snapshot of a match that was in progress.':'Partial match.','muted'),
    score.answers.length?list:T('No questions were answered.'),staffReview,
    row(B('Save score',()=>saveScore(score),'primary',{disabled:!score.total_answered}),current?B('New match',()=>{closeSounds();if(sessionDirty)workspaceDirty=true;sessionDirty=false;match=null;resetResponse();render();}):null));
}
function practice(){
  return [E('div',{class:'page-heading'},E('h1',{},'Exercises')),
    match?matchPractice():E('div',{class:'grid practice-setup'},exercisePicker(),matchSetup())];
}
function ref(){
  const toggles=E('div',{class:'tabs'},
    B('Fretboards',()=>{referenceMode='fretboards';render();},'secondary tab',{'aria-pressed':String(referenceMode==='fretboards')}),
    B('Theory guide',()=>{referenceMode='theory';render();},'secondary tab',{'aria-pressed':String(referenceMode==='theory')}));
  let body;
  if(referenceMode==='theory'){
    body=panel(E('h2',{},'Theory guide'),...Object.entries(TOPICS).map(([topic,paragraphs],i)=>E('details',{open:i===0},E('summary',{},topic),...paragraphs.map(p=>T(p)),i===0?renderStaff(example,true):null)));
  }else{
    const instrument=getInstrument(refConfig.instrument), highlighted=refConfig.highlight?new Set(scaleNotes(refConfig.key,refConfig.scale).map(pitchClass)):null;
    body=panel(E('h2',{translate:builtinName(instrument.id)?null:'no'},instrument.name),fields(
      field('Instrument',select(refConfig.instrument,instruments.map(i=>[i.id,i.name]),id=>{refConfig.instrument=id;refConfig.last=getInstrument(id).fret_count;render();},builtinName)),
      field('Note labels',select(refConfig.spelling,[['sharps','Sharps'],['flats','Flats']],v=>{refConfig.spelling=v;render();})),
      field(instrument.fretted?'Last fret':'Last semitone',select(Math.min(refConfig.last,instrument.fret_count),Array.from({length:instrument.fret_count+1},(_,i)=>String(i)),v=>{refConfig.last=+v;render();})),
      field('Highlight a scale',select(refConfig.highlight?'yes':'no',[['no','Off'],['yes','On']],v=>{refConfig.highlight=v==='yes';render();})),
      refConfig.highlight?field('Key',select(refConfig.key,KEYS,v=>{refConfig.key=v;render();})):null,
      refConfig.highlight?field('Scale',select(refConfig.scale,Object.keys(SCALES),v=>{refConfig.scale=v;render();})):null),
      board(instrument,0,Math.min(refConfig.last,instrument.fret_count),{all:true,spelling:refConfig.spelling,highlight:highlighted,tonic:pitchClass(refConfig.key)}),
      T(refConfig.highlight?'Blue shows tonic positions, and green shows other scale notes.':instrument.fretted?'Open strings appear on the left.':'Lines are semitone guides, not physical violin frets.','inline-tip'));
  }
  return [heading('MUSIC REFERENCE','Reference','Browse instrument notes and a practical guide to the ideas used in your matches.'),toggles,body];
}
function history(){
  const fmt=value=>{let d=new Date(value);return value&&Number.isFinite(d.valueOf())?E('time',{datetime:d.toISOString(),'data-date-format':'dateTime'},d.toLocaleString()):'Date unavailable';};
  const ordered=[...scores.values()].reverse();
  return [heading('YOUR PROGRESS','Scores','Review matches from this tab or open JSON files from desktop Tusic. No score is written unless you ask.'),
    ordered.length?panel(...ordered.map(score=>E('details',{},E('summary',{},E('span',{},EXERCISES[score.exercise_id]?.[0]||score.exercise_id),' · '+score.correct_count+'/'+score.total_answered+' · ',fmt(score.ended_at??score.started_at)),scoreDetails(score)))):
      panel(E('h2',{},'No scores yet.'),T('Finish a match to review it here, or import an existing Tusic score.'),B('Open JSON',()=>$('#open-file').click()))];
}
function settingsView(){
  return [heading('PREFERENCES','Settings','Manage note labels, instruments and workspace files. Preferences are only saved with an explicit export.'),
    panel(E('h2',{},'Note names'),field('Fretboard and answer labels',select(settings.spelling,[['sharps','Sharps'],['flats','Flats']],v=>{settings.spelling=v;refConfig.spelling=v;workspaceDirty=true;updateWorkspace();}))),
    panel(E('h2',{},'Instruments'),T('Built-in tuning is provided for guitar, violin, and Brazilian cavaquinho. Open a desktop Tusic instrument JSON to add a custom tuning.'),E('ul',{},...instruments.map(i=>E('li',{},E('span',{translate:builtinName(i.id)?null:'no'},i.name),' · '+i.tuning.join(' ')))),B('Open instrument JSON',()=>$('#open-file').click())),
    panel(E('h2',{},'Workspace file'),T('Export one JSON file for all scores, custom instruments and your spelling preference. Open that file later, or open individual Tusic score, settings or instrument files. Plusic never accesses a desktop folder directly.'),row(B('Open JSON',()=>$('#open-file').click()),B('Export workspace',exportWorkspace,'primary',{disabled:!canExport()})))];
}
function disclaimer(){
  return [panel(E('h1',{},'Disclaimer'),T('Plusic was vibe-coded using AI-generated code. It was built to support development productivity and organization by keeping music exercises, reference material, and practice scores in one place.'))];
}
function render(){
  $('#crumb').textContent=title[view];
  for(const b of $$('[data-view]'))if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  section.replaceChildren(...({practice,reference:ref,history,settings:settingsView,disclaimer}[view]()));
  updateWorkspace();
}
function exportWorkspace(){
  if(!canExport())return;
  const exported=new Map(scores);
  if(match?.answers.length)exported.set(match.id,toScore(match));
  downloadJSON(snapshot(exported,instruments,settings),'plusic-workspace-'+new Date().toISOString().slice(0,10)+'.json');
  workspaceDirty=false;sessionDirty=false;
  fileStatus='Workspace downloaded. Open the exported JSON to restore it later.';
  notify('Workspace downloaded as a JSON file.');
  updateWorkspace();
}
async function openFiles(fileList){
  const messages=[];
  for(const file of fileList){
    try{
      if(file.size>20*1024*1024)throw new Error('This file exceeds the 20 MB limit.');
      const data=importJSON(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
      if(data.kind==='workspace'){
        if((workspaceDirty||sessionDirty||match?.status==='in_progress')&&!window.confirm(translate('Open this workspace and replace the one in this tab? Export your current changes first if you want to keep them.')))continue;
        closeSounds();match=null;resetResponse();
        instruments=[...BUILTINS,...data.instruments];scores=new Map(data.scores.map(score=>[score.id,score]));
        settings.spelling=data.spelling;refConfig.spelling=data.spelling;
        for(const cfg of [config,refConfig]){cfg.instrument=getInstrument(cfg.instrument).id;cfg.last=Math.min(cfg.last,getInstrument(cfg.instrument).fret_count);}
        config.first=Math.min(config.first,config.last);
        workspaceDirty=false;sessionDirty=false;
        fileStatus='Opened workspace '+file.name+'. Changes require a new export.';
        messages.push('Opened workspace: '+file.name+'.');
      }else if(data.kind==='score'){
        if(scores.has(data.score.id))messages.push('Already open: '+file.name+'.');
        else {scores.set(data.score.id,data.score);workspaceDirty=true;messages.push('Opened score: '+file.name+'.');}
      }else if(data.kind==='instrument'){
        if(instruments.some(i=>i.id===data.instrument.id))throw new Error('This instrument ID is already available.');
        if(instruments.length>=BUILTINS.length+100)throw new Error('Plusic supports up to 100 custom instruments in one workspace.');
        instruments.push(data.instrument);workspaceDirty=true;messages.push('Added instrument: '+data.instrument.name+'.');
      }else{
        settings.spelling=data.spelling;refConfig.spelling=data.spelling;workspaceDirty=true;
        messages.push('Opened spelling preference from '+file.name+'.');
      }
    }catch(error){messages.push(E('span',{},E('span',{translate:'no'},file.name),': ',E('span',{},error instanceof SyntaxError?'This file is not valid JSON.':error.message)));}
  }
  const notice=$('#notice');
  notice.replaceChildren(...messages.map(message=>E('span',{},message,' ')));
  notice.hidden=!messages.length;
  render();
}
$$('[data-view]').forEach(button=>button.addEventListener('click',()=>go(button.dataset.view)));
$$('[data-open]').forEach(button=>button.addEventListener('click',()=>$('#open-file').click()));
$$('[data-export]').forEach(button=>button.addEventListener('click',exportWorkspace));
$('#open-file').addEventListener('change',e=>{
  const list=[...e.target.files];e.target.value='';if(list.length)openFiles(list);
});
sidebarToggle.addEventListener('click',()=>setSidebar(!sidebar.classList.contains('open')));
document.addEventListener('click',event=>{
  if(sidebar.classList.contains('open')&&!sidebar.contains(event.target)&&!sidebarToggle.contains(event.target))
    setSidebar(false,sidebar.contains(document.activeElement));
});
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.key!=='Escape'||!sidebar.classList.contains('open'))return;
  event.preventDefault();
  setSidebar(false,true);
});
compactSidebar.addEventListener('change',()=>setSidebar(false));
window.addEventListener('pagehide',closeSounds);
document.addEventListener('visibilitychange',()=>{if(document.hidden)momentaryStop();});
if(window.parent!==window){
  const origin=location.origin;
  window.addEventListener('message',event=>{
    if(event.origin!==origin||event.source!==window.parent)return;
    if(event.data?.type==='plusic:focus')$('#main').focus({preventScroll:true});
    if(event.data?.type==='plusic:deactivate'){setSidebar(false);momentaryStop();}
  });
  $$('[data-home]').forEach(link=>link.addEventListener('click',event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();momentaryStop();
    window.parent.postMessage({type:'plusic:home'},origin);
  }));
}
render();
if(window.parent!==window)window.parent.postMessage({type:'plusic:ready'},location.origin);
