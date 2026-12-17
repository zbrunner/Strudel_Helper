# Strudel Tap Helper

**A visual music sketchpad for [Strudel](https://strudel.cc), the live-coding music environment.** Tap out a rhythm, click notes into a grid, or play chords on a piano roll, and the app writes the Strudel pattern code for you to paste into your live set.

Strudel patterns are written as code (for example `s("bd sd [~ bd] hh")`), which is hard to get right by ear. This tool lets you build the pattern by feel first and get the code second.

## Features

- **Tap Record** – hit the spacebar in time and your taps are quantized into a pattern at the BPM you choose.
- **Step Sequencer** – a drum grid with kick, snare, hi-hat, and more. Click to toggle steps, or click and drag to extend notes.
- **Piano Roll** – place melodic notes with scale snapping (major, minor, pentatonic, blues) and a chord helper that drops in whole chords.
- **The Lab** – adjust synth parameters (ADSR envelope, filters, delay, reverb, distortion, FM, pan) and hear the changes live.
- **Live waveform scope** – see the audio as it plays.
- **Pattern output** – generates ready-to-paste Strudel code with a one-click copy button.
- **Presets** – save and reload sounds and piano patterns; they persist in your browser between sessions.

## Tech

Plain JavaScript, HTML, and CSS, with no framework or build step. Audio playback uses the [`@strudel/web`](https://www.npmjs.com/package/@strudel/web) library and the TidalCycles Dirt-Samples drum kit. Presets are stored in `localStorage`.

## Running it

It's a static page, so any local web server works:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Click **Play** once to load the audio engine and samples (browsers require a click before playing sound).
