// Responsive mobile & desktop support module (device detection, viewport sync, haptics, keyboard controls).
(function () {
  "use strict";

  var MOBILE_MAX_WIDTH = 640;
  var TABLET_MAX_WIDTH = 1024;

  var HAPTIC_PATTERNS = {
    tap: 10,
    place: 16,
    win: [20, 40, 30, 40, 50],
    draw: [20, 40, 20],
    error: [40, 30, 40]
  };

  var DIGIT_TO_CELL = {
    "1": [0, 0], "2": [0, 1], "3": [0, 2],
    "4": [1, 0], "5": [1, 1], "6": [1, 2],
    "7": [2, 0], "8": [2, 1], "9": [2, 2]
  };

  var cleanupFns = [];

  function getViewportSize() {
    var width = 0;
    var height = 0;
    if (window.visualViewport) {
      width = Math.round(window.visualViewport.width || 0);
      height = Math.round(window.visualViewport.height || 0);
    }
    if (!width) {
      width = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 0;
    }
    if (!height) {
      height = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
    }
    return { width: width, height: height };
  }

  function detectTouch() {
    if (typeof window.matchMedia === "function") {
      try {
        if (window.matchMedia("(pointer: coarse)").matches) return true;
      } catch (e) {
        // Ignore matchMedia errors in restricted environments.
      }
    }
    if (window.navigator && Number(window.navigator.maxTouchPoints) > 0) {
      return true;
    }
    return "ontouchstart" in window;
  }

  function detectStandalone() {
    if (typeof window.matchMedia === "function") {
      try {
        if (window.matchMedia("(display-mode: standalone)").matches) return true;
      } catch (e) {
        // Ignore matchMedia errors.
      }
    }
    return !!(window.navigator && window.navigator.standalone === true);
  }

  function getProfile() {
    var size = getViewportSize();
    var isTouch = detectTouch();
    var device = size.width <= MOBILE_MAX_WIDTH
      ? "mobile"
      : (size.width <= TABLET_MAX_WIDTH ? "tablet" : "desktop");
    var orientation = size.width > size.height ? "landscape" : "portrait";

    return {
      device: device,
      input: isTouch ? "touch" : "pointer",
      orientation: orientation,
      width: size.width,
      height: size.height,
      isTouch: isTouch,
      isMobile: device === "mobile",
      isTablet: device === "tablet",
      isDesktop: device === "desktop",
      isStandalone: detectStandalone()
    };
  }

  function applyLayout() {
    var profile = getProfile();
    var root = document.documentElement;
    if (root && root.setAttribute) {
      root.setAttribute("data-device", profile.device);
      root.setAttribute("data-input", profile.input);
      root.setAttribute("data-orientation", profile.orientation);
    }
    if (root && root.style && typeof root.style.setProperty === "function" && profile.height > 0) {
      root.style.setProperty("--app-height", profile.height + "px");
    }
    return profile;
  }

  function vibrate(effect) {
    var pattern = HAPTIC_PATTERNS[effect];
    if (!pattern) return false;
    if (!detectTouch()) return false;
    if (!window.navigator || typeof window.navigator.vibrate !== "function") return false;
    try {
      return !!window.navigator.vibrate(pattern);
    } catch (e) {
      return false;
    }
  }

  function isEditableTarget(target) {
    if (!target || !target.tagName) return false;
    var tag = String(target.tagName).toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    return !!target.isContentEditable;
  }

  function moveCellFocus(cells, key) {
    if (!cells || !cells.length) return false;
    var active = document.activeElement;
    var row = -1;
    var col = -1;
    for (var i = 0; i < cells.length; i++) {
      if (cells[i] === active) {
        row = Number(cells[i].getAttribute("data-row"));
        col = Number(cells[i].getAttribute("data-col"));
        break;
      }
    }
    if (row < 0 || col < 0) {
      row = 1;
      col = 1;
    } else if (key === "ArrowUp") {
      row = (row + 2) % 3;
    } else if (key === "ArrowDown") {
      row = (row + 1) % 3;
    } else if (key === "ArrowLeft") {
      col = (col + 2) % 3;
    } else if (key === "ArrowRight") {
      col = (col + 1) % 3;
    } else {
      return false;
    }

    for (var j = 0; j < cells.length; j++) {
      var cellRow = Number(cells[j].getAttribute("data-row"));
      var cellCol = Number(cells[j].getAttribute("data-col"));
      if (cellRow === row && cellCol === col && typeof cells[j].focus === "function") {
        cells[j].focus();
        return true;
      }
    }
    return false;
  }

  function createKeyboardHandler(handlers) {
    handlers = handlers || {};
    return function (event) {
      if (!event || event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      var key = String(event.key || "");
      var lower = key.toLowerCase();

      if (lower === "m" && typeof handlers.onToggleSound === "function") {
        event.preventDefault();
        handlers.onToggleSound();
        return;
      }

      if (lower === "n" && typeof handlers.onNewGame === "function") {
        event.preventDefault();
        handlers.onNewGame();
        return;
      }

      var gameActive = typeof handlers.isGameActive === "function" ? handlers.isGameActive() : false;
      if (!gameActive) return;

      if (lower === "r" && typeof handlers.onRestart === "function") {
        event.preventDefault();
        handlers.onRestart();
        return;
      }

      if (Object.prototype.hasOwnProperty.call(DIGIT_TO_CELL, key) && typeof handlers.onCellShortcut === "function") {
        var coords = DIGIT_TO_CELL[key];
        event.preventDefault();
        handlers.onCellShortcut(coords[0], coords[1]);
        return;
      }

      if (key === "ArrowUp" || key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowRight") {
        var cells = typeof handlers.getCells === "function" ? handlers.getCells() : null;
        if (moveCellFocus(cells, key)) {
          event.preventDefault();
        }
      }
    };
  }

  function destroy() {
    while (cleanupFns.length > 0) {
      var fn = cleanupFns.pop();
      try {
        fn();
      } catch (e) {
        // Ignore cleanup errors.
      }
    }
  }

  function init(handlers) {
    destroy();
    var rafId = null;
    var onResize = function () {
      if (typeof window.requestAnimationFrame === "function") {
        if (rafId !== null) return;
        rafId = window.requestAnimationFrame(function () {
          rafId = null;
          applyLayout();
        });
      } else {
        applyLayout();
      }
    };

    var profile = applyLayout();

    if (typeof window.addEventListener === "function") {
      window.addEventListener("resize", onResize);
      window.addEventListener("orientationchange", onResize);
      cleanupFns.push(function () {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("orientationchange", onResize);
        if (rafId !== null && typeof window.cancelAnimationFrame === "function") {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      });
    }

    if (window.visualViewport && typeof window.visualViewport.addEventListener === "function") {
      window.visualViewport.addEventListener("resize", onResize);
      cleanupFns.push(function () {
        window.visualViewport.removeEventListener("resize", onResize);
      });
    }

    if (document && typeof document.addEventListener === "function" && handlers) {
      var onKeyDown = createKeyboardHandler(handlers);
      document.addEventListener("keydown", onKeyDown);
      cleanupFns.push(function () {
        document.removeEventListener("keydown", onKeyDown);
      });
    }

    return profile;
  }

  window.GameDevice = {
    getProfile: getProfile,
    applyLayout: applyLayout,
    isStandalone: detectStandalone,
    vibrate: vibrate,
    init: init,
    destroy: destroy,
    _createKeyboardHandler: createKeyboardHandler
  };
})();
