import {KEYS,SCALES,INTERVALS,spelledAbove,scaleNotes,triad,makeExcerpt} from './core.mjs';
const lines={
  'Reading sheet music':[
    'Read written pitches from left to right. Each staff line or space advances one letter, not necessarily one semitone. The clef fixes the letters and octaves.',
    'From bottom to top: treble lines E4 G4 B4 D5 F5; bass lines G2 B2 D3 F3 A3; alto lines F3 A3 C4 E4 G4. The spaces each lie between adjacent lines.',
    'Ledger lines extend the staff. Key signatures affect all octaves of their letter. Within one measure, a written accidental applies to the same letter and octave until cancelled or the barline.',
    'Read a chord from its lowest note upward. Tap one beat per quarter note at the displayed tempo. A half note lasts two beats and an eighth note lasts half a beat. Plusic grades the written pitches you enter.'
  ],
  'Notes and pitch':[
    'The letters A B C D E F G repeat in each octave. An octave doubles frequency, and there are 12 semitones per octave in equal temperament. E to F and B to C are natural semitone steps.',
    'A sharp raises a note by a semitone; a flat lowers it. F# and Gb sound alike in equal temperament but spell different letters. Use the musical spelling required by the key for written exercises.'
  ],
  'Reading fretboards':[
    'String 1 is the highest/thinnest string at the top of the diagram. The tuning on the left gives each open string at position 0. Each successive position rises one semitone.',
    'Violin guide lines mark semitone positions, not physical frets. Compare scale patterns in different keys: tonic positions are shown separately from other scale tones.'
  ],
  'Intervals':[
    'Count letter names inclusively to get the interval number; then count semitones to get its quality. C to E and C to Eb are both thirds, but E is a major third (4 semitones) and Eb is a minor third (3).',
    ...Object.entries(INTERVALS).map(([name,[letters,distance]])=>name+': '+distance+' semitones; C → '+spelledAbove('C',letters,distance)+'.')
  ],
  'Scales':[
    'A scale is an ordered pitch collection based on a tonic. Major uses whole–whole–half–whole–whole–whole–half steps. A seven-note scale normally uses each of the seven letters once.',
    ...Object.entries(SCALES).map(([kind,[offsets]])=>{const root=kind.toLowerCase().includes('minor')?'A':'C';return kind+': '+scaleNotes(root,kind).join(' · ')+'; offsets '+offsets.join(', ')+'.';})
  ],
  'Scale degrees':[
    'Count from the tonic, which is degree 1. In G major: G(1), A(2), B(3), C(4), D(5), E(6), F#(7). Try sustaining the tonic in your head as you hear the other degrees.',
    'Major and natural minor share a numbered structure, but degrees 3, 6 and 7 have different pitches. The fourth and fifth still lie five and seven semitones above the tonic.'
  ],
  'Triads and harmony':[
    'Start on a scale degree, skip the next note, take the following note, then repeat. The three notes are the root, third, and fifth. A major triad has offsets 0, 4, 7; minor 0, 3, 7; diminished 0, 3, 6.',
    ...['Major','Natural minor'].flatMap(kind=>{const root=kind==='Major'?'C':'A';return ['♪ '+root+' '+kind.toLowerCase(),...Array.from({length:7},(_,i)=>{const [notes,quality,roman]=triad(root,kind,i+1);return roman+' · '+notes.join(' ')+' ('+quality+')';})];})
  ],
  'Ear training':[
    'The example sound gives you a tonic triad, the tonic note by itself, and then a target note. Hum the tonic quietly and hear where the target sits in the scale.',
    'Start by finding degree 1, then listen for the distinct pull of degree 7 toward the tonic. Replay whenever you need to check, and choose the degree of only the last note.'
  ],
  'Singing in tune':[
    'A cent is 1/100 of a semitone. Positive cents mean sharp; negative cents mean flat. Use headphones and a quiet room, choose a comfortable range, and sustain a steady vowel.',
    'Match the octave shown, too. The meter measures pitch, not your singing quality. Pause if your voice feels strained. Microphone samples are handled only in memory and are never recorded or transmitted.'
  ]
};
export const TOPICS=lines;
export const example=makeExcerpt('Treble',[30,31,32,33].map(diatonic=>({diatonic,alteration:0})),KEYS[0]);
export const chordReadingExample={
  ...makeExcerpt('Treble',[28,30,32,29].map(diatonic=>({diatonic,alteration:0}))),
  groups:[{size:3,beats:2},{size:1,beats:1}],duration:'variable',bpm:60
};

export const tutorials={
  fretboard_notes:{
    steps:['Choose your instrument and start with positions 0–3. Find the string with the question mark and read its open pitch on the left.',
      'Count up one semitone for each position. On a standard guitar, the high E string goes E, F, F♯, G. At fret 3, choose G or type G.',
      'Say the note before checking it on your instrument. When you can recall these positions directly, extend the range by two frets.'],
    links:[['Fretboard note identification · musictheory.net','https://www.musictheory.net/exercises/fretboard']]
  },
  scale_mapping:{
    steps:['Start with C major and positions 0–3. Write the scale letters on paper and find the tonic on each string in the selected region.',
      'On the high E string of a standard guitar, select open E, fret 1 (F) and fret 3 (G). Leave fret 2 (F♯) clear. Repeat on every string, then choose Check selection.',
      'Compare missed positions with your scale list. Repeat the same region in G major and listen to what changes when F becomes F♯.'],
    links:[['Fretboard scale identification · musictheory.net','https://www.musictheory.net/exercises/fretboard-scale']]
  },
  sheet_reading:{
    steps:['Start at Beginner with one clef and Staff notes. Find the bottom line of the treble staff (E4), then move one letter for each line or space. In Names and octaves mode, enter E4 F4 G4 for an ascending line–space–line starting there.',
      'Read each numbered position from left to right. Read a stack from its lowest pitch upward. For a C-major triad followed by a single D, type C E G D in Names only mode.',
      'Use Hear 4 beats to establish the quarter-note pulse. Count two beats for an open half note, one for a filled quarter note, and half a beat for a flagged eighth note. Play or clap the rhythm, then check it with Play excerpt. Raise the tempo once you can keep the pulse.'],
    links:[['Staff, clefs and ledger lines · musictheory.net','https://www.musictheory.net/lessons/10'],['Note duration · musictheory.net','https://www.musictheory.net/lessons/11']]
  },
  intervals:{
    steps:['Choose a fixed starting note and Basic intervals. In Identify mode, count letter names inclusively to find the interval number.',
      'C to E♭ spans C, D, E, so it is a third. Its three semitones make it a minor third. Choose Minor third. In Build mode, type Eb for a minor third above C.',
      'Sing or play each pair before using Play audio. Alternate major and minor thirds from the same root, then switch the starting note to Random.'],
    links:[['Writing intervals · musictheory.net','https://www.musictheory.net/lessons/32']]
  },
  scales:{
    steps:['Choose Major and one key. Write the seven letter names upward from the tonic, then apply the whole–whole–half–whole–whole–whole–half step pattern.',
      'For G major, the last step back to G must be a semitone. Raise F to F♯ and type G A B C D E F#.',
      'Play the scale slowly and say each letter. Try the same tonic in natural minor and listen to degrees 3, 6 and 7.'],
    links:[['Building the major scale · musictheory.net','https://www.musictheory.net/lessons/21']]
  },
  scale_degrees:{
    steps:['Choose a fixed key and Identify mode. Write the scale and number it from 1 at the tonic through 7.',
      'In G major, count G (1), A (2), B (3). Choose 3 when the prompt asks about B. In Build mode, type B when asked for degree 3.',
      'Sing the tonic before each answer. Switch keys and find the same degree again to learn its relationship to the tonic.'],
    links:[['Scale degrees · musictheory.net','https://www.musictheory.net/lessons/23']]
  },
  diatonic_chords:{
    steps:['Choose C major and write its notes in a circle. Start at the requested degree and take alternate notes to build a root, third and fifth.',
      'Degree 2 starts on D. Skipping E and G gives D F A. Type D F A and select minor because the third is three semitones above D and the fifth is seven.',
      'Play each triad as a block, then sing its notes separately. Try degree 7 and compare its fifth with the fifth of the degree-2 chord.'],
    links:[['Diatonic triads · musictheory.net','https://www.musictheory.net/lessons/43']]
  },
  ear_training:{
    steps:['Start in C major. Press Play audio. Listen for the tonic chord, then the tonic alone, then the target.',
      'Hum the tonic. If the target fits the end of C–D–E, it sits on degree 3. Choose 3. Replay and sing the path back to C to check your hearing.',
      'Repeat in another major key, then in natural minor. Listen for how degree 3 changes against the tonic.'],
    links:[['Hearing pitches relative to the tonic · Foundations of Aural Skills','https://uen.pressbooks.pub/auralskills/chapter/transcribing-pitches/']]
  },
  singing:{
    steps:['Choose a comfortable low and high note. Use headphones and press Hear reference. Imagine the sound, then hum it back before turning on the microphone.',
      'Press Start listening and sustain the named pitch in its written octave. For A3, aim for A3 near zero cents on the meter. Ease downward for a sharp reading and upward for a flat one.',
      'Keep the note inside the tolerance for the full hold time. Begin with a short hold and a narrow range, then lengthen the hold as your pitch steadies.'],
    links:[['Matching pitch and tuning · Foundations of Aural Skills','https://uen.pressbooks.pub/auralskills/chapter/matching-pitch-and-tuning/']]
  }
};
