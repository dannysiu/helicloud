import type { SaveData } from "./types";

class GardenAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private rotor?: OscillatorNode;
  private rotorGain?: GainNode;
  private music?: OscillatorNode;
  private musicGain?: GainNode;
  private ambience?: AudioBufferSourceNode;
  private ambienceGain?: GainNode;
  private settings = { ...{ music: 0.42, sfx: 0.75, ambience: 0.48, rotor: 0.36 }, muted: false };

  configure(save: Pick<SaveData, "volumes" | "muted">): void {
    this.settings = { ...save.volumes, muted: save.muted };
    if (this.master) this.master.gain.setTargetAtTime(save.muted ? 0 : 1, this.context!.currentTime, 0.03);
    if (this.rotorGain) this.rotorGain.gain.setTargetAtTime(save.volumes.rotor * 0.055, this.context!.currentTime, 0.06);
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(save.volumes.music * 0.025, this.context!.currentTime, 0.1);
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

  private startLoops(): void {
    if (!this.context || !this.master) return;
    this.rotor = this.context.createOscillator();
    this.rotor.type = "triangle";
    this.rotor.frequency.value = 58;
    this.rotorGain = this.context.createGain();
    this.rotorGain.gain.value = this.settings.rotor * 0.055;
    this.rotor.connect(this.rotorGain).connect(this.master);
    this.rotor.start();
    this.music = this.context.createOscillator();
    this.music.type = "sine";
    this.music.frequency.value = 110;
    this.musicGain = this.context.createGain();
    this.musicGain.gain.value = this.settings.music * 0.025;
    const musicFilter = this.context.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 340;
    this.music.connect(musicFilter).connect(this.musicGain).connect(this.master);
    this.music.start();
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
