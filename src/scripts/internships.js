const ACTION_URL = "/api/internships";

function setFieldError(name, message) {
  const el = document.querySelector(`[data-error-for="${name}"]`);
  if (el) el.textContent = message;
}

function syncTrackCards(cards, selectedValue) {
  cards.forEach((card) => {
    const match = card.getAttribute("data-track") === selectedValue;
    card.setAttribute("aria-pressed", match ? "true" : "false");
  });
}

function validateInternshipForm(form) {
  let valid = true;
  const requiredFields = [
    ["fullName", "Please enter your full name."],
    ["email", "Please enter a valid email address."],
    ["phone", "Please enter your phone or WhatsApp number."],
    ["college", "Please enter your college or university name."],
    ["degree", "Please enter your degree, branch, and current year."],
    ["track", "Please select a preferred internship track."],
    ["note", "Please enter a brief note (up to 300 characters)."]
  ];

  requiredFields.forEach(([name, msg]) => {
    const input = form.elements.namedItem(name);
    if (!input || !input.value.trim() || (name === "email" && !input.checkValidity())) {
      setFieldError(name, msg);
      valid = false;
    } else {
      setFieldError(name, "");
    }
  });

  const urlInput = form.elements.namedItem("portfolioUrl");
  if (urlInput && urlInput.value.trim() && !urlInput.checkValidity()) {
    setFieldError("portfolioUrl", "Please enter a valid URL starting with https:// or http://.");
    valid = false;
  } else {
    setFieldError("portfolioUrl", "");
  }

  const consent = form.elements.namedItem("consent");
  if (!consent || !consent.checked) {
    setFieldError("consent", "You must confirm the ₹0 fee and unpaid terms to apply.");
    valid = false;
  } else {
    setFieldError("consent", "");
  }

  return valid;
}

async function submitApplication(form, els) {
  els.statusBox.hidden = true;
  if (!validateInternshipForm(form)) return;

  els.submitBtn.disabled = true;
  els.submitBtn.textContent = "Submitting...";
  const data = Object.fromEntries(new FormData(form).entries());
  data.consent = form.elements.namedItem("consent")?.checked === true;

  try {
    const res = await fetch(ACTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data)
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    form.hidden = true;
    els.confirmSummary.textContent = `Thank you, ${data.fullName}. Your application for "${data.track}" has been submitted. Kinbo Technologies charges ₹0 at all stages.`;
    els.confirmPanel.hidden = false;
  } catch {
    els.statusBox.hidden = false;
  } finally {
    els.submitBtn.disabled = false;
    els.submitBtn.textContent = "Submit Application";
  }
}

export function initInternshipsPage() {
  const form = document.getElementById("internship-form");
  const trackSelect = document.getElementById("track");
  if (!form || !trackSelect) return;

  const trackCards = document.querySelectorAll(".track-card");
  const noteInput = document.getElementById("note");
  const noteCounter = document.getElementById("note-counter");
  const els = {
    submitBtn: document.getElementById("submit-btn"),
    statusBox: document.getElementById("form-status"),
    confirmPanel: document.getElementById("confirmation-panel"),
    confirmSummary: document.getElementById("confirmation-summary")
  };

  trackCards.forEach((card) => {
    card.addEventListener("click", () => {
      const value = card.getAttribute("data-track") || "";
      trackSelect.value = value;
      syncTrackCards(trackCards, value);
      setFieldError("track", "");
      document.getElementById("apply-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  trackSelect.addEventListener("change", () => syncTrackCards(trackCards, trackSelect.value));
  noteInput?.addEventListener("input", () => {
    if (noteCounter) noteCounter.textContent = `${noteInput.value.length} / 300`;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitApplication(form, els);
  });

  document.getElementById("retry-submit-btn")?.addEventListener("click", () => submitApplication(form, els));
  document.getElementById("reset-form-btn")?.addEventListener("click", () => {
    form.reset();
    if (noteCounter) noteCounter.textContent = "0 / 300";
    syncTrackCards(trackCards, "");
    els.confirmPanel.hidden = true;
    form.hidden = false;
  });
}
