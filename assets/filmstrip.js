const film = document.querySelector("[data-filmstrip]");

if (film) {
  const viewport = film.querySelector("[data-film-window]");
  const track = film.querySelector("[data-film-track]");
  const controls = film.querySelector("[data-controls]");
  const motion = film.querySelector("[data-motion]");
  const previous = film.querySelector("[data-prev]");
  const next = film.querySelector("[data-next]");
  const cards = [...track.children];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const idleTime = 1800;

  function copyCards() {
    return cards.map(card => {
      const copy = card.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      copy.querySelector("a").tabIndex = -1;
      return copy;
    });
  }

  const before = copyCards();
  const after = copyCards();
  track.prepend(...before);
  track.append(...after);

  let start = 0;
  let cycle = 0;
  let frame = 0;
  let lastTime = 0;
  let fractionalPixels = 0;
  let resumeTimer = 0;
  let visible = false;
  let hovering = false;
  let focusPaused = false;
  let manuallyPaused = false;
  let pointer = null;
  let suppressClick = false;

  function wrap(scrollPosition) {
    if (!cycle) return scrollPosition;
    const offset = scrollPosition - start;
    return start + ((offset % cycle) + cycle) % cycle;
  }

  function measure() {
    const phase = cycle ? (wrap(viewport.scrollLeft) - start) / cycle : 0;
    start = cards[0].offsetLeft - before[0].offsetLeft;
    cycle = after[0].offsetLeft - cards[0].offsetLeft;
    viewport.scrollLeft = start + phase * cycle;
  }

  function shouldRun() {
    return visible && !document.hidden && !hovering && !focusPaused
      && !manuallyPaused && !reduced.matches && !pointer && !resumeTimer;
  }

  function animate(now) {
    if (lastTime) {
      fractionalPixels += Math.min(now - lastTime, 50) * .022;
      const pixels = Math.floor(fractionalPixels);
      if (pixels) {
        viewport.scrollLeft = wrap(viewport.scrollLeft + pixels);
        fractionalPixels -= pixels;
      }
    }
    lastTime = now;
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    if (shouldRun()) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      fractionalPixels = 0;
    }
  }

  function pauseForInteraction() {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      resumeTimer = 0;
      updateMotion();
    }, idleTime);
    updateMotion();
  }

  function updateMotionButton() {
    motion.hidden = reduced.matches;
    motion.textContent = manuallyPaused ? "Play" : "Pause";
    motion.setAttribute("aria-label", manuallyPaused ? "Play automatic scrolling" : "Pause automatic scrolling");
    updateMotion();
  }

  function step(direction) {
    pauseForInteraction();
    viewport.scrollLeft = wrap(viewport.scrollLeft);
    const spacing = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : cards[0].offsetWidth;
    viewport.scrollBy({ left: direction * spacing, behavior: reduced.matches ? "instant" : "smooth" });
  }

  new ResizeObserver(measure).observe(viewport);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .1;
    updateMotion();
  }, { threshold: .1 }).observe(viewport);

  document.addEventListener("visibilitychange", updateMotion);
  reduced.addEventListener("change", updateMotionButton);
  motion.addEventListener("click", () => {
    manuallyPaused = !manuallyPaused;
    updateMotionButton();
  });
  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));

  film.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    hovering = true;
    updateMotion();
  });
  film.addEventListener("pointerleave", event => {
    if (event.pointerType !== "mouse") return;
    hovering = false;
    pauseForInteraction();
  });

  film.addEventListener("focusin", event => {
    focusPaused = event.target === viewport || event.target.matches(":focus-visible");
    updateMotion();
  });
  film.addEventListener("focusout", event => {
    if (film.contains(event.relatedTarget)) return;
    focusPaused = false;
    pauseForInteraction();
  });
  viewport.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });

  viewport.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    pointer = { id: event.pointerId, x: event.clientX, mouse: event.pointerType === "mouse", dragging: false };
    pauseForInteraction();
  });

  viewport.addEventListener("pointermove", event => {
    if (!pointer?.mouse || event.pointerId !== pointer.id) return;
    const delta = pointer.x - event.clientX;
    if (!pointer.dragging && Math.abs(delta) < 6) return;
    if (!pointer.dragging) {
      pointer.dragging = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add("is-dragging");
    }
    viewport.scrollLeft = wrap(viewport.scrollLeft + delta);
    pointer.x = event.clientX;
  });

  function finishPointer(event) {
    if (!pointer || event.pointerId !== pointer.id) return;
    suppressClick = pointer.dragging;
    pointer = null;
    viewport.classList.remove("is-dragging");
    pauseForInteraction();
  }
  window.addEventListener("pointerup", finishPointer);
  window.addEventListener("pointercancel", finishPointer);

  viewport.addEventListener("dragstart", event => event.preventDefault());
  viewport.addEventListener("click", event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  viewport.addEventListener("wheel", event => {
    if (event.deltaX || event.shiftKey) pauseForInteraction();
  }, { passive: true });
  viewport.addEventListener("scroll", () => {
    if (pointer || resumeTimer) pauseForInteraction();
  }, { passive: true });

  measure();
  updateMotionButton();
  viewport.classList.add("is-ready");
  controls.hidden = false;
}
