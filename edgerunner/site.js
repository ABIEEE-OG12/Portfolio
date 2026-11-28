import { documentationImages, feedbackEndpoint } from "./config.js";

const form = document.querySelector("#feedback-form");
const submitButton = document.querySelector("#feedback-submit");
const status = document.querySelector("#feedback-status");
const message = document.querySelector("#visitor-message");
const fields = [...form.querySelectorAll(".form-fields input, .form-fields textarea")];
const endpoint = feedbackEndpoint.trim();
const hasValidEndpoint = /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/.test(endpoint);
let sending = false;

function showFeedbackStatus(state, text) {
  status.dataset.state = state;
  status.textContent = text;
}

function setSending(active) {
  sending = active;
  submitButton.disabled = active;
  submitButton.textContent = active ? "Sending…" : "Send feedback";
  fields.forEach(field => { field.readOnly = active; });
}

message.addEventListener("input", () => {
  message.setCustomValidity("");
  if (status.dataset.state === "success") showFeedbackStatus("ready", "");
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!hasValidEndpoint || sending) return;

  if (!message.value.trim()) {
    message.setCustomValidity("Enter your feedback before sending.");
    message.reportValidity();
    return;
  }

  const data = new FormData(form);
  if (data.get("_gotcha")) {
    showFeedbackStatus("error", "The spam check blocked this submission. Please reload the page and try again.");
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  setSending(true);
  showFeedbackStatus("sending", "Sending your feedback…");

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: data,
      signal: controller.signal,
      redirect: "error",
    });
    if (!response.ok) throw new Error("Feedback service rejected the submission.");
    const result = await response.json();
    const confirmed = result?.ok === true || (result?.ok === undefined && typeof result?.next === "string" && result.next.length > 0);
    if (!confirmed || result.error || result.errors?.length) {
      throw new Error("Feedback service did not confirm the submission.");
    }
    form.reset();
    showFeedbackStatus("success", "Thank you. Your feedback was submitted.");
  } catch {
    showFeedbackStatus("error", "We couldn’t confirm your submission. Your text is still here. Please try again.");
  } finally {
    clearTimeout(timeout);
    setSending(false);
  }
});

if (hasValidEndpoint) {
  submitButton.disabled = false;
  document.querySelector("#feedback-availability").hidden = true;
}

async function loadGallery(gallery, images) {
  const grid = gallery.querySelector("[data-gallery-grid]");
  const photos = await Promise.all(images.map(async photo => {
    const image = new Image(photo.width, photo.height);
    image.alt = photo.alt;
    image.src = "./assets/images/" + encodeURIComponent(photo.file);
    try {
      await image.decode();
    } catch {
      return null;
    }

    const figure = document.createElement("figure");
    figure.append(image);
    if (photo.caption) {
      const caption = document.createElement("figcaption");
      caption.textContent = photo.caption;
      figure.append(caption);
    }
    return figure;
  }));

  const figures = photos.filter(Boolean);
  if (figures.length) {
    grid.append(...figures);
    gallery.hidden = false;
  }
}

for (const gallery of document.querySelectorAll("[data-gallery]")) {
  if (!documentationImages.length) break;
  const section = gallery.closest("details");
  if (!section || section.open) {
    loadGallery(gallery, documentationImages);
  } else {
    function loadWhenOpened() {
      if (!section.open) return;
      section.removeEventListener("toggle", loadWhenOpened);
      loadGallery(gallery, documentationImages);
    }
    section.addEventListener("toggle", loadWhenOpened);
  }
}
