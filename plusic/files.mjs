import {validateInstrument,BUILTINS} from './core.mjs';

export function validateScore(x){
  if(!x||x.schema_version!==1||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(x.id)||typeof x.exercise_id!=='string'||!x.exercise_id||x.exercise_id.length>100||
    !['in_progress','completed','abandoned'].includes(x.status)|| !Array.isArray(x.answers)||x.answers.length>500||
    !Number.isInteger(x.requested_questions)||x.requested_questions<1||x.requested_questions>500||x.answers.length>x.requested_questions||
    x.answers.some(a=>!a||typeof a!=='object'||typeof a.correct!=='boolean'||typeof a.answer!=='string')||
    (x.status==='completed'&&x.answers.length!==x.requested_questions))throw new Error('Invalid Tusic or Plusic score (schema version 1).');
  return {...x,total_answered:x.answers.length,correct_count:x.answers.filter(a=>a.correct).length,accuracy_percent:x.answers.length?Number((100*x.answers.filter(a=>a.correct).length/x.answers.length).toFixed(1)):0};
}
const spelling=s=>s==='flats'?'flats':'sharps';
export function importJSON(x){
  if(!x||typeof x!=='object'||Array.isArray(x))throw new Error('Choose a Plusic workspace or a Tusic JSON file.');
  if(x.format==='plusic-workspace'){
    if(x.schema_version!==1||!Array.isArray(x.scores)||!Array.isArray(x.instruments)||x.scores.length>3000||x.instruments.length>100)
      throw new Error('Unsupported Plusic workspace format.');
    const instruments=x.instruments.map(validateInstrument), scores=x.scores.map(validateScore), ids=new Set(BUILTINS.map(i=>i.id));
    for(const i of instruments){if(ids.has(i.id))throw new Error('Duplicate instrument definition: '+i.id);ids.add(i.id);}
    if(new Set(scores.map(s=>s.id)).size!==scores.length)throw new Error('Workspace contains duplicate scores.');
    return {kind:'workspace',instruments,scores,spelling:spelling(x.settings?.spelling)};
  }
  if(Object.hasOwn(x,'exercise_id'))return {kind:'score',score:validateScore(x)};
  if(Object.hasOwn(x,'tuning'))return {kind:'instrument',instrument:validateInstrument(x)};
  if(x.schema_version===1&&['sharps','flats'].includes(x.spelling))return {kind:'settings',spelling:x.spelling};
  throw new Error('Unrecognized JSON. Open a Plusic workspace, Tusic score/settings file, or instrument definition.');
}
export function snapshot(scores,instruments,settings){
  return {format:'plusic-workspace',schema_version:1,scores:[...scores.values()],instruments:instruments.filter(i=>!BUILTINS.some(b=>b.id===i.id)),settings:{spelling:spelling(settings.spelling)}};
}
export function downloadJSON(value,name){
  const blob=new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),8000);
}
