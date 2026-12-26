/* ==========================================================================
   boxedin — Client-side interactivity (static / GitHub Pages compatible)
   ========================================================================== */

// Optional: paste a Formspree or Web3Forms endpoint URL here to receive form
// submissions directly by email on GitHub Pages without a backend server.
// Example: "https://formspree.io/f/yourFormId"
const FORM_ENDPOINT = "";
const BUSINESS_EMAIL = "mhboxedin@gmail.com";

document.addEventListener("DOMContentLoaded", () => {
  // Dynamic copyright year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Mobile navigation toggle
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.getElementById("nav-menu");

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Scroll reveal
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealItems.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  // Package quick-select buttons
  const packageSelect = document.getElementById("package");
  document.querySelectorAll(".select-package").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = btn.getAttribute("data-package");
      if (packageSelect && chosen) {
        packageSelect.value = chosen;
        packageSelect.classList.remove("is-invalid");
      }
      const bookSection = document.getElementById("book");
      if (bookSection) {
        bookSection.scrollIntoView({ behavior: "smooth" });
        setTimeout(() => {
          const nameInput = document.getElementById("name");
          if (nameInput) nameInput.focus({ preventScroll: true });
        }, 450);
      }
    });
  });

  // Set minimum date to today for drop-off date inputs
  const dateInput = document.getElementById("dropoff-date");
  const secondTripDateInput = document.getElementById("second-trip-date");
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const minDate = `${yyyy}-${mm}-${dd}`;
  if (dateInput) dateInput.min = minDate;
  if (secondTripDateInput) secondTripDateInput.min = minDate;

  // Toggle second pickup & drop-off details
  const tripRadios = document.querySelectorAll('input[name="trips"]');
  const secondTripFields = document.getElementById("second-trip-fields");
  const secondTripItemsInput = document.getElementById("second-trip-items");

  const syncTripFields = () => {
    const selected = document.querySelector('input[name="trips"]:checked');
    const isTwoTrips = selected?.value === "2 pickups & drop-offs";
    if (secondTripFields) {
      secondTripFields.hidden = !isTwoTrips;
    }
    if (!isTwoTrips) {
      if (secondTripDateInput) secondTripDateInput.value = "";
      if (secondTripItemsInput) secondTripItemsInput.value = "";
    }
  };

  tripRadios.forEach((radio) => {
    radio.addEventListener("change", syncTripFields);
  });
  syncTripFields();

  // FAQ Accordion
  document.querySelectorAll(".faq-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const expanded = trigger.getAttribute("aria-expanded") === "true";
      const panel = trigger.nextElementSibling;
      trigger.setAttribute("aria-expanded", String(!expanded));
      if (panel) {
        panel.hidden = expanded;
      }
    });
  });

  // Booking Form Validation & Submission
  const form = document.getElementById("booking-form");
  const successBox = document.getElementById("booking-success");
  const successMessage = document.getElementById("success-message");
  const summaryEl = document.getElementById("request-summary");
  const mailtoLink = document.getElementById("mailto-link");
  const copyBtn = document.getElementById("copy-summary-btn");
  const newRequestBtn = document.getElementById("new-request-btn");
  const submitBtn = document.getElementById("submit-btn");

  const setError = (fieldName, message) => {
    const errorEl = document.querySelector(`[data-error-for="${fieldName}"]`);
    const inputEl = form?.querySelector(`[name="${fieldName}"]`);
    if (errorEl) errorEl.textContent = message;
    if (inputEl) inputEl.classList.toggle("is-invalid", Boolean(message));
  };

  const validateForm = () => {
    if (!form) return false;
    let valid = true;

    const requiredFields = [
      { name: "name", label: "Please enter your name." },
      { name: "phone", label: "Please enter your phone number." },
      { name: "email", label: "Please enter a valid email address." },
      { name: "dropoffDate", label: "Please choose a preferred drop-off date." },
      { name: "package", label: "Please select a package." },
      { name: "pickupArea", label: "Please enter the pickup address or area." },
      { name: "destArea", label: "Please enter the destination address or area." },
    ];

    requiredFields.forEach(({ name, label }) => {
      const input = form.querySelector(`[name="${name}"]`);
      const value = input ? input.value.trim() : "";
      if (!value) {
        setError(name, label);
        valid = false;
        return;
      }
      if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        setError(name, "Please enter a valid email address.");
        valid = false;
        return;
      }
      setError(name, "");
    });

    return valid;
  };

  if (form) {
    form.querySelectorAll("input, select, textarea").forEach((el) => {
      el.addEventListener("input", () => {
        if (el.name) setError(el.name, "");
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!validateForm()) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const isTwoTrips = data.trips === "2 pickups & drop-offs";
      const summary = [
        "boxedin — Drop-Off Quote Request",
        "--------------------------------",
        `Name: ${data.name}`,
        `Phone: ${data.phone}`,
        `Email: ${data.email}`,
        `Package: ${data.package}`,
        `Trips: ${isTwoTrips ? "2 pickups & drop-offs (+$149)" : "1 pickup & drop-off"}`,
        `Preferred Drop-Off: ${data.dropoffDate}`,
        isTwoTrips && data.secondTripDate
          ? `Second Haul Date: ${data.secondTripDate}`
          : null,
        isTwoTrips && data.secondTripItems?.trim()
          ? `Second Load Items: ${data.secondTripItems.trim()}`
          : null,
        `Pickup Area: ${data.pickupArea}`,
        `Destination Area: ${data.destArea}`,
        data.notes?.trim() ? `Notes: ${data.notes.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      const subject = encodeURIComponent(`boxedin Quote Request — ${data.dropoffDate}`);
      const body = encodeURIComponent(summary);

      if (summaryEl) summaryEl.textContent = summary;
      if (mailtoLink) mailtoLink.href = `mailto:${BUSINESS_EMAIL}?subject=${subject}&body=${body}`;

      if (FORM_ENDPOINT) {
        const originalText = submitBtn?.textContent || "Request Drop-Off Quote";
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Sending...";
        }

        try {
          const response = await fetch(FORM_ENDPOINT, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
          });
          if (!response.ok) throw new Error("Network error");
          if (successMessage) {
            successMessage.textContent =
              "Thanks! Your request has been sent. We'll reach out soon to confirm your drop-off window.";
          }
          if (mailtoLink) mailtoLink.hidden = true;
        } catch {
          if (successMessage) {
            successMessage.textContent =
              "We couldn't reach the online form right now. Use the button below to email us your summary directly.";
          }
          if (mailtoLink) mailtoLink.hidden = false;
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
          }
        }
      } else {
        if (successMessage) {
          successMessage.textContent =
            "Thanks! Review your moving request summary below, then send it via email or copy it to reach out.";
        }
        if (mailtoLink) mailtoLink.hidden = false;
      }

      form.hidden = true;
      if (successBox) successBox.hidden = false;
    });
  }

  if (copyBtn && summaryEl) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summaryEl.textContent || "");
        const prev = copyBtn.textContent;
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = prev;
        }, 1800);
      } catch {
        copyBtn.textContent = "Select & Copy Above";
      }
    });
  }

  if (newRequestBtn && form && successBox) {
    newRequestBtn.addEventListener("click", () => {
      form.reset();
      syncTripFields();
      form.hidden = false;
      successBox.hidden = true;
    });
  }
});
