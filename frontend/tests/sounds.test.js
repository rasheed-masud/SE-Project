"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");

const SOUNDS_FILE = path.join(__dirname, "..", "sounds.js");

function createAudioContext() {
  const context = {
    currentTime: 0,
    state: "suspended",
    destination: {},
    oscillators: 0,
    resumed: 0,
    suspended: 0,
    createOscillator: function () {
      context.oscillators++;
      return {
        type: "",
        frequency: {
          setValueAtTime: function () {},
          exponentialRampToValueAtTime: function () {}
        },
        connect: function () {},
        start: function () {},
        stop: function () {}
      };
    },
    createGain: function () {
      return {
        gain: {
          setValueAtTime: function () {},
          exponentialRampToValueAtTime: function () {}
        },
        connect: function () {}
      };
    },
    resume: function () {
      context.resumed++;
      context.state = "running";
      return Promise.resolve();
    },
    suspend: function () {
      context.suspended++;
      context.state = "suspended";
      return Promise.resolve();
    }
  };
  return context;
}

function loadSounds(initialStorage) {
  const storage = initialStorage || {};
  const audio = createAudioContext();
  const window = {
    localStorage: {
      getItem: function (key) {
        return Object.prototype.hasOwnProperty.call(storage, key) ? storage[key] : null;
      },
      setItem: function (key, value) {
        storage[key] = String(value);
      }
    },
    AudioContext: function () {
      return audio;
    }
  };
  const context = { window: window, console: console };
  vm.createContext(context);
  const code = fs.readFileSync(SOUNDS_FILE, "utf8");
  vm.runInContext(code, context, { filename: "sounds.js" });
  return { sounds: window.GameSounds, audio: audio, storage: storage };
}

test("sounds play effects and respect the persisted mute toggle", function () {
  const loaded = loadSounds();
  const sounds = loaded.sounds;

  assert.equal(typeof sounds.play, "function");
  assert.equal(sounds.isMuted(), false);

  sounds.unlock();
  assert.equal(loaded.audio.resumed, 1);

  sounds.play("placeX");
  assert.equal(loaded.audio.oscillators, 2, "placeX uses a tone pair");

  sounds.play("win");
  assert.equal(loaded.audio.oscillators, 8, "win plays a four-note chord plus two accents");

  assert.equal(sounds.toggle(), true);
  assert.equal(sounds.isMuted(), true);
  assert.equal(loaded.storage.ttt_sound_muted, "1");
  assert.equal(loaded.audio.suspended, 1);

  const beforeMutedPlay = loaded.audio.oscillators;
  sounds.play("draw");
  assert.equal(loaded.audio.oscillators, beforeMutedPlay, "muted sounds must not create oscillators");

  assert.equal(sounds.toggle(), false);
  assert.equal(loaded.storage.ttt_sound_muted, "0");
  sounds.play("click");
  assert.equal(loaded.audio.oscillators, beforeMutedPlay + 1);
  sounds.play("unknown-effect");
  assert.equal(loaded.audio.oscillators, beforeMutedPlay + 1);
});

test("sounds start muted when the saved preference is set and handle missing audio", function () {
  const loaded = loadSounds({ ttt_sound_muted: "1" });
  assert.equal(loaded.sounds.isMuted(), true);
  loaded.sounds.play("start");
  assert.equal(loaded.audio.oscillators, 0);

  const storage = {};
  const window = {
    localStorage: {
      getItem: function () { return null; },
      setItem: function (key, value) { storage[key] = value; }
    }
  };
  const context = { window: window, console: console };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(SOUNDS_FILE, "utf8"), context, { filename: "sounds.js" });
  assert.doesNotThrow(function () {
    window.GameSounds.unlock();
    window.GameSounds.play("win");
  });
  assert.equal(window.GameSounds.isMuted(), false);
});
