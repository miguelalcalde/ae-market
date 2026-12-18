// A browser-like global environment for component tests (jsdom), plus the small stubs
// ui-sdk's testing guide lists for popups. Import this before react-dom.
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html lang=\"en\"><head></head><body></body></html>", {
  url: "http://localhost:3000/",
  pretendToBeVisual: true,
});

const win = dom.window as unknown as Window & typeof globalThis;
const g = globalThis as Record<string, unknown>;

// Node has its own Event/EventTarget/AbortController; the DOM's must win so jsdom accepts them.
const domOwned = new Set(["Event", "EventTarget", "CustomEvent", "AbortController", "AbortSignal", "DOMException"]);

for (const key of Object.getOwnPropertyNames(win)) {
  if (key in g && !domOwned.has(key)) continue;
  try {
    g[key] = (win as unknown as Record<string, unknown>)[key];
  } catch {
    // Some window getters throw outside a document; skip them.
  }
}
g.window = win;
g.document = win.document;
Object.defineProperty(globalThis, "navigator", { value: win.navigator, configurable: true });
// The bridge waits for React to commit what an action asked for, so React must render on its
// own schedule rather than batching inside act().
g.IS_REACT_ACT_ENVIRONMENT = false;

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
g.ResizeObserver ??= ResizeObserverStub;
(win as unknown as Record<string, unknown>).ResizeObserver ??= ResizeObserverStub;

win.HTMLElement.prototype.showPopover ??= function () {};
win.HTMLElement.prototype.hidePopover ??= function () {};
win.Element.prototype.getAnimations ??= () => [];
win.Element.prototype.scrollIntoView ??= function () {};
win.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
})) as typeof win.matchMedia;
g.matchMedia = win.matchMedia;
win.document.head.append(
  Object.assign(win.document.createElement("style"), {
    textContent: "[popover] { display: block !important }",
  }),
);

export { win as window };
