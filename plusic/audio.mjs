import {frequency,midiName} from './core.mjs';

let context;
let output=[];
export function stopSound(){
  for(const node of output)try{node.stop();}catch{}
  output=[];
}
export async function audioContext(){
  if(!context){
    const Type=window.AudioContext||window.webkitAudioContext;
    if(!Type)throw new Error('This browser does not support Web Audio.');
    context=new Type();
  }
  if(context.state==='suspended')await context.resume();
  return context;
}
export async function play(events, stillCurrent=()=>true){
  const ctx=await audioContext();
  if(!stillCurrent())return;
  stopSound();
  let t=ctx.currentTime+.035;
  for(const [notes,duration] of events){
    for(const note of notes){
      const envelope=ctx.createGain(), f=frequency(note);
      envelope.gain.setValueAtTime(0,t);
      envelope.gain.linearRampToValueAtTime(.18/Math.max(notes.length,1),t+.02);
      envelope.gain.setValueAtTime(.18/Math.max(notes.length,1),t+duration-.02);
      envelope.gain.linearRampToValueAtTime(0,t+duration);
      envelope.connect(ctx.destination);
      const tone=ctx.createOscillator();tone.type='sine';tone.frequency.value=f;
      const harmonic=ctx.createOscillator();harmonic.frequency.value=f*2;
      const overtone=ctx.createGain();overtone.gain.value=.15;harmonic.connect(overtone);overtone.connect(envelope);
      tone.connect(envelope);
      tone.start(t);harmonic.start(t);tone.stop(t+duration);harmonic.stop(t+duration);
      tone.onended=()=>{tone.disconnect();harmonic.disconnect();overtone.disconnect();envelope.disconnect();};
      output.push(tone,harmonic);
    }
    t+=duration;
  }
}
export function detectPitch(samples,rate,min=60,max=1200){
  const n=samples.length;
  if(!n||!Number.isFinite(rate)||rate<=0)return {reason:'Waiting for audio',hz:null,confidence:0};
  let mean=0, clipped=0;
  for(const x of samples){if(!Number.isFinite(x))return {reason:'Waiting for audio',hz:null,confidence:0};mean+=x;if(Math.abs(x)>=.98)clipped++;}
  mean/=n;
  let power=0;
  for(const x of samples)power+=(x-mean)**2;
  const rms=Math.sqrt(power/n);
  if(rms<.005)return {reason:'Too quiet. Sing closer to the microphone.',hz:null,confidence:0,rms};
  if(clipped/n>.03)return {reason:'Audio is clipping. Reduce the microphone gain.',hz:null,confidence:0,rms};
  const lo=Math.max(2,Math.floor(rate/max)), hi=Math.min(Math.ceil(rate/min),Math.floor(n/2)-1);
  if(hi<=lo+2)return {reason:'Waiting for more audio',hz:null,confidence:0,rms};
  const norm=new Float64Array(hi+1), limit=n-hi;
  norm[0]=1;
  let cumulative=0, found=0;
  for(let lag=1;lag<=hi;lag++){
    let diff=0;
    for(let i=0;i<limit;i++){const delta=samples[i]-samples[i+lag];diff+=delta*delta;}
    cumulative+=diff;
    norm[lag]=diff*lag/Math.max(cumulative,1e-12);
    if(lag>lo&&norm[lag-1]<.12&&norm[lag]>=norm[lag-1]){found=lag-1;break;}
  }
  if(!found)return {reason:'No steady pitch. Sing one sustained note.',hz:null,confidence:0,rms};
  const confidence=1-norm[found];
  const prev=norm[found-1], mid=norm[found], next=norm[found+1];
  const d=prev-2*mid+next;
  const adjustment=Math.abs(d)>1e-12?Math.max(-1,Math.min(1,.5*(prev-next)/d)):0;
  const hz=rate/(found+adjustment);
  if(hz<min||hz>max||confidence<.85)return {reason:'No reliable vocal pitch',hz:null,confidence,rms};
  return {hz,confidence,rms,reason:''};
}
export class PitchHold{
  constructor(midi,tolerance,required){this.midi=midi;this.tolerance=tolerance;this.required=required;this.held=0;this.hz=null;this.best=null;this.cents=null;}
  update(reading,seconds){
    if(!reading.hz||reading.confidence<.85||seconds<=0||seconds>.25){this.cents=null;this.held=0;return false;}
    this.hz=reading.hz;this.cents=1200*Math.log2(reading.hz/frequency(this.midi));
    if(this.best===null||Math.abs(this.cents)<Math.abs(this.best))this.best=this.cents;
    this.held=Math.abs(this.cents)<=this.tolerance?this.held+Math.min(.10,seconds):0;
    return this.held+1e-9>=this.required;
  }
  summary(){
    const r=(v,n)=>v===null?null:Number(v.toFixed(n));
    return {target_midi:this.midi,target_hz:r(frequency(this.midi),3),tolerance_cents:this.tolerance,required_hold_seconds:this.required,held_seconds:r(this.held,3),last_detected_hz:r(this.hz,3),best_cents_error:r(this.best,2)};
  }
}
export const heardNote=hz=>midiName(Math.round(69+12*Math.log2(hz/440)));
