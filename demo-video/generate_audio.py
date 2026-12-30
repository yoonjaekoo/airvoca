"""
Synthesizes a clean, studio-grade 30.0s stereo soundtrack + frame-exact AirVoca UI SFX
in D Major (harmonizing with AirVoca's exact Web Audio chimes from src/lib/audio.ts).
Outputs: demo-video/public/soundtrack.wav (44.1kHz, 16-bit stereo PCM)
"""
import math
import os
import random
import struct
import wave

SR = 44100
DURATION = 30.0
N = int(SR * DURATION)

try:
    import numpy as np
    HAS_NP = True
except ImportError:
    HAS_NP = False


def render_numpy():
    t = np.arange(N, dtype=np.float64) / SR
    left = np.zeros(N, dtype=np.float64)
    right = np.zeros(N, dtype=np.float64)

    def add_mono(sig, start_s, pan=0.0):
        idx = int(start_s * SR)
        if idx >= N:
            return
        end = min(N, idx + len(sig))
        seg = sig[: end - idx]
        gl = math.sqrt(0.5 * (1.0 - pan))
        gr = math.sqrt(0.5 * (1.0 + pan))
        left[idx:end] += seg * gl
        right[idx:end] += seg * gr

    def add_tone(freq, dur, start_s, wave_type="sine", gain=0.08, pan=0.0, attack=0.012):
        n_s = int(dur * SR)
        if n_s <= 0:
            return
        tt = np.arange(n_s, dtype=np.float64) / SR
        phase = 2.0 * math.pi * freq * tt
        if wave_type == "sine":
            raw = np.sin(phase)
        elif wave_type == "triangle":
            raw = (2.0 / math.pi) * np.arcsin(np.sin(phase))
        elif wave_type == "soft_saw":
            # Warm band-limited sawtooth (first 4 harmonics)
            raw = (
                np.sin(phase)
                + 0.42 * np.sin(2 * phase)
                + 0.22 * np.sin(3 * phase)
                + 0.1 * np.sin(4 * phase)
            ) * 0.65
        else:
            raw = np.sin(phase)

        env = np.minimum(1.0, tt / max(1e-4, attack)) * np.exp(-tt / max(0.03, dur * 0.36))
        # Smooth tail to zero
        tail = int(min(n_s, 0.015 * SR))
        if tail > 0:
            env[-tail:] *= np.linspace(1.0, 0.0, tail)
        add_mono(raw * env * gain, start_s, pan=pan)

    def add_rhodes_chord(freqs, start_s, dur, gain=0.048):
        n_s = int((dur + 0.6) * SR)
        tt = np.arange(n_s, dtype=np.float64) / SR
        chord_l = np.zeros(n_s, dtype=np.float64)
        chord_r = np.zeros(n_s, dtype=np.float64)
        for i, f in enumerate(freqs):
            pan = -0.35 + 0.7 * (i / max(1, len(freqs) - 1))
            gl = math.sqrt(0.5 * (1.0 - pan))
            gr = math.sqrt(0.5 * (1.0 + pan))
            # Soft electric piano bell + warm fundamental
            detune = 1.0 + (i - 2) * 0.0007
            p = 2.0 * math.pi * f * detune * tt
            tone = (
                0.78 * np.sin(p)
                + 0.16 * np.sin(2.0 * p) * np.exp(-tt * 2.4)
                + 0.05 * np.sin(3.0 * p) * np.exp(-tt * 6.5)
            )
            att = np.minimum(1.0, tt / 0.045)
            rel = np.where(tt < dur, np.exp(-tt * 0.45), np.exp(-dur * 0.45) * np.exp(-(tt - dur) * 5.2))
            note = tone * att * rel * (gain / math.sqrt(len(freqs)))
            chord_l += note * gl
            chord_r += note * gr

        idx = int(start_s * SR)
        end = min(N, idx + n_s)
        if idx < N:
            left[idx:end] += chord_l[: end - idx]
            right[idx:end] += chord_r[: end - idx]

    def add_whoosh(start_s, dur=0.42, gain=0.055, pan=0.0):
        n_s = int(dur * SR)
        rng = np.random.default_rng(int(start_s * 1000) + 17)
        noise = rng.standard_normal(n_s)
        # Smooth low-pass sweep via cumulative moving average approximation
        k = 28
        kernel = np.ones(k) / k
        smooth = np.convolve(noise, kernel, mode="same")
        smooth = np.convolve(smooth, kernel, mode="same")
        tt = np.linspace(0.0, 1.0, n_s)
        env = np.sin(tt * math.pi) ** 1.8
        add_mono(smooth * env * gain * 3.8, start_s, pan=pan)

    def add_click(start_s, gain=0.085, freq=1450.0, pan=0.0):
        n_s = int(0.032 * SR)
        tt = np.arange(n_s, dtype=np.float64) / SR
        sig = (
            np.sin(2.0 * math.pi * freq * tt) * np.exp(-tt * 170.0)
            + 0.55 * np.sin(2.0 * math.pi * (freq * 0.34) * tt) * np.exp(-tt * 110.0)
        )
        add_mono(sig * gain, start_s, pan=pan)

    # 1) Warm Minimal Studio Chord Progression in D Major (30s)
    # 112 BPM -> 1 bar (4 beats) = 2.142857s -> 14 bars = 30.0s
    bar = 30.0 / 14.0
    progression = [
        # (bass, [chord notes])
        (146.83, [293.66, 369.99, 440.00, 554.37, 659.25]),  # Dmaj9
        (123.47, [246.94, 293.66, 369.99, 440.00, 554.37]),  # Bm9
        (98.00,  [246.94, 293.66, 369.99, 440.00]),          # Gmaj7
        (110.00, [293.66, 329.63, 392.00, 493.88]),          # A9sus4
    ]

    for b in range(14):
        st = b * bar
        bass_f, notes = progression[b % 4]
        # Warm Rhodes pad chord
        add_rhodes_chord(notes, st, bar * 0.96, gain=0.145 if b < 13 else 0.17)
        # Subtle warm sub-bass pulse
        add_tone(bass_f, bar * 0.85, st, "sine", gain=0.075, attack=0.03)
        # Gentle plucked arpeggio shimmer on offbeats
        for beat in range(4):
            bt = st + beat * (bar / 4.0)
            # Soft studio pulse kick on beats 0 and 2 (after intro bar 0)
            if b >= 1 and b <= 12 and beat in (0, 2):
                n_k = int(0.14 * SR)
                ttk = np.arange(n_k, dtype=np.float64) / SR
                f_sweep = 105.0 * np.exp(-ttk * 28.0) + 42.0
                ph = 2.0 * math.pi * np.cumsum(f_sweep) / SR
                kick = np.sin(ph) * np.exp(-ttk * 20.0) * 0.085
                add_mono(kick, bt, pan=0.0)
            # Crisp studio hi-hat micro-tick on off-beats
            if b >= 1 and b <= 12:
                add_click(bt + (bar / 8.0), gain=0.016, freq=4200.0, pan=0.18 if beat % 2 else -0.18)
            # Subtle melodic bell sparkle on beat 2.5
            if b >= 1 and b <= 11 and beat == 2:
                sparkle_f = notes[(b + 2) % len(notes)] * 2.0
                add_tone(sparkle_f, 0.45, bt + bar / 8.0, "sine", gain=0.018, pan=-0.28 if b % 2 else 0.28, attack=0.008)

    # 2) Frame-Exact AirVoca UI SFX (60fps -> s = frame / 60.0)
    # Scene 1: Brand reveal shimmer & headline whoosh
    add_whoosh(0.12, dur=0.55, gain=0.045)
    add_tone(587.33, 0.45, 0.20, "sine", gain=0.055, pan=-0.15)
    add_tone(880.00, 0.55, 0.34, "sine", gain=0.055, pan=0.15)
    add_whoosh(1.05, dur=0.35, gain=0.04)

    # Scene 2 (starts f215 = 3.583s)
    add_whoosh(215 / 60.0 - 0.1, dur=0.45, gain=0.06)
    # Space keycap press (f215+78 = 293)
    add_click(293 / 60.0, gain=0.11, freq=1280.0, pan=0.0)
    # AirVoca playMicStartBeep (f215+88 = 303)
    add_tone(620.0, 0.11, 303 / 60.0, "sine", gain=0.085)
    add_tone(840.0, 0.14, 303 / 60.0 + 0.055, "sine", gain=0.075)
    # AirVoca playCorrectSound(3) (f215+248 = 463)
    add_tone(739.99, 0.16, 463 / 60.0, "triangle", gain=0.105, pan=-0.1)
    add_tone(739.99 * 1.498, 0.32, 463 / 60.0 + 0.085, "triangle", gain=0.115, pan=0.1)

    # Scene 3 (starts f650 = 10.833s)
    add_whoosh(650 / 60.0 - 0.1, dur=0.45, gain=0.06)
    # AirVoca playWrongSound (f650+48 = 698)
    add_tone(260.0, 0.15, 698 / 60.0, "soft_saw", gain=0.075)
    add_tone(200.0, 0.24, 698 / 60.0 + 0.11, "soft_saw", gain=0.07)
    # Queue glide whoosh (f650+92 = 742)
    add_whoosh(742 / 60.0, dur=0.38, gain=0.045, pan=0.25)
    # Retry mic start (f650+195 = 845)
    add_tone(620.0, 0.10, 845 / 60.0, "sine", gain=0.08)
    add_tone(840.0, 0.13, 845 / 60.0 + 0.055, "sine", gain=0.07)
    # Retry pass playCorrectSound(4) (f650+265 = 915)
    add_tone(880.00, 0.16, 915 / 60.0, "triangle", gain=0.105, pan=-0.1)
    add_tone(880.00 * 1.498, 0.32, 915 / 60.0 + 0.085, "triangle", gain=0.115, pan=0.1)

    # Scene 4: Radio Mode (starts f1010 = 16.833s)
    add_whoosh(1010 / 60.0 - 0.1, dur=0.45, gain=0.06)
    # Countdown 3, 2, 1 (f1010+78, +104, +130)
    add_tone(540.0, 0.10, (1010 + 78) / 60.0, "sine", gain=0.08)
    add_tone(540.0, 0.10, (1010 + 104) / 60.0, "sine", gain=0.08)
    add_tone(880.0, 0.15, (1010 + 130) / 60.0, "sine", gain=0.095)
    # Auto Mic Start (f1010+156)
    add_tone(620.0, 0.09, (1010 + 156) / 60.0, "sine", gain=0.075)
    add_tone(840.0, 0.12, (1010 + 156) / 60.0 + 0.055, "sine", gain=0.07)
    # Pass playCorrectSound(5) (f1010+228)
    add_tone(987.77, 0.16, (1010 + 228) / 60.0, "triangle", gain=0.105)
    add_tone(987.77 * 1.498, 0.34, (1010 + 228) / 60.0 + 0.085, "triangle", gain=0.115)

    # Scene 5: Gemini Extraction (starts f1310 = 21.833s)
    add_whoosh(1310 / 60.0 - 0.1, dur=0.45, gain=0.06)
    # 4 ascending word extraction crystalline pings
    extract_notes = [587.33, 739.99, 880.00, 1174.66]
    extract_frames = [78, 102, 126, 150]
    for i, (ef, freq) in enumerate(zip(extract_frames, extract_notes)):
        add_tone(freq, 0.24, (1310 + ef) / 60.0, "sine", gain=0.075, pan=-0.2 + i * 0.14, attack=0.006)
    # Extraction complete warm shimmer (f1310+175)
    add_tone(587.33, 0.35, (1310 + 175) / 60.0, "triangle", gain=0.07, pan=-0.2)
    add_tone(880.00, 0.42, (1310 + 175) / 60.0 + 0.06, "triangle", gain=0.075, pan=0.2)

    # Scene 6: Finale (starts f1575 = 26.25s) — AirVoca playSessionCompleteSound!
    add_whoosh(1575 / 60.0 - 0.12, dur=0.5, gain=0.055)
    base_fin = 1575 / 60.0 + 0.08
    add_tone(587.33, 0.45, base_fin + 0.00, "triangle", gain=0.09, pan=-0.25)
    add_tone(739.99, 0.55, base_fin + 0.10, "triangle", gain=0.095, pan=-0.08)
    add_tone(880.00, 0.70, base_fin + 0.20, "triangle", gain=0.10, pan=0.08)
    add_tone(1174.66, 1.15, base_fin + 0.30, "triangle", gain=0.105, pan=0.25)

    # Subtle stereo delay / studio ambience
    d1 = int(0.185 * SR)
    d2 = int(0.310 * SR)
    l_out = left.copy()
    r_out = right.copy()
    l_out[d1:] += right[:-d1] * 0.16
    r_out[d1:] += left[:-d1] * 0.16
    l_out[d2:] += left[:-d2] * 0.09
    r_out[d2:] += right[:-d2] * 0.09

    # Master fade-in (0.2s) and silky fade-out (last 1.4s)
    fi = int(0.20 * SR)
    fo = int(1.40 * SR)
    l_out[:fi] *= np.linspace(0.0, 1.0, fi)
    r_out[:fi] *= np.linspace(0.0, 1.0, fi)
    l_out[-fo:] *= np.linspace(1.0, 0.0, fo) ** 1.6
    r_out[-fo:] *= np.linspace(1.0, 0.0, fo) ** 1.6

    # Soft studio limiter (tanh) & normalize to -2dBFS
    peak = max(float(np.max(np.abs(l_out))), float(np.max(np.abs(r_out))), 1e-6)
    l_out = np.tanh((l_out / peak) * 1.15) * 0.82
    r_out = np.tanh((r_out / peak) * 1.15) * 0.82

    interleaved = np.empty(N * 2, dtype=np.int16)
    interleaved[0::2] = np.clip(l_out * 32767.0, -32767, 32767).astype(np.int16)
    interleaved[1::2] = np.clip(r_out * 32767.0, -32767, 32767).astype(np.int16)
    return interleaved.tobytes()


def render_stdlib():
    # Pure stdlib fallback if numpy isn't installed
    left = [0.0] * N
    right = [0.0] * N

    def add_tone(freq, dur, start_s, wave_type="sine", gain=0.08, pan=0.0, attack=0.012):
        idx = int(start_s * SR)
        n_s = min(int(dur * SR), N - idx)
        if n_s <= 0:
            return
        gl = math.sqrt(0.5 * (1.0 - pan)) * gain
        gr = math.sqrt(0.5 * (1.0 + pan)) * gain
        w = 2.0 * math.pi * freq / SR
        decay = 1.0 / max(0.03, dur * 0.36)
        for i in range(n_s):
            tt = i / SR
            ph = w * i
            if wave_type == "triangle":
                val = (2.0 / math.pi) * math.asin(math.sin(ph))
            elif wave_type == "soft_saw":
                val = (math.sin(ph) + 0.4 * math.sin(2 * ph) + 0.2 * math.sin(3 * ph)) * 0.65
            else:
                val = math.sin(ph)
            env = (tt / attack if tt < attack else 1.0) * math.exp(-tt * decay)
            s = val * env
            left[idx + i] += s * gl
            right[idx + i] += s * gr

    bar = 30.0 / 14.0
    progression = [
        (146.83, [293.66, 369.99, 440.00, 554.37, 659.25]),
        (123.47, [246.94, 293.66, 369.99, 440.00, 554.37]),
        (98.00,  [246.94, 293.66, 369.99, 440.00]),
        (110.00, [293.66, 329.63, 392.00, 493.88]),
    ]
    for b in range(14):
        st = b * bar
        bass_f, notes = progression[b % 4]
        add_tone(bass_f, bar * 0.9, st, "sine", gain=0.07, attack=0.03)
        for i, f in enumerate(notes):
            pan = -0.3 + 0.6 * (i / max(1, len(notes) - 1))
            add_tone(f, bar * 1.05, st, "sine", gain=0.045, pan=pan, attack=0.045)

    # Key AirVoca UI chimes
    add_tone(587.33, 0.45, 0.20, "sine", gain=0.055, pan=-0.15)
    add_tone(880.00, 0.55, 0.34, "sine", gain=0.055, pan=0.15)
    add_tone(620.0, 0.11, 303 / 60.0, "sine", gain=0.085)
    add_tone(840.0, 0.14, 303 / 60.0 + 0.055, "sine", gain=0.075)
    add_tone(739.99, 0.16, 463 / 60.0, "triangle", gain=0.105)
    add_tone(739.99 * 1.498, 0.32, 463 / 60.0 + 0.085, "triangle", gain=0.115)
    add_tone(260.0, 0.15, 698 / 60.0, "soft_saw", gain=0.075)
    add_tone(200.0, 0.24, 698 / 60.0 + 0.11, "soft_saw", gain=0.07)
    add_tone(620.0, 0.10, 845 / 60.0, "sine", gain=0.08)
    add_tone(840.0, 0.13, 845 / 60.0 + 0.055, "sine", gain=0.07)
    add_tone(880.00, 0.16, 915 / 60.0, "triangle", gain=0.105)
    add_tone(880.00 * 1.498, 0.32, 915 / 60.0 + 0.085, "triangle", gain=0.115)
    add_tone(540.0, 0.10, (1010 + 78) / 60.0, "sine", gain=0.08)
    add_tone(540.0, 0.10, (1010 + 104) / 60.0, "sine", gain=0.08)
    add_tone(880.0, 0.15, (1010 + 130) / 60.0, "sine", gain=0.095)
    add_tone(620.0, 0.09, (1010 + 156) / 60.0, "sine", gain=0.075)
    add_tone(840.0, 0.12, (1010 + 156) / 60.0 + 0.055, "sine", gain=0.07)
    add_tone(987.77, 0.16, (1010 + 228) / 60.0, "triangle", gain=0.105)
    add_tone(987.77 * 1.498, 0.34, (1010 + 228) / 60.0 + 0.085, "triangle", gain=0.115)
    for ef, freq in zip([78, 102, 126, 150], [587.33, 739.99, 880.0, 1174.66]):
        add_tone(freq, 0.24, (1310 + ef) / 60.0, "sine", gain=0.075)
    base_fin = 1575 / 60.0 + 0.08
    for off, freq in [(0.0, 587.33), (0.10, 739.99), (0.20, 880.0), (0.30, 1174.66)]:
        add_tone(freq, 0.85, base_fin + off, "triangle", gain=0.095)

    peak = max(max(abs(x) for x in left), max(abs(x) for x in right), 1e-6)
    fo = int(1.4 * SR)
    out = bytearray(N * 4)
    for i in range(N):
        fade = 1.0
        if i < int(0.2 * SR):
            fade = i / (0.2 * SR)
        elif i > N - fo:
            fade = ((N - i) / fo) ** 1.6
        lv = int(max(-32767, min(32767, math.tanh((left[i] / peak) * 1.1) * 0.82 * fade * 32767)))
        rv = int(max(-32767, min(32767, math.tanh((right[i] / peak) * 1.1) * 0.82 * fade * 32767)))
        struct.pack_into("<hh", out, i * 4, lv, rv)
    return bytes(out)


def main():
    out_dir = os.path.join(os.path.dirname(__file__), "public")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "soundtrack.wav")
    raw = render_numpy() if HAS_NP else render_stdlib()
    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(raw)
    print(f"Generated {out_path} ({len(raw) / 1024 / 1024:.2f} MB, numpy={HAS_NP})")


if __name__ == "__main__":
    main()
