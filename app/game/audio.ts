import type { SaveData } from "./types";
import { midiFrequency, MUSIC_TRACKS } from "./music";
import type { MusicTrackId } from "./types";

class GardenAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private rotor?: OscillatorNode;
  private rotorGain?: GainNode;
  private musicGain?: GainNode;
  private musicTimer?: number;
  private musicStep = 0;
  private nextNoteTime = 0;
  private currentTrack: MusicTrackId = "cloud-drift";
  private ambience?: AudioBufferSourceNode;
  private ambienceGain?: GainNode;
  private settings = { ...{ music: 0.42, sfx: 0.75, ambience: 0.48, rotor: 0.36 }, muted: false };

  configure(save: Pick<SaveData, "volumes" | "muted">): void {
    this.settings = { ...save.volumes, muted: save.muted };
    if (this.master) this.master.gain.setTargetAtTime(save.muted ? 0 : 1, this.context!.currentTime, 0.03);
    if (this.rotorGain) this.rotorGain.gain.setTargetAtTime(save.volumes.rotor * 0.055, this.context!.currentTime, 0.06);
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(save.volumes.music * 0.34, this.context!.currentTime, 0.1);
    if (this.ambienceGain) this.ambienceGain.gain.setTargetAtTime(save.volumes.ambience * 0.07, this.context!.currentTime, 0.1);
  }

  async unlock(): Promise<void> {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.connect(this.context.destination);
      this.master.gain.value = this.settings.muted ? 0 : 1;
      this.startLoops();
    }
    if (this.context.state === "suspended") await this.context.resume();
  }

  setTrack(track: MusicTrackId): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.musicStep = 0;
    if (this.context) this.nextNoteTime = this.context.currentTime + 0.05;
  }

  getTrack(): MusicTrackId {
    return this.currentTrack;
  }

  private startLoops(): void {
    if (!this.context || !this.master) return;
    this.rotor = this.context.createOscillator();
    this.rotor.type = "triangle";
    this.rotor.frequency.value = 58;
    this.rotorGain = this.context.createGain();
    this.rotorGain.gain.value = this.settings.rotor * 0.055;
    this.rotor.connect(this.rotorGain).connect(this.master);
    this.rotor.start();
    this.musicGain = this.context.createGain();
    this.musicGain.gain.value = this.settings.music * 0.34;
    const musicFilter = this.context.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 2100;
    musicFilter.Q.value = 0.7;
    musicFilter.connect(this.musicGain).connect(this.master);
    this.nextNoteTime = this.context.currentTime + 0.08;
    this.musicTimer = window.setInterval(() => this.tickMusic(musicFilter), 35);
    const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (0.18 + Math.sin(i / 8000) * 0.08);
    this.ambience = this.context.createBufferSource();
    this.ambience.buffer = buffer;
    this.ambience.loop = true;
    this.ambienceGain = this.context.createGain();
    this.ambienceGain.gain.value = this.settings.ambience * 0.07;
    const filter = this.context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;
    this.ambience.connect(filter).connect(this.ambienceGain).connect(this.master);
    this.ambience.start();
  }

  private tickMusic(destination: AudioNode): void {
    if (!this.context || this.context.state !== "running") return;
    const track = MUSIC_TRACKS[this.currentTrack];
    const beat = 60 / track.bpm / 2;
    while (this.nextNoteTime < this.context.currentTime + 0.16) {
      const note = track.melody[this.musicStep % track.melody.length];
      if (note > 0) this.scheduleTone(note, this.nextNoteTime, beat * 0.78, track.wave, destination, 0.17);
      if (this.musicStep % 4 === 0) {
        const bass = track.bass[Math.floor(this.musicStep / 4) % track.bass.length];
        this.scheduleTone(bass, this.nextNoteTime, beat * 3.2, "sine", destination, 0.12);
      }
      this.musicStep += 1;
      this.nextNoteTime += beat;
    }
  }

  private scheduleTone(note: number, at: number, duration: number, wave: OscillatorType, destination: AudioNode, level: number): void {
    if (!this.context) return;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = midiFrequency(note);
    envelope.gain.setValueAtTime(0.001, at);
    envelope.gain.exponentialRampToValueAtTime(level, at + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + duration);
    oscillator.connect(envelope).connect(destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.03);
  }

  effect(kind: "collect" | "grow" | "shield" | "delivery" | "boost" | "prune" | "weather" | "crash" | "rescue"): void {
    if (!this.context || !this.master || this.settings.muted) return;
    const map = {
      collect: [660, 920, 0.12], grow: [330, 660, 0.25], shield: [520, 280, 0.35], delivery: [440, 880, 0.65],
      boost: [180, 720, 0.28], prune: [740, 260, 0.18], weather: [220, 170, 0.5], crash: [150, 52, 0.45], rescue: [500, 1040, 0.5],
    } as const;
    const [from, to, duration] = map[kind];
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = kind === "crash" ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(from, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(to, this.context.currentTime + duration);
    gain.gain.setValueAtTime(this.settings.sfx * 0.12, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(this.context.currentTime + duration);
  }
}

export const gardenAudio = new GardenAudio();
