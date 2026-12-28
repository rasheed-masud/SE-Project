"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");

const DEVICE_FILE = path.join(__dirname, "..", "device.js");

function loadDevice(options) {
  options = options || {};
  const attrs = {};
  const cssVars = {};
  const listeners = { window: {}, document: {}, visualViewport: {} };
  const vibrations = [];

  const root = {
    clientWidth: options.width || 1280,
    clientHeight: options.height || 800,
    setAttribute: function (name, value) {
      attrs[name] = String(value);
    },
    getAttribute: function (name) {
      return attrs[name];
    },
    style: {
      setProperty: function (name, value) {
        cssVars[name] = String(value);
      }
    }
  };

  const doc = {
    documentElement: root,
    activeElement: options.activeElement || null,
    addEventListener: function (event, fn) {
      listeners.document[event] = fn;
    },
    removeEventListener: function (event) {
      delete listeners.document[event];
    }
  };

  const visualViewport = options.visualViewport === false ? undefined : {
    width: options.width || 1280,
    height: options.height || 800,
    addEventListener: function (event, fn) {
      listeners.visualViewport[event] = fn;
    },
    removeEventListener: function (event) {
      delete listeners.visualViewport[event];
    }
  };

  const nav = {
    maxTouchPoints: options.maxTouchPoints || 0,
    standalone: !!options.standalone
  };
  if (options.supportsVibrate !== false) {
    nav.vibrate = function (pattern) {
      vibrations.push(pattern);
      return true;
    };
  }

  const win = {
    innerWidth: options.width || 1280,
    innerHeight: options.height || 800,
    navigator: nav,
    visualViewport: visualViewport,
    matchMedia: options.matchMedia === false ? undefined : function (query) {
      if (query === "(pointer: coarse)") {
        return { matches: !!options.coarsePointer };
      }
      if (query === "(display-mode: standalone)") {
        return { matches: !!options.standalone };
      }
      return { matches: false };
    },
    addEventListener: function (event, fn) {
      listeners.window[event] = fn;
    },
    removeEventListener: function (event) {
      delete listeners.window[event];
    }
  };

  const context = { window: win, document: doc, console: console };
  vm.createContext(context);
  const code = fs.readFileSync(DEVICE_FILE, "utf8");
  vm.runInContext(code, context, { filename: "device.js" });

  return {
    device: win.GameDevice,
    win: win,
    doc: doc,
    attrs: attrs,
    cssVars: cssVars,
    listeners: listeners,
    vibrations: vibrations,
    visualViewport: visualViewport
  };
}

function makeCells() {
  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const cell = {
        row: r,
        col: c,
        focused: false,
        getAttribute: function (name) {
          if (name === "data-row") return String(r);
          if (name === "data-col") return String(c);
          return null;
        },
        focus: function () {
          cell.focused = true;
        }
      };
      cells.push(cell);
    }
  }
  return cells;
}

test("classifies desktop, tablet, and mobile viewports and syncs layout attributes", function () {
  const desktop = loadDevice({ width: 1280, height: 800, coarsePointer: false });
  const dp = desktop.device.applyLayout();
  assert.equal(dp.device, "desktop");
  assert.equal(dp.input, "pointer");
  assert.equal(dp.orientation, "landscape");
  assert.equal(dp.isDesktop, true);
  assert.equal(desktop.attrs["data-device"], "desktop");
  assert.equal(desktop.attrs["data-input"], "pointer");
  assert.equal(desktop.attrs["data-orientation"], "landscape");
  assert.equal(desktop.cssVars["--app-height"], "800px");

  const mobile = loadDevice({ width: 390, height: 844, coarsePointer: true, maxTouchPoints: 5, standalone: true });
  const mp = mobile.device.init();
  assert.equal(mp.device, "mobile");
  assert.equal(mp.input, "touch");
  assert.equal(mp.orientation, "portrait");
  assert.equal(mp.isMobile, true);
  assert.equal(mp.isStandalone, true);
  assert.equal(mobile.attrs["data-device"], "mobile");
  assert.equal(mobile.attrs["data-input"], "touch");
  assert.equal(mobile.attrs["data-orientation"], "portrait");
  assert.equal(mobile.cssVars["--app-height"], "844px");

  // Rotate to landscape and resize.
  mobile.win.innerWidth = 844;
  mobile.win.innerHeight = 390;
  mobile.visualViewport.width = 844;
  mobile.visualViewport.height = 390;
  mobile.listeners.window.resize();
  assert.equal(mobile.attrs["data-device"], "tablet");
  assert.equal(mobile.attrs["data-orientation"], "landscape");
  assert.equal(mobile.cssVars["--app-height"], "390px");

  mobile.device.destroy();
  assert.equal(mobile.listeners.window.resize, undefined);
});

test("triggers haptic feedback only on touch devices with vibrate support", function () {
  const desktop = loadDevice({ width: 1280, height: 800, coarsePointer: false });
  assert.equal(desktop.device.vibrate("place"), false);
  assert.equal(desktop.vibrations.length, 0);

  const mobile = loadDevice({ width: 390, height: 844, coarsePointer: true, maxTouchPoints: 5 });
  assert.equal(mobile.device.vibrate("tap"), true);
  assert.equal(mobile.device.vibrate("place"), true);
  assert.equal(mobile.device.vibrate("win"), true);
  assert.equal(mobile.device.vibrate("unknown"), false);
  assert.equal(mobile.vibrations.length, 3);
  assert.equal(mobile.vibrations[0], 10);
  assert.equal(mobile.vibrations[1], 16);
  assert.deepEqual(Array.from(mobile.vibrations[2]), [20, 40, 30, 40, 50]);

  const noVibrate = loadDevice({ width: 390, height: 844, coarsePointer: true, supportsVibrate: false, matchMedia: false, visualViewport: false });
  assert.equal(noVibrate.device.vibrate("place"), false);
});

test("handles desktop keyboard shortcuts and arrow navigation without interfering with inputs", function () {
  const cells = makeCells();
  const calls = { cell: [], restart: 0, newGame: 0, sound: 0 };
  let gameActive = true;

  const loaded = loadDevice({ width: 1280, height: 800, coarsePointer: false });
  loaded.doc.activeElement = cells[4]; // center (1,1)

  loaded.device.init({
    isGameActive: function () { return gameActive; },
    getCells: function () { return cells; },
    onCellShortcut: function (row, col) { calls.cell.push([row, col]); },
    onRestart: function () { calls.restart++; },
    onNewGame: function () { calls.newGame++; },
    onToggleSound: function () { calls.sound++; }
  });

  const dispatch = function (key, extra) {
    let prevented = false;
    const event = Object.assign({
      key: key,
      defaultPrevented: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      target: { tagName: "BODY" },
      preventDefault: function () { prevented = true; }
    }, extra || {});
    loaded.listeners.document.keydown(event);
    return prevented;
  };

  assert.equal(dispatch("1"), true);
  assert.equal(dispatch("5"), true);
  assert.equal(dispatch("9"), true);
  assert.deepEqual(calls.cell, [[0, 0], [1, 1], [2, 2]]);

  assert.equal(dispatch("ArrowRight"), true);
  assert.equal(cells[5].focused, true, "ArrowRight from (1,1) focuses (1,2)");

  assert.equal(dispatch("r"), true);
  assert.equal(dispatch("n"), true);
  assert.equal(dispatch("m"), true);
  assert.equal(calls.restart, 1);
  assert.equal(calls.newGame, 1);
  assert.equal(calls.sound, 1);

  // Typing in an input or using Ctrl/Meta modifiers must not trigger shortcuts.
  assert.equal(dispatch("r", { target: { tagName: "INPUT" } }), false);
  assert.equal(dispatch("5", { target: { tagName: "INPUT" } }), false);
  assert.equal(dispatch("r", { ctrlKey: true }), false);
  assert.equal(calls.restart, 1);
  assert.equal(calls.cell.length, 3);

  // Board shortcuts stay inactive when on the setup screen.
  gameActive = false;
  assert.equal(dispatch("2"), false);
  assert.equal(dispatch("r"), false);
  assert.equal(calls.cell.length, 3);
  assert.equal(calls.restart, 1);
});
