import type { SynergyId } from './synergies';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastShotAt = 0;
  private lastHitAt = 0;
  private lastConduitArcPulseAt = 0;
  private lastSynergyProcAt: Partial<Record<SynergyId, number>> = {};

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public playShot(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastShotAt < 0.065) return;
    this.lastShotAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760 + Math.random() * 90, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playHit(crit = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHitAt < 0.04) return;
    this.lastHitAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = crit ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(crit ? 520 : 280 + Math.random() * 70, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);

    gain.gain.setValueAtTime(crit ? 0.06 : 0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playKill(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.11);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /**
   * Tuning Spear drop audio for The Conduit.
   * Full/deeper harmonic thump + chime when the instant burst heal fires (`burstReady = true`),
   * or a lighter muted chime when `totemBurstHealCd > 0` (`burstReady = false`).
   */
  public playTotemDeploy(burstReady = true): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tuning Spear landing thump (deeper & fuller when burst heal is ready)
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(burstReady ? 142 : 178, now);
    thump.frequency.exponentialRampToValueAtTime(burstReady ? 44 : 76, now + (burstReady ? 0.24 : 0.14));
    thumpGain.gain.setValueAtTime(burstReady ? 0.22 : 0.095, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + (burstReady ? 0.26 : 0.16));
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + (burstReady ? 0.28 : 0.18));

    if (burstReady) {
      // Warm lower harmonic foundation underneath the chime
      const harm = ctx.createOscillator();
      const harmGain = ctx.createGain();
      harm.type = 'sine';
      harm.frequency.setValueAtTime(165, now);
      harm.frequency.exponentialRampToValueAtTime(165 * 1.04, now + 0.38);
      harmGain.gain.setValueAtTime(0.1, now);
      harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      harm.connect(harmGain);
      harmGain.connect(ctx.destination);
      harm.start(now);
      harm.stop(now + 0.42);
    }

    // Brass-gold / cyan harmonic tuning chime (softer & lighter when burst heal is on CD)
    const freqs = burstReady ? [330, 495, 660] : [392, 587.33];
    const chimeGainPeak = burstReady ? 0.08 : 0.042;
    const chimeDur = burstReady ? 0.32 : 0.19;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.042);
      osc.frequency.exponentialRampToValueAtTime(f * (burstReady ? 1.12 : 1.04), now + idx * 0.042 + chimeDur);
      gain.gain.setValueAtTime(chimeGainPeak, now + idx * 0.042);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.042 + chimeDur + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.042);
      osc.stop(now + idx * 0.042 + chimeDur + 0.06);
    });
  }

  /** Crisp rising electric harmonic chime when Conduit's Sanctuary Totem reaches max (3) Resonance Charge pips. */
  public playConduitChargeMax(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 1046.5];
    notes.forEach((freq, i) => {
      const start = now + i * 0.045;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'triangle' : 'sine';
      overtone.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.035, start + 0.18);
      overtone.frequency.setValueAtTime(freq * 2, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(i === 2 ? 0.09 : 0.072, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      const oGain = ctx.createGain();
      oGain.gain.setValueAtTime(0.028, start);
      oGain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
      osc.connect(gain);
      overtone.connect(oGain);
      gain.connect(ctx.destination);
      oGain.connect(ctx.destination);
      osc.start(start);
      overtone.start(start);
      osc.stop(start + 0.26);
      overtone.stop(start + 0.17);
    });
  }

  /** Snappy high-voltage railgun crack (white-core electric snap + quick pitch drop) for empowered Arc Rail shots. */
  public playConduitArcRail(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. White-core electric crackle snap
    const dur = 0.065;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.0);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(4200, now);
    bpf.frequency.exponentialRampToValueAtTime(1400, now + dur);
    bpf.Q.value = 2.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bpf);
    bpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);

    // 2. Quick high-voltage railgun pitch drop
    const zap = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const zGain = ctx.createGain();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(2200, now);
    zap.frequency.exponentialRampToValueAtTime(420, now + 0.095);
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(4800, now);
    zGain.gain.setValueAtTime(0.085, now);
    zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    zap.connect(lpf);
    lpf.connect(zGain);
    zGain.connect(ctx.destination);
    zap.start(now);
    zap.stop(now + 0.11);

    // 3. Punchy low rail body kick
    const kick = ctx.createOscillator();
    const kGain = ctx.createGain();
    kick.type = 'triangle';
    kick.frequency.setValueAtTime(310, now);
    kick.frequency.exponentialRampToValueAtTime(85, now + 0.06);
    kGain.gain.setValueAtTime(0.09, now);
    kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    kick.connect(kGain);
    kGain.connect(ctx.destination);
    kick.start(now);
    kick.stop(now + 0.07);
  }

  /** Deep resonant bass thoom layered with a bright cyan electric crackle for Cataclysm Arc totem cooldown reset. */
  public playConduitSuperReset(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Deep resonant bass thoom
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(118, now);
    bass.frequency.exponentialRampToValueAtTime(30, now + 0.38);
    bGain.gain.setValueAtTime(0.28, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    bass.connect(bGain);
    bGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.44);

    // 2. Resonant cyan fifth shimmer
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(660, now);
    chime.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    cGain.gain.setValueAtTime(0.001, now);
    cGain.gain.linearRampToValueAtTime(0.07, now + 0.015);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    chime.connect(cGain);
    cGain.connect(ctx.destination);
    chime.start(now);
    chime.stop(now + 0.3);

    // 3. Bright cyan electric crackle
    const dur = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.65);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(2800, now);
    bpf.frequency.exponentialRampToValueAtTime(680, now + dur);
    bpf.Q.value = 1.9;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bpf);
    bpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);
  }

  /**
   * Conduit Resonance dash-release pulse sound (debounced to 80ms).
   * Low whump + rising electric zip + pip-scaled resolve chime (+ crackle tail at pip 3).
   */
  public playConduitArcPulse(pips: 1 | 2 | 3): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastConduitArcPulseAt < 0.08) return;
    this.lastConduitArcPulseAt = now;

    // 1. Low "whump": triangle 120Hz -> 40Hz over 0.2s, gain 0.16 + 0.03 * pips
    const whump = ctx.createOscillator();
    const wGain = ctx.createGain();
    whump.type = 'triangle';
    whump.frequency.setValueAtTime(120, now);
    whump.frequency.exponentialRampToValueAtTime(40, now + 0.2);
    wGain.gain.setValueAtTime(0.16 + 0.03 * pips, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    whump.connect(wGain);
    wGain.connect(ctx.destination);
    whump.start(now);
    whump.stop(now + 0.22);

    // 2. Rising electric "zip": sawtooth through bandpass 600Hz -> 3200Hz over 0.14s
    const zip = ctx.createOscillator();
    const zBpf = ctx.createBiquadFilter();
    const zGain = ctx.createGain();
    zip.type = 'sawtooth';
    zip.frequency.setValueAtTime(220, now);
    zip.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    zBpf.type = 'bandpass';
    zBpf.frequency.setValueAtTime(600, now);
    zBpf.frequency.exponentialRampToValueAtTime(3200, now + 0.14);
    zBpf.Q.value = 2.4;
    zGain.gain.setValueAtTime(0.001, now);
    zGain.gain.linearRampToValueAtTime(0.085, now + 0.015);
    zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);
    zip.connect(zBpf);
    zBpf.connect(zGain);
    zGain.connect(ctx.destination);
    zip.start(now);
    zip.stop(now + 0.15);

    // 3. Bright resolve chime: 659Hz (pip 1), 784Hz (pip 2), 3-note arp 523/784/1047 (pip 3)
    const notes = pips === 1 ? [659] : pips === 2 ? [784] : [523, 784, 1047];
    const step = 0.045;
    notes.forEach((freq, idx) => {
      const t0 = now + idx * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(pips === 3 ? 0.1 : 0.11, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + (pips === 3 ? 0.2 : 0.24));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + (pips === 3 ? 0.22 : 0.26));
    });

    // 4. Pip 3 short noise crackle tail (0.18s)
    if (pips === 3) {
      const dur = 0.18;
      const tailStart = now + 0.06;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.85);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.setValueAtTime(2400, tailStart);
      bpf.frequency.exponentialRampToValueAtTime(900, tailStart + dur);
      bpf.Q.value = 1.8;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.11, tailStart);
      nGain.gain.exponentialRampToValueAtTime(0.001, tailStart + dur);
      noise.connect(bpf);
      bpf.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(tailStart);
      noise.stop(tailStart + dur + 0.01);
    }
  }

  /**
   * Layered audio cue for Conduit Resonance Overload Super (totalPips >= 1).
   * Layered on top of playSuperBlast; scaled by min(totalPips, 6) / 6.
   */
  public playConduitOverload(totalPips: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const scale = Math.min(Math.max(1, totalPips), 6) / 6;
    const now = ctx.currentTime;

    // 1. Instant 0.12s downward "snap" (1800Hz -> 300Hz) at t = 0
    const snapDur = 0.12;
    const snapSize = Math.floor(ctx.sampleRate * snapDur);
    const snapBuf = ctx.createBuffer(1, snapSize, ctx.sampleRate);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapSize; i++) {
      snapData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / snapSize, 1.45);
    }
    const snap = ctx.createBufferSource();
    snap.buffer = snapBuf;
    const snapBpf = ctx.createBiquadFilter();
    snapBpf.type = 'bandpass';
    snapBpf.frequency.setValueAtTime(1800, now);
    snapBpf.frequency.exponentialRampToValueAtTime(300, now + snapDur);
    snapBpf.Q.value = 1.6;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.18 * scale, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + snapDur);
    snap.connect(snapBpf);
    snapBpf.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now);
    snap.stop(now + snapDur + 0.01);

    // 2. Sub boom at t = 0.04: sine 70Hz -> 28Hz over 0.6s, gain 0.2 * scale
    const boomStart = now + 0.04;
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(70, boomStart);
    boom.frequency.exponentialRampToValueAtTime(28, boomStart + 0.6);
    boomGain.gain.setValueAtTime(0.2 * scale, boomStart);
    boomGain.gain.exponentialRampToValueAtTime(0.001, boomStart + 0.62);
    boom.connect(boomGain);
    boomGain.connect(ctx.destination);
    boom.start(boomStart);
    boom.stop(boomStart + 0.64);

    // 3. Rising 3-note brass-gold chord (392 / 523 / 784 Hz), stacked 40ms apart, triangle, 0.5s decay
    const chord = [392, 523, 784];
    chord.forEach((freq, idx) => {
      const t0 = boomStart + idx * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.095 * scale, t0 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.52);
    });
  }

  private lastMoltenImpactAt = 0;

  /** Weighty low-mid metallic thump-bang for Firewall's empowered Slag Rounds and post-Ram molten rounds. */
  public playFirewallSlagShot(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Heavy low-mid slug thump
    const slug = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    slug.type = 'sawtooth';
    slug.frequency.setValueAtTime(190, now);
    slug.frequency.exponentialRampToValueAtTime(52, now + 0.13);
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(680, now);
    gain.gain.setValueAtTime(0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    slug.connect(lpf);
    lpf.connect(gain);
    gain.connect(ctx.destination);
    slug.start(now);
    slug.stop(now + 0.15);

    // 2. Metallic brass chamber bang
    const metal = ctx.createOscillator();
    const mBpf = ctx.createBiquadFilter();
    const mGain = ctx.createGain();
    metal.type = 'square';
    metal.frequency.setValueAtTime(420, now);
    metal.frequency.exponentialRampToValueAtTime(185, now + 0.055);
    mBpf.type = 'bandpass';
    mBpf.frequency.setValueAtTime(920, now);
    mBpf.Q.value = 3.2;
    mGain.gain.setValueAtTime(0.07, now);
    mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    metal.connect(mBpf);
    mBpf.connect(mGain);
    mGain.connect(ctx.destination);
    metal.start(now);
    metal.stop(now + 0.065);

    // 3. Punchy mid-range powder crack
    const dur = 0.075;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.9);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(860, now);
    bpf.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bpf);
    bpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);
  }

  /** Short crisp brass-spark clink/zip when a bolt punches through an Aegis Barricade to consume a Kinetic stack. */
  public playFirewallApertureCharge(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crisp metallic brass clink
    const clink = ctx.createOscillator();
    const cGain = ctx.createGain();
    clink.type = 'triangle';
    clink.frequency.setValueAtTime(1680, now);
    clink.frequency.exponentialRampToValueAtTime(2480, now + 0.042);
    cGain.gain.setValueAtTime(0.001, now);
    cGain.gain.linearRampToValueAtTime(0.09, now + 0.004);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    clink.connect(cGain);
    cGain.connect(ctx.destination);
    clink.start(now);
    clink.stop(now + 0.08);

    // 2. Quick spark zip
    const dur = 0.048;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.3);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.setValueAtTime(2600, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.085, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(hpf);
    hpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);
  }

  /** Crunchy sizzling burst + metallic scatter for Firewall Shatter Spall molten shrapnel cones. */
  public playFirewallMoltenShrapnel(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crunchy sizzling noise burst
    const dur = 0.16;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(2900, now);
    bpf.frequency.exponentialRampToValueAtTime(780, now + dur);
    bpf.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.15, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bpf);
    bpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.015);

    // 2. Metallic shrapnel scatter pings (3 quick staggered high ticks)
    const pings = [1180, 1560, 980];
    pings.forEach((freq, i) => {
      const start = now + i * 0.022;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.58, start + 0.055);
      gain.gain.setValueAtTime(0.075, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.065);
    });
  }

  /** Heavy molten slug impact thump (throttled at 45ms). */
  public playMoltenImpact(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastMoltenImpactAt < 0.045) return;
    this.lastMoltenImpactAt = now;

    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.085);
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(620, now);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playTotemHeal(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523, now);
    osc.frequency.exponentialRampToValueAtTime(784, now + 0.14);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSuperBlast(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep thunder drop
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(175, now);
    bass.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    bassGain.gain.setValueAtTime(0.16, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    bass.connect(bassGain);
    bassGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.5);

    // Filtered noise crackle
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.4);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.value = 0.9;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.35);

    // Electric chime overtone
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(1100, now);
    shimmer.frequency.exponentialRampToValueAtTime(220, now + 0.32);
    shimmerGain.gain.setValueAtTime(0.08, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now);
    shimmer.stop(now + 0.35);
  }

  /** Heavy low-end metallic thud + bassy magnetic hum for Compiler Kill-Switch Barrage. */
  public playCompilerKillSwitch(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Heavy metallic sub-bass lock-in thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(128, now);
    thud.frequency.exponentialRampToValueAtTime(32, now + 0.32);
    thudGain.gain.setValueAtTime(0.24, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.38);

    // 2. Low-passed metallic clang burst
    const clangDur = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * clangDur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.0);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(420, now);
    lpf.frequency.exponentialRampToValueAtTime(140, now + clangDur);
    lpf.Q.value = 3.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + clangDur);
    noise.connect(lpf);
    lpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + clangDur + 0.02);

    // 3. Sustained bassy magnetic coil hum (low frequencies only, zero high whine)
    const humA = ctx.createOscillator();
    const humB = ctx.createOscillator();
    const humFilter = ctx.createBiquadFilter();
    const humGain = ctx.createGain();
    humA.type = 'sawtooth';
    humB.type = 'square';
    humA.frequency.setValueAtTime(58, now);
    humA.frequency.linearRampToValueAtTime(52, now + 1.1);
    humB.frequency.setValueAtTime(87, now);
    humB.frequency.linearRampToValueAtTime(78, now + 1.1);
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(220, now);
    humFilter.Q.value = 2.0;
    humGain.gain.setValueAtTime(0.001, now);
    humGain.gain.linearRampToValueAtTime(0.09, now + 0.08);
    humGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    humA.connect(humFilter);
    humB.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(ctx.destination);
    humA.start(now);
    humB.start(now);
    humA.stop(now + 1.18);
    humB.stop(now + 1.18);
  }

  /**
   * Quick, smooth downward phase-whoosh / low-pass sweep when The Glitch drops a decoy
   * and slips into Phase Stealth.
   */
  public playGlitchPhaseStealthDrop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Smooth low-pass swept noise whoosh dropping downward
    const dur = 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(2400, now);
    lpf.frequency.exponentialRampToValueAtTime(170, now + dur);
    lpf.Q.value = 3.2;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.18, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(lpf);
    lpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);

    // 2. Silky downward phase sine sweep (feels like dropping off the grid)
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    const oFilter = ctx.createBiquadFilter();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(105, now + 0.22);
    oFilter.type = 'lowpass';
    oFilter.frequency.setValueAtTime(1100, now);
    oFilter.frequency.exponentialRampToValueAtTime(260, now + 0.22);
    oGain.gain.setValueAtTime(0.001, now);
    oGain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

    osc.connect(oFilter);
    oFilter.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /**
   * Crisp high-tech digital tear / metallic slice chime for The Glitch hitting Corrupted targets
   * during Dash, synchronized to the 0.038s hit-stop frame.
   */
  public playGlitchSliceChime(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sharp digital slice noise transient
    const sliceDur = 0.085;
    const bufferSize = Math.floor(ctx.sampleRate * sliceDur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(3400, now);
    bpf.frequency.exponentialRampToValueAtTime(640, now + sliceDur);
    bpf.Q.value = 3.8;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + sliceDur);

    noise.connect(bpf);
    bpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + sliceDur + 0.01);

    // 2. Metallic digital-tear transient (fast stepped downward sawtooth edge)
    const tear = ctx.createOscillator();
    const tearFilter = ctx.createBiquadFilter();
    const tearGain = ctx.createGain();
    tear.type = 'sawtooth';
    tear.frequency.setValueAtTime(2150, now);
    tear.frequency.exponentialRampToValueAtTime(340, now + 0.055);
    tearFilter.type = 'bandpass';
    tearFilter.frequency.setValueAtTime(2200, now);
    tearFilter.Q.value = 4.5;
    tearGain.gain.setValueAtTime(0.11, now);
    tearGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    tear.connect(tearFilter);
    tearFilter.connect(tearGain);
    tearGain.connect(ctx.destination);
    tear.start(now);
    tear.stop(now + 0.065);

    // 3. High-frequency digital crystal chime (two pure sine overtones at 1320Hz & 1760Hz)
    const chimeDur = 0.22;
    const freqs = [1320, 1760];
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + chimeDur);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + chimeDur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + chimeDur + 0.02);
    }

    // 4. Crisp punchy sub transient for physical blade impact
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(380, now);
    sub.frequency.exponentialRampToValueAtTime(90, now + 0.07);
    sGain.gain.setValueAtTime(0.22, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    sub.connect(sGain);
    sGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.08);
  }

  private lastGlitchOrbTickMs = 0;

  /**
   * Punchy, low sub-bass thump-pop for Glitch Phase Purge shockwaves and decoy detonations.
   */
  public playGlitchPhasePop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sub-bass thump dropping smoothly into low punch
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(132, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.19);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.22);

    // 2. Crisp short hollow pop transient
    const pop = ctx.createOscillator();
    const popGain = ctx.createGain();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(640, now);
    pop.frequency.exponentialRampToValueAtTime(160, now + 0.05);
    popGain.gain.setValueAtTime(0.14, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    pop.connect(popGain);
    popGain.connect(ctx.destination);
    pop.start(now);
    pop.stop(now + 0.06);

    // 3. Subtle filtered crackle burst
    const dur = 0.09;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.4);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(980, now);
    bpf.frequency.exponentialRampToValueAtTime(320, now + dur);
    bpf.Q.value = 1.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.1, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bpf);
    bpf.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);
  }

  /**
   * Soft higher-pitched crystalline tick when Phase Purge / Chain Leak impacts a target.
   * Throttled to 35ms so dense cascades stay crisp without clipping.
   */
  public playGlitchOrbTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastGlitchOrbTickMs < 35) return;
    this.lastGlitchOrbTickMs = nowMs;

    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 1520 + (Math.random() - 0.5) * 180;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playDash(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp phase-whoosh sweep using short filtered noise
    const dur = 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + dur);
    filter.Q.value = 1.4;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.14, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.01);

    // Tight punchy kinetic snap underneath
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playPlayerDamage(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playWaveClear(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n, now + i * 0.06);
      gain.gain.setValueAtTime(0.065, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.3);
    });
  }

  public playLootPick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 1046.5];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + i * 0.055);
      gain.gain.setValueAtTime(0.08, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.28);
    });
  }

  private popTickActiveVoices = 0;
  private popTickNextTime = 0;

  /** Soft chest-orb first-bounce tick: pickup sound at 40% volume, staggered 30ms, max 4 voices. */
  public playOrbPopTick(): void {
    if (this.popTickActiveVoices >= 4) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const startAt = Math.max(now, this.popTickNextTime);
    this.popTickNextTime = startAt + 0.03;
    this.popTickActiveVoices += 1;

    const notes = [523.25, 659.25, 1046.5];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = startAt + i * 0.055;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, t0);
      gain.gain.setValueAtTime(0.08 * 0.4, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (i === notes.length - 1) {
        osc.onended = () => {
          this.popTickActiveVoices = Math.max(0, this.popTickActiveVoices - 1);
        };
      }
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });
  }

  /**
   * Orphaned Stabilizer cheat-death time-stop audio:
   *  - t=0 (lead frame): sine 220Hz -> 30Hz over 0.2s through lowpass 2400Hz -> 200Hz
   *  - t=0.2s (freeze end): 2kHz square clock-tick (12ms) + sub boom (80 -> 32Hz, 0.5s)
   *    + rising glass-chime triad (523/784/1047Hz, 0.6s decay)
   */
  public playStasisFreeze(freezeSec = 0.2): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Lead-frame time-stop drop
    const dropOsc = ctx.createOscillator();
    const dropFilter = ctx.createBiquadFilter();
    const dropGain = ctx.createGain();
    dropOsc.type = 'sine';
    dropOsc.frequency.setValueAtTime(220, now);
    dropOsc.frequency.exponentialRampToValueAtTime(30, now + 0.2);
    dropFilter.type = 'lowpass';
    dropFilter.frequency.setValueAtTime(2400, now);
    dropFilter.frequency.exponentialRampToValueAtTime(200, now + 0.2);
    dropGain.gain.setValueAtTime(0.22, now);
    dropGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    dropOsc.connect(dropFilter);
    dropFilter.connect(dropGain);
    dropGain.connect(ctx.destination);
    dropOsc.start(now);
    dropOsc.stop(now + 0.24);

    // Freeze-end cues
    const rel = now + Math.max(0.05, freezeSec);

    // Bright clock-tick (square, 2kHz, 12ms)
    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'square';
    tickOsc.frequency.setValueAtTime(2000, rel);
    tickGain.gain.setValueAtTime(0.1, rel);
    tickGain.gain.exponentialRampToValueAtTime(0.001, rel + 0.012);
    tickOsc.connect(tickGain);
    tickGain.connect(ctx.destination);
    tickOsc.start(rel);
    tickOsc.stop(rel + 0.015);

    // Sub boom (sine 80Hz -> 32Hz, 0.5s, gain 0.2)
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(80, rel);
    boomOsc.frequency.exponentialRampToValueAtTime(32, rel + 0.5);
    boomGain.gain.setValueAtTime(0.2, rel);
    boomGain.gain.exponentialRampToValueAtTime(0.001, rel + 0.52);
    boomOsc.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomOsc.start(rel);
    boomOsc.stop(rel + 0.54);

    // Rising glass-chime triad (523 / 784 / 1047 Hz, 0.6s decay)
    [523, 784, 1047].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = rel + i * 0.035;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.62);
    });
  }

  public playBossTelegraph(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.45);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playArcChargeHum(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.72);
    osc2.frequency.setValueAtTime(330, now);
    osc2.frequency.exponentialRampToValueAtTime(880, now + 0.72);
    gain.gain.setValueAtTime(0.008, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.8);
    osc2.stop(now + 0.8);
  }

  public playBossDash(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.28);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playBossSummon(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 293.66, 392].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + i * 0.06 + 0.25);
      gain.gain.setValueAtTime(0.06, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.3);
    });
  }

  public playBossDefeat(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [196, 261.63, 329.63, 392, 523.25, 659.25];
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(n, now + i * 0.075);
      gain.gain.setValueAtTime(i < 2 ? 0.07 : 0.08, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.52);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.55);
    });
  }

  private lastKeyTickAt = 0;

  public playKeyTick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastKeyTickAt < 0.055) return;
    this.lastKeyTickAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.018);

    gain.gain.setValueAtTime(0.014, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
  }

  public playHarmonicLock(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Steady resonant cyan/gold fifth-plus-octave chord
    const freqs = [293.66, 440, 587.33, 880];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.96, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f, now + idx * 0.04 + 0.16);
      gain.gain.setValueAtTime(0.0008, now + idx * 0.04);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.075 : 0.05, now + idx * 0.04 + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + 1.0);
    });
  }

  public playTetherSnap(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Harsh descending metallic rip
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.34);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);

    // Static fracture burst
    const dur = 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.3);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + dur);
    filter.Q.value = 1.1;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  }

  public playHubSettle(intact: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (intact) {
      // Soft hydraulic settle + warm low chime
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(140, now);
      sub.frequency.exponentialRampToValueAtTime(52, now + 0.28);
      subGain.gain.setValueAtTime(0.075, now);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.34);

      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(587.33, now + 0.04);
      cGain.gain.setValueAtTime(0.045, now + 0.04);
      cGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
      chime.connect(cGain);
      cGain.connect(ctx.destination);
      chime.start(now + 0.04);
      chime.stop(now + 0.58);
    } else {
      // Dull heavy thud hitting the hub floor empty-handed
      const thud = ctx.createOscillator();
      const tGain = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(115, now);
      thud.frequency.exponentialRampToValueAtTime(34, now + 0.22);
      tGain.gain.setValueAtTime(0.14, now);
      tGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
      thud.connect(tGain);
      tGain.connect(ctx.destination);
      thud.start(now);
      thud.stop(now + 0.28);
    }
  }

  /** Distinct 2-note harmonic chime played when completing a Perk Synergy pair. */
  public playSynergyUnlock(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [587.33, 880]; // D5 -> A5 fifth harmonic lock
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.11;
      const body = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      const shimGain = ctx.createGain();

      body.type = 'sine';
      body.frequency.setValueAtTime(freq, start);
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.42);

      shimGain.gain.setValueAtTime(0.001, start);
      shimGain.gain.linearRampToValueAtTime(0.032, start + 0.02);
      shimGain.gain.exponentialRampToValueAtTime(0.0008, start + 0.3);

      body.connect(gain);
      shimmer.connect(shimGain);
      gain.connect(ctx.destination);
      shimGain.connect(ctx.destination);

      body.start(start);
      shimmer.start(start);
      body.stop(start + 0.44);
      shimmer.stop(start + 0.32);
    });
  }

  /** Subtle, throttled combat proc audio cue (~150ms per-synergy cooldown). */
  public playSynergyProc(id: SynergyId): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const last = this.lastSynergyProcAt[id] ?? -Infinity;
    if (now - last < 0.15) return;
    this.lastSynergyProcAt[id] = now;

    if (id === 'thermal-shock' || id === 'hive-barrage') {
      // Crisp icy shatter snap: high-passed micro-noise + crystalline descending ping
      const dur = 0.065;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const hpf = ctx.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.frequency.setValueAtTime(id === 'hive-barrage' ? 2800 : 2400, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.055, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      noise.connect(hpf);
      hpf.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.01);

      const ping = ctx.createOscillator();
      const pGain = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(id === 'hive-barrage' ? 1950 : 1680, now);
      ping.frequency.exponentialRampToValueAtTime(920, now + 0.075);
      pGain.gain.setValueAtTime(0.04, now);
      pGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
      ping.connect(pGain);
      pGain.connect(ctx.destination);
      ping.start(now);
      ping.stop(now + 0.085);
    } else if (id === 'slag-and-shrapnel') {
      // Heavy molten crack: punchy low-mid transient + gritty bandpass snap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.095);
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(680, now);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.105);

      const dur = 0.055;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.setValueAtTime(950, now);
      bpf.Q.value = 1.6;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.06, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      noise.connect(bpf);
      bpf.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.01);
    } else if (id === 'recursive-crash') {
      // Glitch-pop: quick 2-step bit-like pitch hop
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.setValueAtTime(1180, now + 0.028);
      osc.frequency.exponentialRampToValueAtTime(310, now + 0.085);
      gain.gain.setValueAtTime(0.042, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (id === 'stormfront') {
      // Crisp arc snap: tight bandpass crackle + sharp high zap
      const dur = 0.045;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.0);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.setValueAtTime(3200, now);
      bpf.Q.value = 2.0;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.05, now);
      nGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      noise.connect(bpf);
      bpf.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.01);

      const zap = ctx.createOscillator();
      const zGain = ctx.createGain();
      zap.type = 'triangle';
      zap.frequency.setValueAtTime(1320, now);
      zap.frequency.exponentialRampToValueAtTime(520, now + 0.05);
      zGain.gain.setValueAtTime(0.038, now);
      zGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
      zap.connect(zGain);
      zGain.connect(ctx.destination);
      zap.start(now);
      zap.stop(now + 0.06);
    }
  }
}

export const sound = new SoundEngine();
