// ── Strudel Tap Helper ──
// Modes: Tap Record (capture spacebar rhythm) & Step Sequencer (toggle grid)

// ── State ──

// Synth Lab parameter definitions: { key, default, fn (strudel method name) }
const SYNTH_PARAMS = {
  attack:        { def: 0.001, fn: 'attack' },
  decay:         { def: 0.1,   fn: 'decay' },
  sustain:       { def: 0.5,   fn: 'sustain' },
  release:       { def: 0.1,   fn: 'release' },
  lpf:           { def: 20000, fn: 'lpf' },
  lpq:           { def: 1,     fn: 'lpq' },
  hpf:           { def: 0,     fn: 'hpf' },
  delay:         { def: 0,     fn: 'delay' },
  delaytime:     { def: 0.125, fn: 'delaytime' },
  delayfeedback: { def: 0.3,   fn: 'delayfeedback' },
  room:          { def: 0,     fn: 'room' },
  roomsize:      { def: 2,     fn: 'roomsize' },
  distort:       { def: 0,     fn: 'distort' },
  fm:            { def: 0,     fn: 'fm' },
  fmh:           { def: 1,     fn: 'fmh' },
  gain:          { def: 0.8,   fn: 'gain' },
  pan:           { def: 0.5,   fn: 'pan' },
};

// Piano Roll constants
const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

const SCALE_INTERVALS = {
  chromatic:        [0,1,2,3,4,5,6,7,8,9,10,11],
  major:            [0,2,4,5,7,9,11],
  minor:            [0,2,3,5,7,8,10],
  pentatonic_major: [0,2,4,7,9],
  pentatonic_minor: [0,3,5,7,10],
  blues:            [0,3,5,6,7,10],
};

const CHORD_TYPES = {
  'Major':  [0, 4, 7],
  'Minor':  [0, 3, 7],
  'Dim':    [0, 3, 6],
  'Aug':    [0, 4, 8],
  'Sus2':   [0, 2, 7],
  'Sus4':   [0, 5, 7],
  'Maj7':   [0, 4, 7, 11],
  'Min7':   [0, 3, 7, 10],
  'Dom7':   [0, 4, 7, 10],
};

function getDefaultSynthValues() {
  const vals = {};
  for (const [key, p] of Object.entries(SYNTH_PARAMS)) vals[key] = p.def;
  return vals;
}

// ── Presets (persisted to localStorage) ──

function loadPresetsFromStorage() {
  try {
    const raw = localStorage.getItem('strudel_presets');
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function persistPresets() {
  localStorage.setItem('strudel_presets', JSON.stringify(state.presets));
}

function loadPianoPatternsFromStorage() {
  try {
    const raw = localStorage.getItem('strudel_piano_patterns');
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function persistPianoPatterns() {
  localStorage.setItem('strudel_piano_patterns', JSON.stringify(state.pianoPatterns));
}

function loadSeqPatternsFromStorage() {
  try {
    const raw = localStorage.getItem('strudel_seq_patterns');
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function persistSeqPatterns() {
  localStorage.setItem('strudel_seq_patterns', JSON.stringify(state.seqPatterns));
}

const state = {
  mode: 'tap', // 'tap' | 'seq' | 'synth' | 'piano'
  presets: loadPresetsFromStorage(),
  pianoPatterns: loadPianoPatternsFromStorage(),
  seqPatterns: loadSeqPatternsFromStorage(),
  // Tap recording
  tapRecording: false,
  tapTimes: [],       // timestamps of taps (ms)
  tapGrid: [],        // boolean array of quantized hits
  tapStartTime: null,
  // Step sequencer
  seqTracks: [],      // [{sound, steps: boolean[]}]
  seqPlaying: false,
  seqPlayhead: -1,
  seqInterval: null,
  // Synth lab
  synth: {
    notePattern: 'c3 e3 g3 c4',
    oscType: 'sawtooth',
    bpm: 120,
    params: getDefaultSynthValues(),
  },
  // Piano roll
  piano: {
    grid: [],        // 2D: grid[rowIndex][colIndex] = boolean
    key: 'C',
    scale: 'chromatic',
    octaveStart: 3,
    octaveRange: 2,
    steps: 16,
    bpm: 120,
    oscType: 'triangle',
    noteNames: [],   // computed list of note names (highest first)
  },
  // Playback
  strudelReady: false,
  playing: false,
};

// ── DOM refs ──

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const modeButtons = $$('.mode-btn');
const tapPanel = $('#tap-mode');
const seqPanel = $('#seq-mode');
const synthPanel = $('#synth-mode');
const tapArea = $('#tap-area');
const tapStatus = $('#tap-status');
const tapGridEl = $('#tap-grid');
const tapCountEl = $('#tap-count span');
const tapBpmInput = $('#tap-bpm');
const tapStepsSelect = $('#tap-steps');
const tapSoundSelect = $('#tap-sound');
const tapRecordBtn = $('#tap-record-btn');
const tapStopBtn = $('#tap-stop-btn');
const tapClearBtn = $('#tap-clear-btn');
const seqTracksEl = $('#seq-tracks');
const seqBpmInput = $('#seq-bpm');
const seqStepsSelect = $('#seq-steps');
const seqAddTrackBtn = $('#seq-add-track');
const seqClearBtn = $('#seq-clear-btn');
const seqPatternNameInput = $('#seq-pattern-name');
const seqPatternSaveBtn = $('#seq-pattern-save-btn');
const seqPatternListEl = $('#seq-pattern-list');
const pianoGridWrapper = $('#piano-grid-wrapper');
const pianoKeySelect = $('#piano-key');
const pianoScaleSelect = $('#piano-scale');
const pianoOctaveInput = $('#piano-octave');
// Range control removed — grid always shows full 88-key range
const pianoStepsSelect = $('#piano-steps');
const pianoSoundSelect = $('#piano-sound');
const pianoBpmInput = $('#piano-bpm');
const pianoClearBtn = $('#piano-clear-btn');
const pianoPatternNameInput = $('#piano-pattern-name');
const pianoPatternSaveBtn = $('#piano-pattern-save-btn');
const pianoPatternListEl = $('#piano-pattern-list');
const chordRootSelect = $('#chord-root');
const chordStepSelect = $('#chord-step');
const chordDurationSelect = $('#chord-duration');
const chordButtonsEl = $('#chord-buttons');
const patternText = $('#pattern-text');
const copyBtn = $('#copy-btn');
const playBtn = $('#play-btn');
const stopPlaybackBtn = $('#stop-playback-btn');

// ── Initialize Strudel ──

let _strudelInitPromise = null;

async function ensureStrudel() {
  if (state.strudelReady) return true;

  // Prevent concurrent init calls — reuse the same promise
  if (_strudelInitPromise) return _strudelInitPromise;

  _strudelInitPromise = (async () => {
    try {
      playBtn.textContent = 'Loading...';
      playBtn.disabled = true;

      await new Promise((resolve, reject) => {
        initStrudel({
          prebake: async () => {
            try {
              await samples('github:tidalcycles/dirt-samples');
              resolve();
            } catch (e) { reject(e); }
          }
        });
        setTimeout(() => reject(new Error('Strudel init timed out')), 15000);
      });

      state.strudelReady = true;
      return true;
    } catch (err) {
      console.error('Strudel init error:', err);
      return false;
    } finally {
      _strudelInitPromise = null;
      if (!state.playing) {
        playBtn.textContent = 'Play';
        playBtn.disabled = false;
      }
    }
  })();

  return _strudelInitPromise;
}

// ── Mode Switching ──

function switchMode(mode) {
  state.mode = mode;
  // Toggle button styles
  modeButtons.forEach(function(b) { b.classList.toggle('active', b.dataset.mode === mode); });
  // Toggle panels
  document.getElementById('tap-mode').classList.toggle('active', mode === 'tap');
  document.getElementById('seq-mode').classList.toggle('active', mode === 'seq');
  document.getElementById('synth-mode').classList.toggle('active', mode === 'synth');
  document.getElementById('piano-mode').classList.toggle('active', mode === 'piano');
  stopPlayback();
  updatePattern();
  // Auto-scroll piano grid to middle C area when switching to piano mode
  if (mode === 'piano') setTimeout(scrollPianoToMiddle, 50);
}

modeButtons.forEach(function(btn) {
  btn.addEventListener('click', function() { switchMode(btn.dataset.mode); });
});

// ── Tap Recording ──

function getTapBpm() { return parseInt(tapBpmInput.value) || 120; }
function getTapStepCount() { return parseInt(tapStepsSelect.value) || 16; }
function getTapSound() { return tapSoundSelect.value; }

function initTapGrid() {
  const steps = getTapStepCount();
  state.tapGrid = new Array(steps).fill(false);
  renderTapGrid();
}

function renderTapGrid() {
  tapGridEl.innerHTML = '';
  state.tapGrid.forEach((hit, i) => {
    const cell = document.createElement('div');
    cell.className = 'tap-cell' + (hit ? ' hit' : '');
    cell.addEventListener('click', () => {
      state.tapGrid[i] = !state.tapGrid[i];
      renderTapGrid();
      updatePattern();
    });
    tapGridEl.appendChild(cell);
  });
}

function startTapRecording() {
  state.tapRecording = true;
  state.tapTimes = [];
  state.tapStartTime = null;
  initTapGrid();

  tapArea.classList.add('recording');
  tapRecordBtn.classList.add('recording');
  tapRecordBtn.textContent = 'Recording...';
  tapRecordBtn.disabled = true;
  tapStopBtn.disabled = false;
  tapStatus.textContent = 'Tap SPACE to the beat...';
  tapCountEl.textContent = '0';
}

function stopTapRecording() {
  state.tapRecording = false;

  tapArea.classList.remove('recording');
  tapRecordBtn.classList.remove('recording');
  tapRecordBtn.textContent = 'Record';
  tapRecordBtn.disabled = false;
  tapStopBtn.disabled = true;
  tapStatus.innerHTML = 'Press <kbd>Space</kbd> to start tapping';

  if (state.tapTimes.length > 0) {
    quantizeTaps();
  }
  updatePattern();
}

function recordTap() {
  const now = performance.now();

  if (state.tapStartTime === null) {
    state.tapStartTime = now;
  }

  state.tapTimes.push(now - state.tapStartTime);
  tapCountEl.textContent = state.tapTimes.length;

  // Flash visual feedback on the tap area
  tapArea.style.boxShadow = '0 0 30px rgba(167, 139, 250, 0.4)';
  setTimeout(() => {
    tapArea.style.boxShadow = '';
  }, 100);
}

function quantizeTaps() {
  const bpm = getTapBpm();
  const steps = getTapStepCount();
  const beatDuration = 60000 / bpm; // ms per beat
  const stepDuration = (beatDuration * 4) / steps; // ms per step (4 beats = 1 bar)
  const barDuration = stepDuration * steps;

  state.tapGrid = new Array(steps).fill(false);

  state.tapTimes.forEach((t) => {
    const wrapped = t % barDuration;
    const stepIndex = Math.round(wrapped / stepDuration) % steps;
    state.tapGrid[stepIndex] = true;
  });

  renderTapGrid();
}

tapRecordBtn.addEventListener('click', startTapRecording);
tapStopBtn.addEventListener('click', stopTapRecording);
tapClearBtn.addEventListener('click', () => {
  state.tapTimes = [];
  initTapGrid();
  tapCountEl.textContent = '0';
  updatePattern();
});

tapBpmInput.addEventListener('change', () => {
  if (state.tapTimes.length > 0) {
    quantizeTaps();
    updatePattern();
  }
});

tapStepsSelect.addEventListener('change', () => {
  if (state.tapTimes.length > 0) {
    quantizeTaps();
  } else {
    initTapGrid();
  }
  updatePattern();
});

tapSoundSelect.addEventListener('change', updatePattern);

// ── Step Sequencer ──

const SOUNDS = [
  // Drums
  'bd', 'sd', 'hh', 'ho', 'cp', 'cr', 'rm',
  // Toms
  'lt', 'mt', 'ht',
  // Percussion
  'cb', 'clak', 'tabla', 'tabla2', 'hand',
  // Electronic
  '808bd', '808sd', '808hc', '808oh', '808cy', '808lt', '808mt', '808ht',
  // Misc
  'jazz', 'metal', 'industrial', 'peri', 'procshort', 'future',
];

function getSeqStepCount() { return parseInt(seqStepsSelect.value) || 16; }
function getSeqBpm() { return parseInt(seqBpmInput.value) || 120; }

function addSeqTrack(sound) {
  const steps = getSeqStepCount();
  const usedSounds = state.seqTracks.map((t) => t.sound);
  const nextSound = sound || SOUNDS.find((snd) => !usedSounds.includes(snd)) || 'bd';

  state.seqTracks.push({
    sound: nextSound,
    steps: new Array(steps).fill(0),
  });
  renderSeqTracks();
  updatePattern();
}

function removeSeqTrack(index) {
  state.seqTracks.splice(index, 1);
  renderSeqTracks();
  updatePattern();
}

// ── Seq Drag State (for click-and-drag note extension) ──

let seqDragState = null; // { trackIdx, startCol, lastCol }

function clearSeqNoteAt(track, stepIdx) {
  if (track.steps[stepIdx] === 1) {
    // Clear note start and all consecutive holds after it
    track.steps[stepIdx] = 0;
    for (let i = stepIdx + 1; i < track.steps.length; i++) {
      if (track.steps[i] === 2) track.steps[i] = 0;
      else break;
    }
  } else if (track.steps[stepIdx] === 2) {
    // Truncate: clear this hold and all holds after it
    track.steps[stepIdx] = 0;
    for (let i = stepIdx + 1; i < track.steps.length; i++) {
      if (track.steps[i] === 2) track.steps[i] = 0;
      else break;
    }
  }
}

function renderSeqTracks() {
  seqTracksEl.innerHTML = '';
  const stepCount = getSeqStepCount();

  state.seqTracks.forEach((track, trackIdx) => {
    const trackEl = document.createElement('div');
    trackEl.className = 'seq-track';

    // Sound selector
    const labelEl = document.createElement('div');
    labelEl.className = 'seq-track-label';
    const select = document.createElement('select');
    SOUNDS.forEach((snd) => {
      const opt = document.createElement('option');
      opt.value = snd;
      opt.textContent = snd;
      if (snd === track.sound) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener('change', (e) => {
      track.sound = e.target.value;
      updatePattern();
    });
    labelEl.appendChild(select);

    // Step grid
    const gridEl = document.createElement('div');
    gridEl.className = 'seq-track-grid';

    while (track.steps.length < stepCount) track.steps.push(0);
    track.steps.length = stepCount;

    track.steps.forEach((val, stepIdx) => {
      const cell = document.createElement('div');
      cell.className = 'seq-cell';

      // Note start / hold / end classes
      if (val === 1) {
        cell.classList.add('active', 'note-start');
        if (track.steps[stepIdx + 1] !== 2) cell.classList.add('note-end');
      } else if (val === 2) {
        cell.classList.add('active', 'note-hold');
        if (track.steps[stepIdx + 1] !== 2) cell.classList.add('note-end');
      }

      if (stepIdx % 4 === 0) cell.classList.add('beat-marker');
      if (state.seqPlaying && stepIdx === state.seqPlayhead) {
        cell.classList.add('playhead');
      }

      // Drag interaction for extending notes
      cell.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (val === 0) {
          // Place a note start and begin drag
          track.steps[stepIdx] = 1;
          seqDragState = { trackIdx, startCol: stepIdx, lastCol: stepIdx };
        } else {
          // Click on existing note → clear it
          clearSeqNoteAt(track, stepIdx);
          seqDragState = null;
        }
        renderSeqTracks();
        updatePattern();
      });

      cell.addEventListener('mouseenter', () => {
        if (!seqDragState || seqDragState.trackIdx !== trackIdx) return;
        if (stepIdx <= seqDragState.startCol) return; // only extend right

        // Moving back left: clear holds beyond current position
        if (stepIdx < seqDragState.lastCol) {
          for (let i = stepIdx + 1; i <= seqDragState.lastCol; i++) {
            if (track.steps[i] === 2) track.steps[i] = 0;
          }
        }

        // Set holds from startCol+1 to current position
        for (let i = seqDragState.startCol + 1; i <= stepIdx; i++) {
          track.steps[i] = 2;
        }

        seqDragState.lastCol = stepIdx;
        renderSeqTracks();
        updatePattern();
      });

      gridEl.appendChild(cell);
    });

    // Remove button
    const removeBtn = document.createElement('button');
    removeBtn.className = 'seq-track-remove';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => removeSeqTrack(trackIdx));

    trackEl.appendChild(labelEl);
    trackEl.appendChild(gridEl);
    trackEl.appendChild(removeBtn);
    seqTracksEl.appendChild(trackEl);
  });
}

// Clear drag state on mouseup anywhere
document.addEventListener('mouseup', () => { seqDragState = null; });

seqAddTrackBtn.addEventListener('click', () => addSeqTrack());
seqClearBtn.addEventListener('click', () => {
  state.seqTracks = [];
  renderSeqTracks();
  updatePattern();
});

seqStepsSelect.addEventListener('change', () => {
  renderSeqTracks();
  updatePattern();
});

seqBpmInput.addEventListener('change', updatePattern);

// ── Seq Pattern Save/Load ──

function saveSeqPattern(name) {
  state.seqPatterns.push({
    name,
    bpm: getSeqBpm(),
    steps: getSeqStepCount(),
    tracks: state.seqTracks.map(t => ({ sound: t.sound, steps: [...t.steps] })),
  });
  persistSeqPatterns();
  renderSeqPatternList();
}

function loadSeqPattern(index) {
  const pat = state.seqPatterns[index];
  if (!pat) return;

  // Restore settings
  seqBpmInput.value = pat.bpm;
  seqStepsSelect.value = pat.steps;

  // Restore tracks (convert boolean→numeric for backward compat)
  state.seqTracks = pat.tracks.map(t => ({
    sound: t.sound,
    steps: t.steps.map(v => v === true ? 1 : v === false ? 0 : v),
  }));
  renderSeqTracks();
  updatePattern();
}

function deleteSeqPattern(index) {
  state.seqPatterns.splice(index, 1);
  persistSeqPatterns();
  renderSeqPatternList();
}

function renderSeqPatternList() {
  seqPatternListEl.innerHTML = '';
  if (state.seqPatterns.length === 0) return;

  state.seqPatterns.forEach((pat, idx) => {
    const item = document.createElement('div');
    item.className = 'preset-item';

    const name = document.createElement('span');
    name.className = 'preset-item-name';
    name.textContent = pat.name;

    const info = document.createElement('span');
    info.className = 'preset-item-osc';
    info.textContent = pat.tracks.length + ' tracks · ' + pat.steps + ' steps · ' + pat.bpm + ' bpm';

    const loadBtn = document.createElement('button');
    loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', () => loadSeqPattern(idx));

    const delBtn = document.createElement('button');
    delBtn.className = 'preset-delete';
    delBtn.textContent = '\u00d7';
    delBtn.addEventListener('click', () => deleteSeqPattern(idx));

    item.appendChild(name);
    item.appendChild(info);
    item.appendChild(loadBtn);
    item.appendChild(delBtn);
    seqPatternListEl.appendChild(item);
  });
}

seqPatternSaveBtn.addEventListener('click', () => {
  const name = seqPatternNameInput.value.trim();
  if (!name) return;
  saveSeqPattern(name);
  seqPatternNameInput.value = '';
});

seqPatternNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') seqPatternSaveBtn.click();
});

// ── Synth Lab ──

const synthNotesInput = $('#synth-notes');
const synthOscSelect = $('#synth-osc');
const synthBpmInput = $('#synth-bpm');
const synthOctDownBtn = $('#synth-oct-down');
const synthOctUpBtn = $('#synth-oct-up');
const synthOctDisplay = $('#synth-oct-display');
const scopeToggle = $('#scope-toggle');
const scopeDisplay = $('#scope-display');
const synthResetBtn = $('#synth-reset-btn');
const synthParamSliders = document.querySelectorAll('#synth-params .param-slider');

// Collapsible param groups
document.querySelectorAll('.param-group-header').forEach((header) => {
  header.addEventListener('click', () => {
    header.parentElement.classList.toggle('collapsed');
  });
});

// Wire up all synth sliders
synthParamSliders.forEach((sliderEl) => {
  const paramKey = sliderEl.dataset.param;
  const input = sliderEl.querySelector('input[type="range"]');
  const valueDisplay = sliderEl.querySelector('.param-value');

  input.addEventListener('input', () => {
    const val = parseFloat(input.value);
    state.synth.params[paramKey] = val;
    valueDisplay.textContent = formatParamValue(paramKey, val);
    updatePattern();
  });
});

synthNotesInput.addEventListener('input', () => {
  state.synth.notePattern = synthNotesInput.value;
  updateSynthOctaveDisplay();
  updatePattern();
});

synthOscSelect.addEventListener('change', () => {
  state.synth.oscType = synthOscSelect.value;
  updatePattern();
});

synthBpmInput.addEventListener('change', () => {
  state.synth.bpm = parseInt(synthBpmInput.value) || 120;
  updatePattern();
});

// ── Octave Shift ──

function detectSynthOctave() {
  const match = state.synth.notePattern.match(/[a-g][#b]?(\d)/i);
  return match ? parseInt(match[1]) : 3;
}

function updateSynthOctaveDisplay() {
  synthOctDisplay.textContent = detectSynthOctave();
}

function shiftSynthOctave(delta) {
  const shifted = synthNotesInput.value.replace(/([a-g][#b]?)(\d)/gi, (_, notePart, oct) => {
    return notePart + Math.max(0, Math.min(8, parseInt(oct) + delta));
  });
  synthNotesInput.value = shifted;
  state.synth.notePattern = shifted;
  updateSynthOctaveDisplay();
  updatePattern();
}

synthOctDownBtn.addEventListener('click', () => shiftSynthOctave(-1));
synthOctUpBtn.addEventListener('click', () => shiftSynthOctave(1));
updateSynthOctaveDisplay();

// ── Waveform Scope ──

let scopeAnimFrame = null;

function initScopeCanvas() {
  const canvas = document.getElementById('scope-canvas');
  if (!canvas) return;
  const rect = scopeDisplay.getBoundingClientRect();
  // Set pixel dimensions (2x for retina sharpness)
  canvas.width = Math.round(rect.width * 2) || 1600;
  canvas.height = Math.round(rect.height * 2) || 240;
}

function clearScopeCanvas() {
  const canvas = document.getElementById('scope-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function startScopeDrawLoop() {
  stopScopeDrawLoop();
  const canvas = document.getElementById('scope-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function draw() {
    scopeAnimFrame = requestAnimationFrame(draw);
    let data;
    try { data = getAnalyzerData('time'); } catch (e) { return; }
    if (!data || !data.length) return;

    const w = canvas.width;
    const h = canvas.height;

    // Clear fully each frame for a clean single waveform
    ctx.clearRect(0, 0, w, h);

    // Draw waveform
    ctx.beginPath();
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    const sliceWidth = w / data.length;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] + 1) / 2;  // normalise [-1,1] → [0,1]
      const y = v * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      x += sliceWidth;
    }
    ctx.stroke();
  }
  draw();
}

function stopScopeDrawLoop() {
  if (scopeAnimFrame) {
    cancelAnimationFrame(scopeAnimFrame);
    scopeAnimFrame = null;
  }
}

scopeToggle.addEventListener('change', () => {
  const on = scopeToggle.checked;
  scopeDisplay.classList.toggle('active', on);

  if (on) {
    setTimeout(initScopeCanvas, 280);
  } else {
    stopScopeDrawLoop();
    clearScopeCanvas();
  }

  // If currently playing, restart to apply/remove scope
  if (state.playing) {
    stopPlayback();
    startPlayback();
  } else {
    updatePattern();
  }
});

synthResetBtn.addEventListener('click', () => {
  state.synth.params = getDefaultSynthValues();
  // Reset all slider inputs and value displays
  synthParamSliders.forEach((sliderEl) => {
    const paramKey = sliderEl.dataset.param;
    const input = sliderEl.querySelector('input[type="range"]');
    const valueDisplay = sliderEl.querySelector('.param-value');
    const def = SYNTH_PARAMS[paramKey].def;
    input.value = def;
    valueDisplay.textContent = formatParamValue(paramKey, def);
  });
  updatePattern();
});

function formatParamValue(key, val) {
  // Frequency params: no decimals
  if (['lpf', 'hpf'].includes(key)) return Math.round(val).toString();
  // Clean up trailing zeros
  if (Number.isInteger(val)) return val.toString();
  return parseFloat(val.toFixed(3)).toString();
}

// ── Preset Management ──

const presetNameInput = $('#preset-name');
const presetSaveBtn = $('#preset-save-btn');
const presetListEl = $('#preset-list');

function savePreset(name) {
  state.presets.push({
    name,
    oscType: state.synth.oscType,
    params: { ...state.synth.params },
  });
  persistPresets();
  renderPresetList();
  updatePianoSoundOptions();
}

function deletePreset(index) {
  state.presets.splice(index, 1);
  persistPresets();
  // If piano was using this or a later preset, fix selection
  const pianoVal = state.piano.oscType;
  if (typeof pianoVal === 'string' && pianoVal.startsWith('preset:')) {
    const pianoIdx = parseInt(pianoVal.split(':')[1]);
    if (pianoIdx === index) {
      state.piano.oscType = 'triangle';
      pianoSoundSelect.value = 'triangle';
      updatePattern();
    } else if (pianoIdx > index) {
      state.piano.oscType = 'preset:' + (pianoIdx - 1);
      pianoSoundSelect.value = state.piano.oscType;
    }
  }
  renderPresetList();
  updatePianoSoundOptions();
}

function loadPreset(index) {
  const preset = state.presets[index];
  if (!preset) return;
  state.synth.oscType = preset.oscType;
  state.synth.params = { ...preset.params };
  // Update DOM
  synthOscSelect.value = preset.oscType;
  synthParamSliders.forEach((sliderEl) => {
    const paramKey = sliderEl.dataset.param;
    const input = sliderEl.querySelector('input[type="range"]');
    const valueDisplay = sliderEl.querySelector('.param-value');
    const val = preset.params[paramKey];
    if (val !== undefined) {
      input.value = val;
      valueDisplay.textContent = formatParamValue(paramKey, val);
    }
  });
  updatePattern();
}

function renderPresetList() {
  presetListEl.innerHTML = '';
  if (state.presets.length === 0) return;

  state.presets.forEach((preset, idx) => {
    const item = document.createElement('div');
    item.className = 'preset-item';

    const name = document.createElement('span');
    name.className = 'preset-item-name';
    name.textContent = preset.name;

    const osc = document.createElement('span');
    osc.className = 'preset-item-osc';
    osc.textContent = preset.oscType;

    const loadBtn = document.createElement('button');
    loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', () => loadPreset(idx));

    const delBtn = document.createElement('button');
    delBtn.className = 'preset-delete';
    delBtn.textContent = '\u00d7';
    delBtn.addEventListener('click', () => deletePreset(idx));

    item.appendChild(name);
    item.appendChild(osc);
    item.appendChild(loadBtn);
    item.appendChild(delBtn);
    presetListEl.appendChild(item);
  });
}

function updatePianoSoundOptions() {
  // Remove only the Saved Presets optgroup (not built-in groups)
  const existing = pianoSoundSelect.querySelector('optgroup[data-presets]');
  if (existing) existing.remove();

  if (state.presets.length === 0) return;

  const group = document.createElement('optgroup');
  group.label = 'Saved Presets';
  group.dataset.presets = 'true';
  state.presets.forEach((preset, idx) => {
    const opt = document.createElement('option');
    opt.value = 'preset:' + idx;
    opt.textContent = preset.name;
    group.appendChild(opt);
  });
  pianoSoundSelect.appendChild(group);

  // Re-select current value
  pianoSoundSelect.value = state.piano.oscType;
}

presetSaveBtn.addEventListener('click', () => {
  const name = presetNameInput.value.trim();
  if (!name) return;
  savePreset(name);
  presetNameInput.value = '';
});

presetNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') presetSaveBtn.click();
});

// ── Piano Roll ──

function computePianoNotes() {
  // Full 88-key piano range: A0 to C8 (always chromatic)
  const SHARP_NOTES = new Set(['C#', 'D#', 'F#', 'G#', 'A#']);
  const notes = [];

  // A0, A#0, B0 (bottom 3 keys of a piano)
  for (let i = 9; i < 12; i++) {
    const n = NOTE_NAMES[i];
    notes.push({ name: n + '0', noteName: n, octave: 0, isRoot: n === 'C', isSharp: SHARP_NOTES.has(n) });
  }

  // C1 through B7 (7 complete octaves)
  for (let oct = 1; oct <= 7; oct++) {
    for (let i = 0; i < 12; i++) {
      const n = NOTE_NAMES[i];
      notes.push({ name: n + oct, noteName: n, octave: oct, isRoot: n === 'C', isSharp: SHARP_NOTES.has(n) });
    }
  }

  // C8 (top key)
  notes.push({ name: 'C8', noteName: 'C', octave: 8, isRoot: true, isSharp: false });

  // Reverse so highest note is first (top of grid)
  notes.reverse();
  return notes;
}

function initPianoGrid() {
  const notes = computePianoNotes();
  const steps = state.piano.steps;

  // Try to preserve existing notes when rebuilding
  const oldNoteNames = state.piano.noteNames;
  const oldGrid = state.piano.grid;

  state.piano.noteNames = notes.map(n => n.name);
  state.piano.grid = [];

  for (let row = 0; row < notes.length; row++) {
    const noteName = notes[row].name;
    const oldRow = oldNoteNames.indexOf(noteName);
    const newRow = new Array(steps).fill(0); // 0=empty, 1=start, 2=hold

    if (oldRow >= 0 && oldGrid[oldRow]) {
      const copyLen = Math.min(steps, oldGrid[oldRow].length);
      for (let col = 0; col < copyLen; col++) {
        newRow[col] = oldGrid[oldRow][col];
      }
    }

    state.piano.grid.push(newRow);
  }

  renderPianoGrid();
  // Delay scroll so DOM has time to render the full grid
  setTimeout(scrollPianoToMiddle, 50);
}

function scrollPianoToMiddle() {
  // Auto-scroll so C3–C4 area is visible (practical playing range)
  const container = document.getElementById('piano-roll-container');
  if (!container) return;
  const c4Row = state.piano.noteNames.indexOf('C4');
  if (c4Row >= 0) {
    const rowHeight = 26;
    // Center C4 vertically in the visible area
    const containerHeight = container.clientHeight || 500;
    container.scrollTop = Math.max(0, (c4Row * rowHeight) - (containerHeight / 2));
  }
}

// Drag state for piano roll
const pianoDrag = { active: false, row: -1, startCol: -1, currentCol: -1 };

function findNoteRange(row, col) {
  const gridRow = state.piano.grid[row];
  if (!gridRow || gridRow[col] === 0) return null;
  // Walk left to find start
  let start = col;
  while (start > 0 && gridRow[start] === 2) start--;
  // Walk right to find end
  let end = start;
  while (end + 1 < gridRow.length && gridRow[end + 1] === 2) end++;
  return { start, end };
}

function deleteNoteAt(row, col) {
  const range = findNoteRange(row, col);
  if (!range) return;
  for (let c = range.start; c <= range.end; c++) {
    state.piano.grid[row][c] = 0;
  }
}

function placeNote(row, fromCol, toCol) {
  // Clear any overlapping notes in the range
  for (let c = fromCol; c <= toCol; c++) {
    if (state.piano.grid[row][c] !== 0) {
      deleteNoteAt(row, c);
    }
  }
  state.piano.grid[row][fromCol] = 1; // start
  for (let c = fromCol + 1; c <= toCol; c++) {
    state.piano.grid[row][c] = 2; // hold
  }
}

function clearDragPreview() {
  document.querySelectorAll('.piano-cell.drag-preview').forEach(el => {
    el.classList.remove('drag-preview');
  });
}

function applyDragPreview() {
  clearDragPreview();
  if (!pianoDrag.active) return;
  const from = Math.min(pianoDrag.startCol, pianoDrag.currentCol);
  const to = Math.max(pianoDrag.startCol, pianoDrag.currentCol);
  const rowCells = pianoGridWrapper.querySelectorAll(`.piano-row:nth-child(${pianoDrag.row + 1}) .piano-cell`);
  rowCells.forEach((cell, idx) => {
    if (idx >= from && idx <= to) cell.classList.add('drag-preview');
  });
}

function renderPianoGrid() {
  pianoGridWrapper.innerHTML = '';
  const notes = computePianoNotes();
  const steps = state.piano.steps;

  notes.forEach((noteInfo, rowIdx) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'piano-row';
    if (noteInfo.isRoot && rowIdx > 0) rowEl.classList.add('octave-start');
    if (noteInfo.isSharp) rowEl.classList.add('is-sharp');

    // Note label
    const labelEl = document.createElement('div');
    labelEl.className = 'piano-note-label';
    if (noteInfo.isRoot) labelEl.classList.add('is-root');
    labelEl.textContent = noteInfo.name;
    rowEl.appendChild(labelEl);

    // Cell row
    const cellsEl = document.createElement('div');
    cellsEl.className = 'piano-row-cells';

    for (let col = 0; col < steps; col++) {
      const cell = document.createElement('div');
      cell.className = 'piano-cell';
      const val = state.piano.grid[rowIdx] ? state.piano.grid[rowIdx][col] : 0;

      if (val === 1) {
        cell.classList.add('note-start');
        // Check if this is also the end (no hold follows)
        const nextVal = col + 1 < steps ? state.piano.grid[rowIdx][col + 1] : 0;
        if (nextVal !== 2) cell.classList.add('note-end');
      } else if (val === 2) {
        cell.classList.add('note-hold');
        // Check if this is the last hold
        const nextVal = col + 1 < steps ? state.piano.grid[rowIdx][col + 1] : 0;
        if (nextVal !== 2) cell.classList.add('note-end');
      }

      if (col % 4 === 0) cell.classList.add('beat-marker');

      // Drag start
      cell.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (val !== 0) {
          // Click on existing note — delete it
          deleteNoteAt(rowIdx, col);
          renderPianoGrid();
          updatePattern();
        } else {
          // Start drag on empty cell
          pianoDrag.active = true;
          pianoDrag.row = rowIdx;
          pianoDrag.startCol = col;
          pianoDrag.currentCol = col;
          applyDragPreview();
        }
      });

      // Drag extend
      cell.addEventListener('mouseenter', () => {
        if (pianoDrag.active && rowIdx === pianoDrag.row) {
          pianoDrag.currentCol = col;
          applyDragPreview();
        }
      });

      cellsEl.appendChild(cell);
    }

    rowEl.appendChild(cellsEl);
    pianoGridWrapper.appendChild(rowEl);
  });
}

// Finalize drag on mouseup (document-level)
document.addEventListener('mouseup', () => {
  if (!pianoDrag.active) return;
  const from = Math.min(pianoDrag.startCol, pianoDrag.currentCol);
  const to = Math.max(pianoDrag.startCol, pianoDrag.currentCol);
  placeNote(pianoDrag.row, from, to);
  pianoDrag.active = false;
  pianoDrag.row = -1;
  clearDragPreview();
  renderPianoGrid();
  updatePattern();
});

function getPianoBpm() { return parseInt(pianoBpmInput.value) || 120; }

// Piano roll control event listeners
// Key and Scale only affect the Chord Helper (diatonic highlighting)
pianoKeySelect.addEventListener('change', () => {
  state.piano.key = pianoKeySelect.value;
  chordRootSelect.value = state.piano.key;
  renderChordButtons();
});

pianoScaleSelect.addEventListener('change', () => {
  state.piano.scale = pianoScaleSelect.value;
  renderChordButtons();
});

// Octave control now lives in Chord Helper — affects chord placement only
pianoOctaveInput.addEventListener('change', () => {
  state.piano.octaveStart = parseInt(pianoOctaveInput.value) || 3;
});

pianoStepsSelect.addEventListener('change', () => {
  state.piano.steps = parseInt(pianoStepsSelect.value) || 16;
  initPianoGrid();
  updateChordStepOptions();
  updatePattern();
});

pianoSoundSelect.addEventListener('change', () => {
  state.piano.oscType = pianoSoundSelect.value;
  updatePattern();
});

pianoBpmInput.addEventListener('change', () => {
  state.piano.bpm = parseInt(pianoBpmInput.value) || 120;
  updatePattern();
});

pianoClearBtn.addEventListener('click', () => {
  state.piano.grid = state.piano.grid.map(row => row.map(() => 0));
  renderPianoGrid();
  updatePattern();
});

// ── Piano Pattern Save/Load ──

function savePianoPattern(name) {
  state.pianoPatterns.push({
    name,
    key: state.piano.key,
    scale: state.piano.scale,
    octaveStart: state.piano.octaveStart,
    octaveRange: state.piano.octaveRange,
    steps: state.piano.steps,
    bpm: state.piano.bpm,
    oscType: state.piano.oscType,
    grid: state.piano.grid.map(row => [...row]),
    noteNames: [...state.piano.noteNames],
  });
  persistPianoPatterns();
  renderPianoPatternList();
}

function loadPianoPattern(index) {
  const pat = state.pianoPatterns[index];
  if (!pat) return;

  // Restore settings
  state.piano.key = pat.key || 'C';
  state.piano.scale = pat.scale || 'chromatic';
  state.piano.octaveStart = pat.octaveStart || 3;
  state.piano.steps = pat.steps;
  state.piano.bpm = pat.bpm;
  state.piano.oscType = pat.oscType;

  // Update DOM controls
  pianoKeySelect.value = state.piano.key;
  pianoScaleSelect.value = state.piano.scale;
  pianoOctaveInput.value = state.piano.octaveStart;
  pianoStepsSelect.value = pat.steps;
  pianoBpmInput.value = pat.bpm;
  pianoSoundSelect.value = pat.oscType;

  // Rebuild grid with saved settings, then overwrite with saved data
  initPianoGrid();

  // Map saved notes onto the new grid by note name
  for (let r = 0; r < pat.noteNames.length; r++) {
    const name = pat.noteNames[r];
    const newRow = state.piano.noteNames.indexOf(name);
    if (newRow >= 0 && pat.grid[r]) {
      const copyLen = Math.min(state.piano.steps, pat.grid[r].length);
      for (let c = 0; c < copyLen; c++) {
        state.piano.grid[newRow][c] = pat.grid[r][c];
      }
    }
  }

  renderPianoGrid();
  updateChordStepOptions();
  chordRootSelect.value = pat.key;
  renderChordButtons();
  updatePattern();
}

function deletePianoPattern(index) {
  state.pianoPatterns.splice(index, 1);
  persistPianoPatterns();
  renderPianoPatternList();
}

function renderPianoPatternList() {
  pianoPatternListEl.innerHTML = '';
  if (state.pianoPatterns.length === 0) return;

  state.pianoPatterns.forEach((pat, idx) => {
    const item = document.createElement('div');
    item.className = 'preset-item';

    const name = document.createElement('span');
    name.className = 'preset-item-name';
    name.textContent = pat.name;

    const info = document.createElement('span');
    info.className = 'preset-item-osc';
    info.textContent = pat.key + ' ' + pat.scale + ' · ' + pat.steps + ' steps';

    const loadBtn = document.createElement('button');
    loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', () => loadPianoPattern(idx));

    const delBtn = document.createElement('button');
    delBtn.className = 'preset-delete';
    delBtn.textContent = '\u00d7';
    delBtn.addEventListener('click', () => deletePianoPattern(idx));

    item.appendChild(name);
    item.appendChild(info);
    item.appendChild(loadBtn);
    item.appendChild(delBtn);
    pianoPatternListEl.appendChild(item);
  });
}

pianoPatternSaveBtn.addEventListener('click', () => {
  const name = pianoPatternNameInput.value.trim();
  if (!name) return;
  savePianoPattern(name);
  pianoPatternNameInput.value = '';
});

pianoPatternNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') pianoPatternSaveBtn.click();
});

// ── Chord Helper ──

function getChordNoteNames(rootName, intervals) {
  const rootIdx = NOTE_NAMES.indexOf(rootName);
  if (rootIdx === -1) return [];
  return intervals.map(iv => NOTE_NAMES[(rootIdx + iv) % 12]);
}

function isChordDiatonic(rootName, intervals) {
  const { key, scale } = state.piano;
  if (scale === 'chromatic') return true; // everything fits in chromatic
  const scaleIntervals = SCALE_INTERVALS[scale] || SCALE_INTERVALS.chromatic;
  const keyIdx = NOTE_NAMES.indexOf(key);
  const scaleNoteSet = new Set(scaleIntervals.map(iv => (keyIdx + iv) % 12));
  const chordNoteIndices = intervals.map(iv => (NOTE_NAMES.indexOf(rootName) + iv) % 12);
  return chordNoteIndices.every(idx => scaleNoteSet.has(idx));
}

function renderChordButtons() {
  chordButtonsEl.innerHTML = '';
  const rootName = chordRootSelect.value || state.piano.key;

  for (const [typeName, intervals] of Object.entries(CHORD_TYPES)) {
    const noteNames = getChordNoteNames(rootName, intervals);
    const diatonic = isChordDiatonic(rootName, intervals);

    const btn = document.createElement('button');
    btn.className = 'chord-btn' + (diatonic ? ' diatonic' : '');

    const nameEl = document.createElement('span');
    nameEl.className = 'chord-btn-name';
    nameEl.textContent = rootName + ' ' + typeName;

    const notesEl = document.createElement('span');
    notesEl.className = 'chord-btn-notes';
    notesEl.textContent = noteNames.join(' ');

    btn.appendChild(nameEl);
    btn.appendChild(notesEl);

    btn.addEventListener('click', () => {
      placeChordOnGrid(rootName, intervals);
    });

    chordButtonsEl.appendChild(btn);
  }
}

function placeChordOnGrid(rootName, intervals) {
  const notes = computePianoNotes();
  const step = parseInt(chordStepSelect.value) || 0;
  const duration = parseInt(chordDurationSelect.value) || 1;
  const chordOctave = parseInt(pianoOctaveInput.value) || 3;
  const steps = state.piano.steps;

  // Find the chord note names
  const chordNotes = getChordNoteNames(rootName, intervals);

  // Find the root note at the selected octave
  let rootRow = -1;
  for (let r = 0; r < notes.length; r++) {
    if (notes[r].noteName === rootName && notes[r].octave === chordOctave) {
      rootRow = r;
      break;
    }
  }
  if (rootRow === -1) return; // root not in grid

  const rootOctave = chordOctave;

  // For each chord tone, find the nearest row at root's octave or one octave up (close voicing)
  const rowsToPlace = [];
  for (const cn of chordNotes) {
    let bestRow = -1;
    let bestDist = Infinity;
    for (let r = 0; r < notes.length; r++) {
      if (notes[r].noteName !== cn) continue;
      const octDiff = notes[r].octave - rootOctave;
      // Allow same octave or one up for close voicing
      if (octDiff >= 0 && octDiff <= 1) {
        const dist = Math.abs(r - rootRow);
        if (dist < bestDist) {
          bestDist = dist;
          bestRow = r;
        }
      }
    }
    if (bestRow >= 0) rowsToPlace.push(bestRow);
  }

  // Place notes
  const endCol = Math.min(step + duration - 1, steps - 1);
  for (const row of rowsToPlace) {
    placeNote(row, step, endCol);
  }

  renderPianoGrid();
  updatePattern();
}

function updateChordStepOptions() {
  const steps = state.piano.steps;
  const currentVal = parseInt(chordStepSelect.value) || 0;
  chordStepSelect.innerHTML = '';
  for (let i = 0; i < steps; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = i + 1; // display 1-indexed
    chordStepSelect.appendChild(opt);
  }
  // Restore selection if still valid
  if (currentVal < steps) {
    chordStepSelect.value = currentVal;
  } else {
    chordStepSelect.value = 0;
  }
}

function initChordHelper() {
  // Populate root note select
  chordRootSelect.innerHTML = '';
  NOTE_NAMES.forEach(n => {
    const opt = document.createElement('option');
    opt.value = n;
    opt.textContent = n;
    chordRootSelect.appendChild(opt);
  });
  chordRootSelect.value = state.piano.key;

  // Populate step select
  updateChordStepOptions();

  // Render chord buttons
  renderChordButtons();

  // Event: root change → re-render buttons
  chordRootSelect.addEventListener('change', renderChordButtons);
}

// ── Shared Param Helpers ──

function formatParamChain(params) {
  let code = '';
  for (const [key, spec] of Object.entries(SYNTH_PARAMS)) {
    const val = params[key];
    if ((key === 'delaytime' || key === 'delayfeedback') && params.delay === 0) continue;
    if (key === 'roomsize' && params.room === 0) continue;
    if (key === 'fmh' && params.fm === 0) continue;
    if (val !== spec.def) {
      const formatted = Number.isInteger(val) ? val : parseFloat(val.toFixed(3));
      code += `\n  .${spec.fn}(${formatted})`;
    }
  }
  return code;
}

function applyParamChain(pat, params) {
  for (const [key, spec] of Object.entries(SYNTH_PARAMS)) {
    const val = params[key];
    if ((key === 'delaytime' || key === 'delayfeedback') && params.delay === 0) continue;
    if (key === 'roomsize' && params.room === 0) continue;
    if (key === 'fmh' && params.fm === 0) continue;
    if (val !== spec.def) {
      pat = pat[spec.fn](val);
    }
  }
  return pat;
}

function getPianoPreset() {
  const val = state.piano.oscType;
  if (typeof val === 'string' && val.startsWith('preset:')) {
    const idx = parseInt(val.split(':')[1]);
    return state.presets[idx] || null;
  }
  return null;
}

// ── Pattern Generation ──

function gridToMini(grid, sound) {
  return grid.map((v) => {
    if (v === 1 || v === true) return sound;
    if (v === 2) return '_';
    return '~';
  }).join(' ');
}

function generateTapPattern() {
  const sound = getTapSound();
  if (!state.tapGrid.some(Boolean)) return null;
  return `s("${gridToMini(state.tapGrid, sound)}")`;
}

function generateSeqPattern() {
  if (state.seqTracks.length === 0) return null;

  const trackPatterns = state.seqTracks
    .filter((t) => t.steps.some(Boolean))
    .map((t) => `s("${gridToMini(t.steps, t.sound)}")`);

  if (trackPatterns.length === 0) return null;
  if (trackPatterns.length === 1) return trackPatterns[0];
  return `stack(\n  ${trackPatterns.join(',\n  ')}\n)`;
}

function generateSynthPattern() {
  const { notePattern, oscType, params } = state.synth;
  if (!notePattern.trim()) return null;
  let code = `note("${notePattern}").s("${oscType}")` + formatParamChain(params);
  if (scopeToggle.checked) code += '\n  .scope()';
  return code;
}

function pianoRowToMini(row, rowIdx, noteNames) {
  const noteName = noteNames[rowIdx].toLowerCase();
  const tokens = [];
  for (let col = 0; col < row.length; col++) {
    if (row[col] === 1) tokens.push(noteName);
    else if (row[col] === 2) tokens.push('_');
    else tokens.push('~');
  }
  return tokens.join(' ');
}

function generatePianoPattern() {
  const { grid, noteNames, steps } = state.piano;
  const hasAnyNote = grid.some(row => row.some(v => v > 0));
  if (!hasAnyNote) return null;

  const preset = getPianoPreset();
  const oscType = preset ? preset.oscType : state.piano.oscType;
  const paramSuffix = preset ? formatParamChain(preset.params) : '';

  const rowPatterns = [];
  for (let row = 0; row < noteNames.length; row++) {
    if (!grid[row] || !grid[row].some(v => v > 0)) continue;
    const mini = pianoRowToMini(grid[row], row, noteNames);
    rowPatterns.push(`note("${mini}").s("${oscType}")` + paramSuffix + '\n  .clip(1)');
  }

  if (rowPatterns.length === 0) return null;
  if (rowPatterns.length === 1) return rowPatterns[0];
  return `stack(\n  ${rowPatterns.join(',\n  ')}\n)`;
}

function getCurrentPatternCode() {
  if (state.mode === 'tap') {
    return generateTapPattern();
  }
  if (state.mode === 'seq') {
    return generateSeqPattern();
  }
  if (state.mode === 'piano') {
    return generatePianoPattern();
  }
  return generateSynthPattern();
}

function updatePattern() {
  const code = getCurrentPatternCode();
  if (code) {
    patternText.textContent = code;
  } else {
    const placeholders = {
      tap: '// Tap or click the grid to build a pattern',
      seq: '// Click steps above to build a pattern',
      synth: '// Enter a note pattern above',
      piano: '// Click the grid to place notes',
    };
    patternText.textContent = placeholders[state.mode] || '';
  }
}

// ── Build Strudel pattern from grid data ──

function buildTapStrudelPattern() {
  const sound = getTapSound();
  const mini = gridToMini(state.tapGrid, sound);
  // Use the global s() function from @strudel/web
  return s(mini);
}

function buildSeqStrudelPattern() {
  const patterns = state.seqTracks
    .filter((t) => t.steps.some(Boolean))
    .map((t) => s(gridToMini(t.steps, t.sound)));

  if (patterns.length === 0) return null;
  if (patterns.length === 1) return patterns[0];
  return stack(...patterns);
}

function buildSynthStrudelPattern() {
  const { notePattern, oscType, params } = state.synth;
  if (!notePattern.trim()) return null;
  let pat = applyParamChain(note(notePattern).s(oscType), params);
  if (scopeToggle.checked) {
    // .scope() sets up the analyser node; our custom draw loop renders the waveform
    // Strudel's auto-created canvas is hidden via CSS
    pat = pat.scope();
  }
  return pat;
}

function buildPianoStrudelPattern() {
  const { grid, noteNames } = state.piano;
  const hasAnyNote = grid.some(row => row.some(v => v > 0));
  if (!hasAnyNote) return null;

  const preset = getPianoPreset();
  const oscType = preset ? preset.oscType : state.piano.oscType;

  const patterns = [];
  for (let row = 0; row < noteNames.length; row++) {
    if (!grid[row] || !grid[row].some(v => v > 0)) continue;
    const mini = pianoRowToMini(grid[row], row, noteNames);
    let pat = note(mini).s(oscType).clip(1);
    if (preset) pat = applyParamChain(pat, preset.params);
    patterns.push(pat);
  }

  if (patterns.length === 0) return null;
  if (patterns.length === 1) return patterns[0];
  return stack(...patterns);
}

function buildCurrentPattern() {
  if (state.mode === 'tap') {
    if (!state.tapGrid.some(Boolean)) return null;
    return buildTapStrudelPattern();
  }
  if (state.mode === 'seq') {
    return buildSeqStrudelPattern();
  }
  if (state.mode === 'piano') {
    return buildPianoStrudelPattern();
  }
  return buildSynthStrudelPattern();
}

// ── Copy ──

copyBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(patternText.textContent).then(() => {
    copyBtn.textContent = 'Copied!';
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
  });
});

// ── Strudel Playback ──

async function startPlayback() {
  // Ensure strudel is initialized BEFORE building patterns (s/stack/hush are global only after init)
  const ready = await ensureStrudel();
  if (!ready) {
    patternText.textContent = '// Error: Could not init audio. Click Play again.';
    return;
  }

  const pattern = buildCurrentPattern();
  if (!pattern) return;

  try {
    // cpm = cycles per minute. In @strudel/web 1.0.3, cpm runs at half
    // the expected rate, so we use bpm / 2 to get correct tempo.
    const bpm = state.mode === 'tap' ? getTapBpm()
      : state.mode === 'seq' ? getSeqBpm()
      : state.mode === 'piano' ? getPianoBpm()
      : state.synth.bpm;
    pattern.cpm(bpm / 2).play();

    state.playing = true;
    playBtn.classList.add('playing');
    playBtn.textContent = 'Playing';
    playBtn.disabled = true;
    stopPlaybackBtn.disabled = false;

    if (state.mode === 'seq') {
      startSeqPlayhead();
    }
    // Start scope draw loop if waveform toggle is on
    if (scopeToggle.checked && state.mode === 'synth') {
      setTimeout(startScopeDrawLoop, 200);
    }
  } catch (err) {
    console.error('Playback error:', err);
    patternText.textContent = `// Playback error: ${err.message}`;
  }
}

function stopPlayback() {
  try { hush(); } catch (e) { /* not initialized yet */ }
  state.playing = false;
  playBtn.classList.remove('playing');
  playBtn.textContent = 'Play';
  playBtn.disabled = false;
  stopPlaybackBtn.disabled = true;
  stopSeqPlayhead();
  stopScopeDrawLoop();
  clearScopeCanvas();
}

function startSeqPlayhead() {
  stopSeqPlayhead();
  const bpm = getSeqBpm();
  const steps = getSeqStepCount();
  const stepDuration = (60000 / bpm * 4) / steps;
  state.seqPlayhead = 0;
  state.seqPlaying = true;
  renderSeqTracks();

  let expectedTime = performance.now() + stepDuration;

  function tick() {
    if (!state.seqPlaying) return;
    const now = performance.now();
    const drift = now - expectedTime;
    state.seqPlayhead = (state.seqPlayhead + 1) % steps;
    renderSeqTracks();
    expectedTime += stepDuration;
    // Correct for drift so the visual stays locked to the audio clock
    const nextDelay = Math.max(0, stepDuration - drift);
    state.seqTimeout = setTimeout(tick, nextDelay);
  }

  state.seqTimeout = setTimeout(tick, stepDuration);
}

function stopSeqPlayhead() {
  if (state.seqTimeout) {
    clearTimeout(state.seqTimeout);
    state.seqTimeout = null;
  }
  // Legacy cleanup
  if (state.seqInterval) {
    clearInterval(state.seqInterval);
    state.seqInterval = null;
  }
  state.seqPlaying = false;
  state.seqPlayhead = -1;
}

playBtn.addEventListener('click', startPlayback);
stopPlaybackBtn.addEventListener('click', stopPlayback);

// ── Keyboard Handling ──

document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  e.preventDefault();

  if (state.mode === 'tap') {
    if (state.tapRecording) {
      recordTap();
    } else {
      // Start recording on first spacebar press
      startTapRecording();
      setTimeout(() => recordTap(), 0);
    }
  }
});

// ── Init ──

initTapGrid();
addSeqTrack('bd');
addSeqTrack('sd');
addSeqTrack('hh');
initPianoGrid();
initChordHelper();
renderPresetList();
renderSeqPatternList();
renderPianoPatternList();
updatePianoSoundOptions();
updatePattern();
