/** The steps of the scale, in half tones. */
const SCALE = [0, 2, 4, 7, 9];

/** The tone of a note that stands on `step`, higher on the staff is higher. */
export function frequencyOf(step: number): number {
  const place = Math.round(12 - step);
  const octave = Math.floor(place / 5);
  return 196 * 2 ** ((12 * octave + SCALE[place - 5 * octave]) / 12);
}

interface Sound {
  tone: (_frequency: number, _seconds: number) => void;
  end: () => void;
}

const SILENCE: Sound = { tone: () => {}, end: () => {} };

let context: AudioContext | undefined;

/** Call it from a press: browsers keep a page silent until then. */
export function openSound(): Sound {
  let audio: AudioContext;
  try {
    audio = context ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch {
    return SILENCE;
  }
  const out = audio.createGain();
  out.connect(audio.destination);

  return {
    tone(frequency, seconds) {
      const start = audio.currentTime;
      const end = start + seconds;
      const loudness = audio.createGain();
      loudness.gain.setValueAtTime(0, start);
      loudness.gain.linearRampToValueAtTime(0.13, start + 0.015);
      loudness.gain.exponentialRampToValueAtTime(0.0008, end);
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1500;
      filter.connect(loudness).connect(out);
      const overtone = audio.createGain();
      overtone.gain.value = 0.25;
      overtone.connect(filter);

      const play = (type: OscillatorType, pitch: number, target: AudioNode) => {
        const source = audio.createOscillator();
        source.type = type;
        source.frequency.value = pitch;
        source.connect(target);
        source.start(start);
        source.stop(end + 0.05);
      };
      play("triangle", frequency, filter);
      play("sine", frequency * 2, overtone);
    },
    end() {
      const now = audio.currentTime;
      out.gain.setValueAtTime(1, now);
      out.gain.linearRampToValueAtTime(0, now + 0.1);
    },
  };
}
