// Use paths relative to index.html, such as assets/videos/motion.mp4, or direct video URLs.
const videoSources = {
  motion: "assets/videos/motion-reel.mp4",
  jiuse: "assets/videos/jiuse.mp4",
  tiangong: "assets/videos/tiangong.mp4"
};

const showVideo = (container, src, title, { autoplay = false, controls = true } = {}) => {
  if (!container || !src) return;

  const placeholder = Array.from(container.childNodes);
  const poster = container.dataset.poster || container.querySelector("img")?.src;
  const video = document.createElement("video");
  video.controls = controls;
  video.autoplay = autoplay;
  video.loop = autoplay;
  video.defaultMuted = autoplay;
  video.muted = autoplay;
  video.playsInline = true;
  video.preload = "metadata";
  video.setAttribute("aria-label", title);
  if (poster) video.poster = poster;

  video.addEventListener("error", () => container.replaceChildren(...placeholder), { once: true });
  video.src = src;
  container.replaceChildren(video);
};

showVideo(document.querySelector(".motion-slot"), videoSources.motion, "三维产品动效练习合集", { autoplay: true });

const motionClips = document.querySelectorAll(".motion-clip video");
motionClips.forEach((clip) => {
  const play = clip.parentElement.querySelector(".motion-clip-play");
  play.hidden = false;
  play.addEventListener("click", () => {
    clip.play().then(() => clip.focus({ preventScroll: true })).catch(() => {});
  });
  clip.addEventListener("play", () => {
    play.hidden = true;
    motionClips.forEach((other) => {
      if (other !== clip && !other.paused) other.pause();
    });
  });
});

const caseDialog = document.querySelector("#case");
const caseContent = caseDialog.querySelector(".case-content");

document.querySelectorAll("[data-case]").forEach((button) => {
  const src = videoSources[button.dataset.case];
  const title = button.querySelector(".project-info strong").textContent;
  showVideo(button.querySelector(".project-media"), src, title, { autoplay: true, controls: false });

  button.addEventListener("click", () => {
    const template = document.getElementById(button.dataset.case);
    caseContent.replaceChildren(template.content.cloneNode(true));
    showVideo(caseContent.querySelector(".case-film"), src, title, { autoplay: true });
    caseDialog.showModal();
    caseDialog.scrollTop = 0;
  });
});

caseDialog.addEventListener("close", () => caseContent.querySelector("video")?.pause());

const motionPreference = window.matchMedia("(prefers-reduced-motion: no-preference)");
const characterFields = Array.from(document.querySelectorAll(".cover-characters pre"), (element) => ({
  element,
  pattern: element.textContent
}));
const coverSymbols = ".:+*=·";
let characterStep = 0;

window.setInterval(() => {
  if (!motionPreference.matches || document.hidden || window.scrollY > window.innerHeight) return;
  characterStep += 1;
  characterFields.forEach(({ element, pattern }, column) => {
    element.textContent = Array.from(pattern, (symbol, index) => {
      if (/\s/.test(symbol) || (index + characterStep + column) % 5 !== 0) return symbol;
      return coverSymbols[(index + characterStep * 2 + column) % coverSymbols.length];
    }).join("");
  });
}, 430);

if (motionPreference.matches && "IntersectionObserver" in window) {
  const reveal = (element) => element.classList.remove("reveal-pending");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting) {
        reveal(target);
        observer.unobserve(target);
      }
    });
  });

  document.querySelectorAll(".section-heading, .project, .motion-slot, .about-grid").forEach((element) => {
    if (element.getBoundingClientRect().top >= window.innerHeight) {
      element.classList.add("reveal-ready", "reveal-pending");
      element.addEventListener("focusin", () => reveal(element), { once: true });
      observer.observe(element);
    }
  });

  motionPreference.addEventListener("change", ({ matches }) => {
    if (!matches) {
      observer.disconnect();
      document.querySelectorAll(".reveal-pending").forEach(reveal);
    }
  });
}

const finePointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");

document.querySelectorAll(".hero, .project-media").forEach((surface) => {
  let frame = 0;
  let lastRippleAt = -Infinity;
  let lastRippleX = 0;
  let lastRippleY = 0;

  surface.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || event.pointerType === "touch") return;

    cancelAnimationFrame(frame);
    const { clientX, clientY } = event;
    frame = requestAnimationFrame(() => {
      const bounds = surface.getBoundingClientRect();
      const x = clientX - bounds.left;
      const y = clientY - bounds.top;
      surface.style.setProperty("--light-x", `${x}px`);
      surface.style.setProperty("--light-y", `${y}px`);
      surface.classList.add("pointer-lit");

      if (surface === hero && motionPreference.matches) {
        const driftX = (x / bounds.width - .5) * Math.min(bounds.width * .42, 510);
        const driftY = (y / bounds.height - .5) * Math.min(bounds.height * .34, 260);
        coverLight.style.setProperty("--pointer-drift-x", `${driftX}px`);
        coverLight.style.setProperty("--pointer-drift-y", `${driftY}px`);
        coverLight.style.setProperty("--pointer-glow-x", `${11 + 78 * (x / bounds.width)}%`);
        coverLight.style.setProperty("--pointer-glow-y", `${11 + 78 * (y / bounds.height)}%`);
        coverLight.style.setProperty("--pointer-glow-strength", ".54");
        surface.style.setProperty("--dot-drift-x", `${driftX * .32}px`);
        surface.style.setProperty("--dot-drift-y", `${driftY * .3}px`);
      }

      const now = performance.now();
      const moved = Math.hypot(x - lastRippleX, y - lastRippleY);
      if (!motionPreference.matches || now - lastRippleAt < 175 || moved < 24) return;

      lastRippleAt = now;
      lastRippleX = x;
      lastRippleY = y;
      const ripple = document.createElement("span");
      const onCover = surface === hero;
      ripple.className = onCover ? "pointer-ripple cover-ripple" : "pointer-ripple";
      ripple.setAttribute("aria-hidden", "true");
      ripple.style.left = `${onCover ? clientX : x}px`;
      ripple.style.top = `${onCover ? clientY : y}px`;
      (onCover ? coverBackdrop : surface).append(ripple);
      const animation = ripple.animate([
        { transform: "translate(-50%, -50%) scale(.18)", opacity: 0 },
        { opacity: onCover ? .48 : .85, offset: .25 },
        { transform: "translate(-50%, -50%) scale(1)", opacity: 0 }
      ], { duration: onCover ? 720 : 620, easing: "ease-out" });
      animation.finished.then(() => ripple.remove());
    });
  });

  const clearLight = () => {
    cancelAnimationFrame(frame);
    surface.classList.remove("pointer-lit");
    if (surface === hero) {
      coverLight.style.removeProperty("--pointer-drift-x");
      coverLight.style.removeProperty("--pointer-drift-y");
      coverLight.style.removeProperty("--pointer-glow-strength");
      surface.style.removeProperty("--dot-drift-x");
      surface.style.removeProperty("--dot-drift-y");
    }
  };
  surface.addEventListener("pointerleave", clearLight);
  surface.addEventListener("pointercancel", clearLight);
});

const header = document.querySelector(".header");
const hero = document.querySelector(".hero");
const heroCopy = hero.querySelector(".hero-copy");
const sheet = document.querySelector(".portfolio-sheet");
const updateHeaderGlass = () => {
  const edge = Math.min(hero.getBoundingClientRect().bottom, sheet.getBoundingClientRect().top);
  header.classList.toggle("over-hero", edge > header.offsetHeight);
};

updateHeaderGlass();
window.addEventListener("scroll", updateHeaderGlass, { passive: true });
window.addEventListener("resize", updateHeaderGlass);

const coverBackdrop = document.querySelector(".cover-backdrop");
const coverLight = coverBackdrop.querySelector(".cover-light");
const motionStage = document.querySelector(".motion-stage");
const pinnedPanels = Array.from(document.querySelectorAll(".sheet-intro, #motion, #work"));
const fadingPanels = [hero, ...pinnedPanels];
const coveringPanels = [sheet, ...pinnedPanels.slice(1), document.querySelector("#about")];

const fadeCoveredPanels = (lag, viewport) => {
  let edge = Infinity;
  const states = coveringPanels.slice().reverse().map((incoming, index) => {
    edge = Math.min(edge, incoming.getBoundingClientRect().top);
    const outgoing = fadingPanels[fadingPanels.length - 1 - index];
    const { top, bottom, height } = outgoing.getBoundingClientRect();
    const onset = Math.min(viewport, bottom);
    const distance = Math.max(100, (onset - header.offsetHeight) * .9);
    const progress = clampProgress((onset - edge - lag) / distance);
    const fade = progress * progress * (3 - 2 * progress);
    const covered = Math.min(height, Math.max(0, bottom - edge));
    return { outgoing, opacity: 1 - .36 * fade, covered, hidden: covered >= height };
  });

  states.forEach(({ outgoing, opacity, covered, hidden }) => {
    outgoing.style.setProperty("--panel-visibility", opacity);
    if (outgoing !== hero) {
      outgoing.style.setProperty("--overlap-clip", hidden ? "inset(0 0 100% 0)" :
        covered > 0 ? `inset(-48px -48px ${covered}px -48px)` : "none");
    }
  });
};
const measurePanel = (panel) => panel.style.setProperty("--panel-height", `${panel.offsetHeight}px`);
const panelObserver = new ResizeObserver((entries) => entries.forEach(({ target }) => measurePanel(target)));
pinnedPanels.forEach((panel) => {
  measurePanel(panel);
  panelObserver.observe(panel);
});
const covers = Array.from(document.querySelectorAll(".project-media"));
const movingText = Array.from(document.querySelectorAll(
  ".section-heading > *, .motion-slot > *, .project-info > *, " +
  ".about-grid > div > p, .bio dt, .bio dd, .contact > *, .sheet-intro > *"
), (element) => ({ element, offset: 0 }));

const clampProgress = (progress) => Math.min(1, Math.max(0, progress));
let animatedScroll = window.scrollY;
let previousTime = 0;
let scrollFrame = 0;

const animateScroll = (time) => {
  const actualScroll = window.scrollY;
  const elapsed = previousTime ? Math.min(time - previousTime, 48) : 16;
  const follow = 1 - Math.exp(-elapsed / 105);
  animatedScroll += (actualScroll - animatedScroll) * follow;

  const moving = Math.abs(actualScroll - animatedScroll) > .5;
  if (!moving) animatedScroll = actualScroll;

  const lag = actualScroll - animatedScroll;
  const viewport = window.innerHeight;
  const motionBounds = motionStage.getBoundingClientRect();
  const squareSize = Math.min(110, motionBounds.width * .32);
  const motionTop = motionBounds.top + lag;
  const stageStart = viewport - (motionBounds.height - squareSize) / 2;
  const stageEnd = Math.min(header.offsetHeight + 30, stageStart - viewport * .25);
  const stageProgress = clampProgress((stageStart - motionTop) / (stageStart - stageEnd));
  const stageSpread = stageProgress * stageProgress * (3 - 2 * stageProgress);
  const stageInsetX = (motionBounds.width - squareSize) * (1 - stageSpread) / 2;
  const stageInsetY = (motionBounds.height - squareSize) * (1 - stageSpread) / 2;
  const heroHeight = hero.offsetHeight;
  const sheetTop = sheet.getBoundingClientRect().top + lag;
  const heroProgress = clampProgress((heroHeight - sheetTop) / heroHeight);
  const edgeProgress = clampProgress((viewport - sheetTop) / (viewport * .4));
  const remaining = document.scrollingElement.scrollHeight - viewport - animatedScroll;
  const readingEdge = viewport * (.56 + .38 * (1 - clampProgress(remaining / (viewport * .55))));
  const retreat = clampProgress((heroProgress - .025) / .73);
  const copyBottom = hero.getBoundingClientRect().top + heroCopy.offsetTop + heroCopy.offsetHeight;
  const fadeEnd = copyBottom + 10;
  const fadeStart = Math.min(viewport, fadeEnd + 285);
  const roomForCopy = clampProgress((sheetTop - lag - fadeEnd) / Math.max(1, fadeStart - fadeEnd));
  const spread = edgeProgress * edgeProgress * (3 - 2 * edgeProgress);
  const sideInset = 50 * (1 - spread);
  const coverProgress = covers.map((frame) => {
    const bounds = frame.getBoundingClientRect();
    return clampProgress((viewport - bounds.top - lag) / (viewport + bounds.height));
  });
  const textStates = movingText.map(({ element, offset }) => {
    const bounds = element.getBoundingClientRect();
    const top = bounds.top - offset + lag;
    const center = top + Math.min(bounds.height * .5, 30);
    return {
      offset: 16 * (1 - clampProgress((viewport - top) / (viewport * .4))),
      ink: 100 * clampProgress((readingEdge - center) / (viewport * .2) + 1)
    };
  });

  motionStage.style.setProperty("--motion-clip", stageSpread === 1 ? "none" :
    `inset(${stageInsetY}px ${stageInsetX}px round 10px)`);
  motionStage.style.setProperty("--motion-content", `${clampProgress((stageProgress - .42) / .5)}`);
  hero.style.setProperty("--copy-clearance", roomForCopy * roomForCopy * (3 - 2 * roomForCopy));
  hero.style.setProperty("--copy-retreat", `${retreat * retreat * (3 - 2 * retreat)}`);
  fadeCoveredPanels(lag, viewport);
  sheet.classList.toggle("is-unfolding", spread < 1);
  const tintProgress = clampProgress((edgeProgress - .24) / .76);
  const tint = tintProgress * tintProgress * (3 - 2 * tintProgress);
  sheet.style.setProperty("--sheet-opacity", `${5 + 95 * tint}%`);
  sheet.style.setProperty("--sheet-backing", `${100 * tint ** 3}%`);
  sheet.style.setProperty("--sheet-sheen", `${100 * tint ** 2}%`);
  sheet.style.setProperty("--sheet-frost", spread === 1 ? "none" : `blur(${14 * (1 - spread)}px) saturate(${.85 + .15 * spread})`);
  sheet.style.setProperty("--sheet-content-frost", spread === 1 ? "none" : `blur(${4 * (1 - spread)}px)`);
  const feather = Math.min(viewport * .135, Math.max(0, (sheetTop - lag - header.offsetHeight) * .36));
  const sideFeather = Math.min(58, Math.min(sideInset, 50 - sideInset) * sheet.clientWidth / 100);
  const verticalMask = feather > 1 ?
    `linear-gradient(to bottom, transparent, #0002 ${feather * .22}px, #0007 ${feather * .47}px, #000e ${feather * .82}px, #000 ${feather}px)` :
    "linear-gradient(#000, #000)";
  const horizontalMask = spread < 1 ? `linear-gradient(to right, transparent ${sideInset}%,
    #000 calc(${sideInset}% + ${sideFeather}px), #000 calc(${100 - sideInset}% - ${sideFeather}px),
    transparent ${100 - sideInset}%)` : "linear-gradient(#000, #000)";
  sheet.style.setProperty("--sheet-entrance-fade", feather > 1 || spread < 1 ?
    `${verticalMask}, ${horizontalMask}` : "none");
  coverBackdrop.style.setProperty("--cover-depth", clampProgress(heroProgress / .68));
  coverLight.style.setProperty("--scroll-offset", `${-5 + 14 * heroProgress}%`);
  covers.forEach((frame, index) => {
    frame.style.setProperty("--scroll-offset", `${-8 + 16 * coverProgress[index]}%`);
  });
  movingText.forEach((item, index) => {
    const state = textStates[index];
    item.offset = state.offset;
    item.element.style.setProperty("--scroll-offset", `${item.offset}px`);
    item.element.style.setProperty("--reading-ink", `${state.ink}%`);
  });

  previousTime = moving ? time : 0;
  scrollFrame = moving ? requestAnimationFrame(animateScroll) : 0;
};

const queueScrollMotion = () => {
  if (motionPreference.matches && !scrollFrame) scrollFrame = requestAnimationFrame(animateScroll);
};

window.addEventListener("scroll", queueScrollMotion, { passive: true });
window.addEventListener("resize", queueScrollMotion);
window.addEventListener("pageshow", queueScrollMotion);
motionPreference.addEventListener("change", () => {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  previousTime = 0;
  animatedScroll = window.scrollY;
  coverBackdrop.style.removeProperty("--cover-depth");
  movingText.forEach((item) => {
    item.offset = 0;
    item.element.style.removeProperty("--scroll-offset");
  });
  queueScrollMotion();
});
queueScrollMotion();

// Ease wheel input on the page. Touch, keyboard and dialog scrolling stay native.
let wheelFrame = 0;
let wheelTarget = 0;
let wheelPosition = 0;
let wheelTime = 0;
let wheelDirection = 0;

const stopWheelScroll = () => {
  cancelAnimationFrame(wheelFrame);
  wheelFrame = 0;
  wheelTime = 0;
};

const easeWheelScroll = (time) => {
  const elapsed = wheelTime ? Math.min(time - wheelTime, 48) : 16;
  const maxScroll = document.scrollingElement.scrollHeight - window.innerHeight;
  wheelTarget = Math.min(wheelTarget, Math.max(0, maxScroll));
  wheelPosition += (wheelTarget - wheelPosition) * (1 - Math.exp(-elapsed / 170));
  const settled = Math.abs(wheelTarget - wheelPosition) < 1;

  window.scrollTo({ top: settled ? wheelTarget : wheelPosition, behavior: "instant" });
  wheelTime = settled ? 0 : time;
  wheelFrame = settled ? 0 : requestAnimationFrame(easeWheelScroll);
};

window.addEventListener("wheel", (event) => {
  if (!motionPreference.matches || caseDialog.open || event.defaultPrevented ||
      !event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;

  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  const delta = event.deltaY * unit * .72;
  const direction = Math.sign(delta);
  const maxScroll = document.scrollingElement.scrollHeight - window.innerHeight;
  const current = window.scrollY;

  if (!wheelFrame || direction !== wheelDirection) {
    wheelTarget = current;
    wheelPosition = current;
  }

  const maxLead = window.innerHeight * .85;
  const nextTarget = Math.max(current - maxLead, Math.min(current + maxLead, wheelTarget + delta));
  wheelTarget = Math.max(0, Math.min(maxScroll, nextTarget));
  wheelDirection = direction;
  event.preventDefault();
  if (!wheelFrame) wheelFrame = requestAnimationFrame(easeWheelScroll);
}, { passive: false });

window.addEventListener("pointerdown", stopWheelScroll, { passive: true });
window.addEventListener("keydown", stopWheelScroll);
window.addEventListener("hashchange", stopWheelScroll);
window.addEventListener("pagehide", stopWheelScroll);
motionPreference.addEventListener("change", stopWheelScroll);
