const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const masterVolumeControl = document.getElementById("masterVolume");
const octDownBtn = document.getElementById("octDown");
const octUpBtn = document.getElementById("octUp");
const octDisplay = document.getElementById("octDisplay");
const numHarmonicsControl = document.getElementById("numHarmonics");
const harmonicsContainer = document.getElementById("harmonicsContainer");
const presetSelect = document.getElementById("presetSelect");

const keyboardKeys = document.querySelectorAll(".key");

let octave = 4;

const baseFreq = {
  C: 261.63, "C#": 277.18, D: 293.66, "D#": 311.13,
  E: 329.63, F: 349.23, "F#": 369.99, G: 392.0,
  "G#": 415.3, A: 440.0, "A#": 466.16, B: 493.88, C2: 523.25
};

let harmonics = [];

const lfoFrequency = 5; 
const lfoAmount = 5; 

function createHarmonicControls(num) {
  harmonicsContainer.innerHTML = "";
  harmonics = [];
  for (let i = 1; i <= num; i++) {
    const div = document.createElement("div");
    div.classList.add("harmonic");
    div.innerHTML = `
      <label>
        <input type="checkbox" class="harmonic-checkbox" data-index="${i-1}" checked/>
        Armónico ${i} (x${i})
      </label>
      <input type="range" min="0" max="1" step="0.01" value="${i===1?1:0}" class="volume-fader" data-index="${i-1}"/>
      <select class="wave-select" data-index="${i-1}">
        <option value="sine">Sine</option>
        <option value="square">Square</option>
        <option value="sawtooth">Sawtooth</option>
        <option value="triangle">Triangle</option>
      </select>
    `;
    harmonicsContainer.appendChild(div);
    harmonics.push({ gain: i===1?1:0, wave: "sine", active: true });
  }
}

function updateOctaveDisplay() { octDisplay.textContent = octave; }
function getFreq(note) { return baseFreq[note] * Math.pow(2, octave-4); }

function playNote(note, keyElem) {
  const baseFrequency = getFreq(note);
  const now = audioCtx.currentTime;
  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(masterVolumeControl.value, now);
  masterGain.connect(audioCtx.destination);

  harmonics.forEach((harmonic, i) => {
    if (!harmonic.active || harmonic.gain <= 0) return;

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = harmonic.wave;
    osc.frequency.setValueAtTime(baseFrequency*(i+1), now);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(harmonic.gain*masterVolumeControl.value, now+0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now+1);

    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.value = lfoFrequency;
    lfoGain.gain.value = lfoAmount;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(now); lfo.stop(now+1);

    osc.connect(gainNode);
    gainNode.connect(masterGain);
    osc.start(now); osc.stop(now+1);
  });

  keyElem.classList.add("playing");
  setTimeout(()=>keyElem.classList.remove("playing"), 150);
}

// Event listeners
harmonicsContainer.addEventListener("input", e=>{
  if(e.target.classList.contains("volume-fader")) {
    harmonics[+e.target.dataset.index].gain = parseFloat(e.target.value);
  }
});

harmonicsContainer.addEventListener("change", e=>{
  const index = +e.target.dataset.index;
  if(e.target.classList.contains("wave-select")) harmonics[index].wave = e.target.value;
  if(e.target.classList.contains("harmonic-checkbox")) harmonics[index].active = e.target.checked;
});

numHarmonicsControl.addEventListener("input", e=>createHarmonicControls(+e.target.value));

const presets = {
  default: [
    { gain:1,wave:"sine",active:true },
    { gain:0.3,wave:"sine",active:true },
    { gain:0.2,wave:"sine",active:true },
    { gain:0,wave:"sine",active:false },
    { gain:0,wave:"sine",active:false },
    { gain:0,wave:"sine",active:false },
  ],
  campana: [
    { gain:1,wave:"sine",active:true },
    { gain:0.7,wave:"triangle",active:true },
    { gain:0.5,wave:"sine",active:true },
    { gain:0.3,wave:"triangle",active:true },
    { gain:0.2,wave:"sine",active:true },
    { gain:0,wave:"sine",active:false },
  ],
  organo: [
    { gain:1,wave:"square",active:true },
    { gain:0.6,wave:"square",active:true },
    { gain:0.4,wave:"square",active:true },
    { gain:0.2,wave:"square",active:true },
    { gain:0,wave:"square",active:false },
    { gain:0,wave:"square",active:false },
  ],
  flauta: [
    { gain:1,wave:"sine",active:true },
    { gain:0.1,wave:"sine",active:true },
    { gain:0.05,wave:"sine",active:true },
    { gain:0,wave:"sine",active:false },
    { gain:0,wave:"sine",active:false },
    { gain:0,wave:"sine",active:false },
  ]
};

presetSelect.addEventListener("change", e=>{
  const preset = presets[e.target.value]; if(!preset) return;
  numHarmonicsControl.value = preset.length;
  createHarmonicControls(preset.length);
  setTimeout(()=>{
    preset.forEach((h,i)=>{
      harmonics[i].gain=h.gain;
      harmonics[i].wave=h.wave;
      harmonics[i].active=h.active;

      const volSlider = harmonicsContainer.querySelector(`input.volume-fader[data-index="${i}"]`);
      const waveSelect = harmonicsContainer.querySelector(`select.wave-select[data-index="${i}"]`);
      const checkbox = harmonicsContainer.querySelector(`input.harmonic-checkbox[data-index="${i}"]`);
      if(volSlider) volSlider.value=h.gain;
      if(waveSelect) waveSelect.value=h.wave;
      if(checkbox) checkbox.checked=h.active;
    });
  },10);
});

createHarmonicControls(3);
updateOctaveDisplay();

octUpBtn.addEventListener("click", ()=>{
  if(octave<7){ octave++; updateOctaveDisplay(); }
});
octDownBtn.addEventListener("click", ()=>{
  if(octave>1){ octave--; updateOctaveDisplay(); }
});

// Piano click
keyboardKeys.forEach(key=>{
  key.addEventListener("click", ()=>playNote(key.dataset.note,key));
});

// Teclado físico
const keyMap = {
  a:"C", w:"C#", s:"D", e:"D#", d:"E",
  f:"F", t:"F#", g:"G", y:"G#", h:"A",
  u:"A#", j:"B", k:"C2"
};

document.addEventListener("keydown", e=>{
  const key = e.key.toLowerCase();
  if(!keyMap[key]||e.repeat) return;
  const note = keyMap[key];
  const elem = document.querySelector(`.key[data-note="${note}"]`);
  if(elem) playNote(note,elem);
});
