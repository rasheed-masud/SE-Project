// Lightweight synthesized sound effects (Web Audio API, no external audio files).
(function () {
  "use strict";

  var STORAGE_KEY = "ttt_sound_muted";
  var muted = false;
  var ctx = null;

  try {
    muted = window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch (e) {
    muted = false;
  }

  function getContext() {
    if (muted) return null;
    var AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!ctx) {
      ctx = new AudioCtor();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, startOffset, duration, type, volume, endFreq) {
    var audio = getContext();
    if (!audio) return;

    var now = audio.currentTime + (startOffset || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  function chord(freqs, spacing, duration, type, volume) {
    freqs.forEach(function (freq, index) {
      tone(freq, index * spacing, duration, type, volume);
    });
  }

  var sounds = {
    click: function () {
      tone(620, 0, 0.055, "sine", 0.055, 760);
    },
    placeX: function () {
      tone(660, 0, 0.095, "triangle", 0.13, 990);
      tone(1320, 0.015, 0.07, "sine", 0.04, 1480);
    },
    placeO: function () {
      tone(520, 0, 0.105, "triangle", 0.13, 390);
      tone(330, 0.015, 0.085, "sine", 0.045, 294);
    },
    ai: function () {
      tone(440, 0, 0.08, "triangle", 0.07, 560);
      tone(700, 0.06, 0.11, "sine", 0.06, 840);
    },
    start: function () {
      chord([523.25, 659.25, 783.99], 0.065, 0.18, "triangle", 0.085);
    },
    win: function () {
      chord([523.25, 659.25, 783.99, 1046.5], 0.105, 0.28, "triangle", 0.115);
      tone(1046.5, 0.44, 0.5, "sine", 0.08, 1318.5);
      tone(1567.98, 0.5, 0.42, "triangle", 0.045);
    },
    draw: function () {
      tone(440, 0, 0.18, "sine", 0.09, 392);
      tone(392, 0.16, 0.22, "sine", 0.085, 329.63);
      tone(293.66, 0.34, 0.32, "triangle", 0.075, 261.63);
    },
    error: function () {
      tone(190, 0, 0.14, "sawtooth", 0.065, 150);
      tone(150, 0.11, 0.2, "sawtooth", 0.05, 110);
    }
  };

  window.GameSounds = {
    play: function (name) {
      if (muted || !sounds[name]) return;
      try {
        sounds[name]();
      } catch (e) {
        // Audio is a progressive enhancement; ignore failures.
      }
    },
    unlock: function () {
      if (!muted) {
        try {
          getContext();
        } catch (e) {
          // Ignore unsupported audio environments.
        }
      }
    },
    isMuted: function () {
      return muted;
    },
    setMuted: function (value) {
      muted = !!value;
      if (muted) {
        if (ctx && ctx.state === "running") {
          ctx.suspend().catch(function () {});
        }
      } else {
        getContext();
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
      } catch (e) {
        // Ignore storage errors.
      }
    },
    toggle: function () {
      this.setMuted(!muted);
      return muted;
    }
  };
})();
