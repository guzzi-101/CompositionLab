import { DURATION_TICKS, PITCH_FREQUENCIES, TICKS_PER_BEAT, TICKS_PER_MEASURE } from '../music/constants';
import type { DiatonicPitch, MeasureData } from '../music/types';

export interface PlaybackProgress {
  isPlaying: boolean;
  isPaused: boolean;
  measureIndex: number;
  tick: number; // fractional 0..16 within measure
  beatNumber: number; // 1..4 for metronome visual indicator
}

type ProgressCallback = (progress: PlaybackProgress) => void;
type EndCallback = () => void;

class MelodyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Scheduler state
  private isPlaying = false;
  private isPaused = false;
  private schedulerTimer: number | null = null;
  private rafId: number | null = null;

  private scoreMeasures: MeasureData[] = [];
  private bpm = 100;
  private startGlobalTick = 0; // total sixteenth ticks from start of piece
  private nextScheduledTick = 0;
  private playbackStartAudioTime = 0;
  private totalTicks = 0;

  private lastReportedBeat = -1;
  private onProgress: ProgressCallback | null = null;
  private onEnd: EndCallback | null = null;
  private pausedAtTick = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getSecondsPerTick(bpm: number): number {
    // 1 quarter note = 4 sixteenth ticks; seconds per quarter = 60 / bpm
    return 60 / bpm / TICKS_PER_BEAT;
  }

  /**
   * Warm acoustic-electric piano / marimba hybrid tone with crisp attack and gentle harmonic warmth.
   */
  public playNote(pitch: DiatonicPitch, durationSeconds = 0.55, startTime?: number, volume = 0.52): void {
    const ctx = this.ensureContext();
    const t0 = startTime ?? ctx.currentTime;
    const freq = PITCH_FREQUENCIES[pitch];

    const out = this.masterGain ?? ctx.destination;

    // Envelope gain
    const env = ctx.createGain();
    const release = Math.max(0.18, Math.min(durationSeconds * 0.96, 1.8));
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(volume * 0.42, t0 + Math.min(0.14, release * 0.45));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + release + 0.08);

    // Subtle low-pass filter for warm classroom-friendly tone
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 7), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.min(1800, freq * 3.1), t0 + release);

    // Fundamental triangle wave
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t0);

    // Soft octave-up sine overtone
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, t0);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.16, t0);
    overtoneGain.gain.exponentialRampToValueAtTime(0.01, t0 + release * 0.5);

    // Gentle body fundamental sine for fullness
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq, t0);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.35, t0);

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    osc3.connect(subGain);
    subGain.connect(filter);

    filter.connect(env);
    env.connect(out);

    const stopTime = t0 + release + 0.1;
    osc1.start(t0);
    osc2.start(t0);
    osc3.start(t0);
    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);
  }

  /**
   * Crisp woodblock metronome click. Beat 1 is accented higher and slightly louder.
   */
  public playMetronomeClick(isAccent: boolean, startTime?: number): void {
    const ctx = this.ensureContext();
    const t0 = startTime ?? ctx.currentTime;
    const out = this.masterGain ?? ctx.destination;

    // Resonant woodblock tone using rapid pitch drop
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const startFreq = isAccent ? 1240 : 880;
    const endFreq = isAccent ? 660 : 500;
    osc.frequency.setValueAtTime(startFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + 0.032);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isAccent ? 1450 : 1020, t0);
    filter.Q.setValueAtTime(3.2, t0);

    const env = ctx.createGain();
    const peak = isAccent ? 0.34 : 0.2;
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peak, t0 + 0.0025);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);

    osc.connect(filter);
    filter.connect(env);
    env.connect(out);

    osc.start(t0);
    osc.stop(t0 + 0.065);
  }

  /**
   * Subtle woody thud when trying to insert a note that doesn't fit in the current bar.
   */
  public playGentleBlockFeedback(): void {
    const ctx = this.ensureContext();
    const t0 = ctx.currentTime;
    const out = this.masterGain ?? ctx.destination;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, t0);
    osc.frequency.exponentialRampToValueAtTime(130, t0 + 0.09);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.18, t0 + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);

    osc.connect(env);
    env.connect(out);
    osc.start(t0);
    osc.stop(t0 + 0.12);
  }

  public setTempo(newBpm: number): void {
    if (newBpm === this.bpm) return;
    if (this.isPlaying && this.ctx) {
      // Smoothly re-anchor playbackStartAudioTime at current playhead position
      const now = this.ctx.currentTime;
      const oldSpt = this.getSecondsPerTick(this.bpm);
      const currentGlobalTick = this.startGlobalTick + (now - this.playbackStartAudioTime) / oldSpt;
      this.bpm = newBpm;
      const newSpt = this.getSecondsPerTick(newBpm);
      this.playbackStartAudioTime = now - (currentGlobalTick - this.startGlobalTick) * newSpt;
    } else {
      this.bpm = newBpm;
    }
  }

  private getEventAtGlobalTick(globalTick: number): { pitch: DiatonicPitch | null; isRest: boolean; durationTicks: number } | null {
    const measureIdx = Math.floor(globalTick / TICKS_PER_MEASURE);
    const localTick = globalTick % TICKS_PER_MEASURE;
    const measure = this.scoreMeasures[measureIdx];
    if (!measure) return null;

    let acc = 0;
    for (const ev of measure.events) {
      if (acc === localTick) {
        return { pitch: ev.pitch, isRest: ev.isRest, durationTicks: DURATION_TICKS[ev.duration] };
      }
      acc += DURATION_TICKS[ev.duration];
      if (acc > localTick) return null;
    }
    return null;
  }

  public play(
    measures: MeasureData[],
    bpm: number,
    fromMeasureIndex: number,
    fromTick: number,
    onProgress: ProgressCallback,
    onEnd: EndCallback
  ): void {
    this.stopTimersOnly();
    const ctx = this.ensureContext();

    this.scoreMeasures = measures;
    this.bpm = bpm;
    this.totalTicks = measures.length * TICKS_PER_MEASURE;
    this.onProgress = onProgress;
    this.onEnd = onEnd;

    let startTick: number;
    if (this.isPaused) {
      startTick = Math.max(0, Math.min(this.totalTicks - 1, Math.floor(this.pausedAtTick)));
    } else {
      startTick = Math.max(
        0,
        Math.min(this.totalTicks - 1, fromMeasureIndex * TICKS_PER_MEASURE + Math.floor(fromTick))
      );
    }

    this.isPlaying = true;
    this.isPaused = false;
    this.startGlobalTick = startTick;
    this.nextScheduledTick = startTick;
    this.lastReportedBeat = -1;
    // Tiny 40ms lead-in so Beat 1 click and Beat 1 note hit tightly together
    this.playbackStartAudioTime = ctx.currentTime + 0.04;

    this.runScheduler();
    this.schedulerTimer = window.setInterval(() => this.runScheduler(), 25);
    this.tickAnimation();
  }

  public pause(): void {
    if (!this.isPlaying || !this.ctx) return;
    const spt = this.getSecondsPerTick(this.bpm);
    const elapsed = Math.max(0, this.ctx.currentTime - this.playbackStartAudioTime);
    this.pausedAtTick = Math.min(this.totalTicks - 0.01, this.startGlobalTick + elapsed / spt);
    this.isPlaying = false;
    this.isPaused = true;
    this.stopTimersOnly();

    const measureIndex = Math.floor(this.pausedAtTick / TICKS_PER_MEASURE);
    const tick = this.pausedAtTick % TICKS_PER_MEASURE;
    this.onProgress?.({
      isPlaying: false,
      isPaused: true,
      measureIndex,
      tick,
      beatNumber: Math.floor(tick / TICKS_PER_BEAT) + 1,
    });
  }

  public stop(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.pausedAtTick = 0;
    this.lastReportedBeat = -1;
    this.stopTimersOnly();
    this.onProgress?.({
      isPlaying: false,
      isPaused: false,
      measureIndex: 0,
      tick: 0,
      beatNumber: 0,
    });
  }

  private stopTimersOnly(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private runScheduler(): void {
    if (!this.isPlaying || !this.ctx) return;
    const spt = this.getSecondsPerTick(this.bpm);
    const lookAheadSec = 0.14;
    const currentAudioTime = this.ctx.currentTime;

    while (this.nextScheduledTick < this.totalTicks) {
      const eventTime = this.playbackStartAudioTime + (this.nextScheduledTick - this.startGlobalTick) * spt;
      if (eventTime > currentAudioTime + lookAheadSec) {
        break;
      }

      // Schedule ALWAYS-ON woodblock metronome on every quarter-note beat
      if (this.nextScheduledTick % TICKS_PER_BEAT === 0) {
        const beatInMeasure = (this.nextScheduledTick % TICKS_PER_MEASURE) / TICKS_PER_BEAT;
        this.playMetronomeClick(beatInMeasure === 0, Math.max(currentAudioTime, eventTime));
      }

      // Schedule melody note if an event starts at this exact tick
      const ev = this.getEventAtGlobalTick(this.nextScheduledTick);
      if (ev && !ev.isRest && ev.pitch) {
        const durSec = ev.durationTicks * spt;
        this.playNote(ev.pitch, durSec, Math.max(currentAudioTime, eventTime), 0.56);
      }

      this.nextScheduledTick += 1;
    }
  }

  private tickAnimation = (): void => {
    if (!this.isPlaying || !this.ctx) return;

    const spt = this.getSecondsPerTick(this.bpm);
    const elapsed = this.ctx.currentTime - this.playbackStartAudioTime;
    const currentGlobalTick = this.startGlobalTick + Math.max(0, elapsed) / spt;

    if (currentGlobalTick >= this.totalTicks) {
      this.stop();
      this.onEnd?.();
      return;
    }

    const measureIndex = Math.floor(currentGlobalTick / TICKS_PER_MEASURE);
    const tick = currentGlobalTick % TICKS_PER_MEASURE;
    const beatNumber = Math.floor(tick / TICKS_PER_BEAT) + 1;

    if (elapsed >= 0 || this.lastReportedBeat === -1) {
      this.lastReportedBeat = beatNumber;
      this.onProgress?.({
        isPlaying: true,
        isPaused: false,
        measureIndex,
        tick,
        beatNumber,
      });
    }

    this.rafId = window.requestAnimationFrame(this.tickAnimation);
  };
}

export const audioEngine = new MelodyAudioEngine();
