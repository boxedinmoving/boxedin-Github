/* ==========================================================================
   boxedin — Client-side interactivity (static / GitHub Pages compatible)
   ========================================================================== */

// Optional: paste a Formspree or Web3Forms endpoint URL here to receive form
// submissions directly by email on GitHub Pages without a backend server.
// Example: "https://formspree.io/f/yourFormId"
const FORM_ENDPOINT = "";
const BUSINESS_EMAIL = "mhboxedin@gmail.com";

// Live quote calculator settings (update Custom pricing anytime)
const PRICING = {
  packages: {
    "Studio / 1-BR ($349)": { base: 349, totes: 20, days: 4 },
    "2-BR Home ($449)": { base: 449, totes: 35, days: 7 },
    "3+ BR Home ($549)": { base: 549, totes: 50, days: 10 },
  },
  extraDayFee: 79,
  discountAfterDays: 5, // days beyond 5 drop to the discounted daily rate
  discountedExtraDayFee: 39,
  extraTripFee: 149,
  // Fill in these numbers to show a full automatic total for Custom Package:
  custom: {
    basePrice: 199, // 1 rental day (trailer drop-off + 1 pickup & drop-off)
    includedDays: 1,
    pricePerTote: 4, // $4 per 102L reusable tote
  },
};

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

  // Package quick-select buttons & custom package builder
  const packageSelect = document.getElementById("package");
  const customPackageFields = document.getElementById("custom-package-fields");
  const standardTripFieldset = document.getElementById("standard-trip-fieldset");
  const customDaysInput = document.getElementById("custom-days");
  const customTotesInput = document.getElementById("custom-totes");
  const customExtraTripsInput = document.getElementById("custom-extra-trips");
  const customSummaryText = document.getElementById("custom-summary-text");
  const quoteEstimate = document.getElementById("quote-estimate");
  const quoteEstimateLines = document.getElementById("quote-estimate-lines");
  const quoteTotalLabel = document.getElementById("quote-total-label");
  const quoteTotalValue = document.getElementById("quote-total-value");
  const quoteEstimateNote = document.getElementById("quote-estimate-note");

  // Extra haul details (shared cleanly between standard 2-trip & custom builder)
  const secondTripFields = document.getElementById("second-trip-fields");
  const secondTripDateInput = document.getElementById("second-trip-date");
  const secondTripItemsInput = document.getElementById("second-trip-items");
  const secondTripHeading = secondTripFields?.querySelector(".second-trip-heading");
  const tripRadios = document.querySelectorAll('input[name="trips"]');

  const clampInput = (input, fallback) => {
    if (!input) return fallback;
    const min = input.min !== "" ? Number(input.min) : -Infinity;
    const max = input.max !== "" ? Number(input.max) : Infinity;
    let val = Number(input.value);
    if (Number.isNaN(val)) val = fallback;
    val = Math.min(max, Math.max(min, val));
    input.value = String(val);
    return val;
  };

  const computeEstimate = () => {
    const pkg = packageSelect?.value || "";
    if (!pkg) return null;

    if (pkg === "Custom Package") {
      const days = clampInput(customDaysInput, 1);
      const totes = clampInput(customTotesInput, 25);
      const extraTrips = clampInput(customExtraTripsInput, 0);
      const extraTripCost = extraTrips * PRICING.extraTripFee;
      const lines = [
        { label: `Rental duration`, value: `${days} ${days === 1 ? "day" : "days"}` },
        { label: `102L reusable totes`, value: totes === 0 ? "0 (furniture only)" : `${totes} totes` },
      ];

      if (extraTrips > 0) {
        lines.push({
          label: `Extra pickups & drop-offs (${extraTrips} × $${PRICING.extraTripFee})`,
          value: `+$${extraTripCost}`,
        });
      }

      if (PRICING.custom.basePrice !== null) {
        const extraDays = Math.max(0, days - PRICING.custom.includedDays);
        const regularExtraMax = Math.max(0, PRICING.discountAfterDays - PRICING.custom.includedDays);
        const regularExtraDays = Math.min(extraDays, regularExtraMax);
        const discountedExtraDays = Math.max(0, extraDays - regularExtraMax);
        const regularExtraCost = regularExtraDays * PRICING.extraDayFee;
        const discountedExtraCost = discountedExtraDays * PRICING.discountedExtraDayFee;
        const extraDayCost = regularExtraCost + discountedExtraCost;
        const toteRate = PRICING.custom.pricePerTote;
        const toteCost = toteRate !== null ? totes * toteRate : 0;
        const total = PRICING.custom.basePrice + toteCost + extraDayCost + extraTripCost;
        const customLines = [
          {
            label: `Base trailer & haul (${PRICING.custom.includedDays} day included)`,
            value: `$${PRICING.custom.basePrice}`,
          },
        ];
        if (extraDays > 0) {
          customLines.push({
            label: `Additional days (${extraDays} × $${PRICING.extraDayFee})`,
            value: `$${extraDays * PRICING.extraDayFee}`,
          });
        }
        if (discountedExtraDays > 0) {
          const perDaySavings = PRICING.extraDayFee - PRICING.discountedExtraDayFee;
          const discountTotal = discountedExtraDays * perDaySavings;
          customLines.push({
            label: `Extended-stay discount (${discountedExtraDays} ${discountedExtraDays === 1 ? "day" : "days"} × $${perDaySavings} off)`,
            value: `-$${discountTotal}`,
            isDiscount: true,
          });
        }
        if (toteRate !== null && totes > 0) {
          customLines.push({
            label: `${totes} × 102L totes ($${toteRate}/tote)`,
            value: `$${toteCost}`,
          });
        } else {
          customLines.push({
            label: `102L reusable totes`,
            value: totes === 0 ? "0 (furniture only)" : `${totes} totes`,
          });
        }
        if (extraTrips > 0) {
          customLines.push({
            label: `Extra pickups & drop-offs (${extraTrips} × $${PRICING.extraTripFee})`,
            value: `+$${extraTripCost}`,
          });
        }
        const toteNote =
          toteRate === null && totes > 0
            ? " Any tote fee is confirmed before drop-off."
            : "";
        return {
          lines: customLines,
          totalLabel: toteRate === null && totes > 0 ? "Estimated subtotal" : "Estimated total",
          totalText: `$${total}`,
          summaryText:
            toteRate === null && totes > 0
              ? `$${total} (trailer, days & hauls; ${totes} totes confirmed with quote)`
              : `$${total}`,
          note: `Padlock, dolly & tie-down straps included.${toteNote}`,
        };
      }

      return {
        lines,
        totalLabel: extraTrips > 0 ? "Known add-ons so far" : "Custom quote",
        totalText: extraTrips > 0 ? `+$${extraTripCost}` : "To be quoted",
        summaryText: extraTrips > 0 ? `Custom quote (includes +$${extraTripCost} for ${extraTrips} extra haul${extraTrips === 1 ? "" : "s"})` : "Custom quote (to be confirmed)",
        note: `Base trailer & tote pricing confirmed via email. Additional days are $${PRICING.extraDayFee}/day and extra pickups & drop-offs are $${PRICING.extraTripFee} each.`,
      };
    }

    const tier = PRICING.packages[pkg];
    if (!tier) return null;

    const selectedTrip = document.querySelector('input[name="trips"]:checked');
    const isTwoTrips = selectedTrip?.value === "2 pickups & drop-offs";
    const extraTripCost = isTwoTrips ? PRICING.extraTripFee : 0;
    const total = tier.base + extraTripCost;
    const lines = [
      { label: `${pkg.split(" (")[0]} (${tier.totes} totes, up to ${tier.days} days)`, value: `$${tier.base}` },
    ];
    if (isTwoTrips) {
      lines.push({ label: `Extra pickup & drop-off`, value: `+$${extraTripCost}` });
    }
    return {
      lines,
      totalLabel: "Estimated total",
      totalText: `$${total}`,
      summaryText: `$${total}`,
      note: `Padlock, dolly & tie-down straps included. Additional days are $${PRICING.extraDayFee}/day.`,
    };
  };

  const renderEstimate = () => {
    if (!quoteEstimate || !quoteEstimateLines || !quoteTotalLabel || !quoteTotalValue || !quoteEstimateNote) {
      return;
    }
    const est = computeEstimate();
    if (!est) {
      quoteEstimate.hidden = true;
      return;
    }
    quoteEstimateLines.innerHTML = est.lines
      .map(
        (line) =>
          `<div class="quote-line${line.isDiscount ? " quote-line-discount" : ""}"><span>${line.label}</span><span>${line.value}</span></div>`
      )
      .join("");
    quoteTotalLabel.textContent = est.totalLabel;
    quoteTotalValue.textContent = est.totalText;
    quoteEstimateNote.textContent = est.note;
    quoteEstimate.hidden = false;
  };

  const syncCustomReadouts = () => {
    const days = clampInput(customDaysInput, 1);
    const totes = clampInput(customTotesInput, 25);
    const extraTrips = clampInput(customExtraTripsInput, 0);
    const totalTrips = 1 + extraTrips;

    if (customSummaryText) {
      const daysLabel = `${days} ${days === 1 ? "day" : "days"}`;
      const totesLabel = totes === 0 ? "0 totes (furniture only)" : `${totes} × 102L totes`;
      const tripsLabel =
        extraTrips === 0
          ? "1 total pickup & drop-off"
          : `${totalTrips} total (${extraTrips} extra, +$${extraTrips * PRICING.extraTripFee})`;
      customSummaryText.textContent = `${daysLabel} · ${totesLabel} · ${tripsLabel}`;
    }
    renderEstimate();
  };

  const syncTripFields = () => {
    const isCustom = packageSelect?.value === "Custom Package";
    let showExtraHaul = false;

    if (isCustom) {
      const extraTrips = Number(customExtraTripsInput?.value || 0);
      showExtraHaul = extraTrips > 0;
      if (secondTripHeading) {
        secondTripHeading.textContent =
          extraTrips === 1
            ? "Extra haul details (optional)"
            : `Extra haul details — ${extraTrips} additional loads (optional)`;
      }
    } else {
      const selected = document.querySelector('input[name="trips"]:checked');
      showExtraHaul = selected?.value === "2 pickups & drop-offs";
      if (secondTripHeading) {
        secondTripHeading.textContent = "Second haul details (optional)";
      }
    }

    if (secondTripFields) {
      secondTripFields.hidden = !showExtraHaul;
    }
    if (!showExtraHaul) {
      if (secondTripDateInput) secondTripDateInput.value = "";
      if (secondTripItemsInput) secondTripItemsInput.value = "";
    }
    renderEstimate();
  };

  const syncCustomPackageFields = () => {
    const isCustom = packageSelect?.value === "Custom Package";
    if (customPackageFields) {
      customPackageFields.hidden = !isCustom;
    }
    if (standardTripFieldset) {
      standardTripFieldset.hidden = isCustom;
    }
    syncCustomReadouts();
    syncTripFields();
  };

  document.querySelectorAll(".stepper-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-step-target");
      const delta = Number(btn.getAttribute("data-step") || 0);
      const input = targetId ? document.getElementById(targetId) : null;
      if (!input) return;
      const min = input.min !== "" ? Number(input.min) : -Infinity;
      const max = input.max !== "" ? Number(input.max) : Infinity;
      const next = Math.min(max, Math.max(min, Number(input.value || 0) + delta));
      input.value = String(next);
      syncCustomReadouts();
      syncTripFields();
    });
  });

  [customDaysInput, customTotesInput, customExtraTripsInput].forEach((input) => {
    if (input) {
      input.addEventListener("change", () => {
        syncCustomReadouts();
        syncTripFields();
      });
      input.addEventListener("input", () => {
        if (input.value !== "") {
          syncCustomReadouts();
          syncTripFields();
        }
      });
    }
  });

  if (packageSelect) {
    packageSelect.addEventListener("change", syncCustomPackageFields);
  }
  tripRadios.forEach((radio) => {
    radio.addEventListener("change", syncTripFields);
  });

  document.querySelectorAll(".select-package").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = btn.getAttribute("data-package");
      if (packageSelect && chosen) {
        packageSelect.value = chosen;
        packageSelect.classList.remove("is-invalid");
        syncCustomPackageFields();
      }
      const bookSection = document.getElementById("book");
      if (bookSection) {
        bookSection.scrollIntoView({ behavior: "smooth" });
        setTimeout(() => {
          const focusTarget =
            chosen === "Custom Package"
              ? document.getElementById("custom-days")
              : document.getElementById("name");
          if (focusTarget) focusTarget.focus({ preventScroll: true });
        }, 450);
      }
    });
  });

  // Set minimum date to today for drop-off date inputs
  const dateInput = document.getElementById("dropoff-date");
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const minDate = `${yyyy}-${mm}-${dd}`;
  if (dateInput) dateInput.min = minDate;
  if (secondTripDateInput) secondTripDateInput.min = minDate;

  syncCustomPackageFields();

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
      { name: "pickupArea", label: "Please enter the pickup address." },
      { name: "destArea", label: "Please enter the destination address." },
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

      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());
      const isCustomPackage = data.package === "Custom Package";
      const extraTripsCount = isCustomPackage ? Number(data.customExtraTrips || 0) : 0;
      const isTwoTrips = !isCustomPackage && data.trips === "2 pickups & drop-offs";
      const hasExtraHaul = isCustomPackage ? extraTripsCount > 0 : isTwoTrips;
      const tripsLine = isCustomPackage
        ? extraTripsCount === 0
          ? "Pickups & Drop-Offs: 1 total (0 additional)"
          : `Pickups & Drop-Offs: ${1 + extraTripsCount} total (${extraTripsCount} additional, +$${extraTripsCount * 149})`
        : `Trips: ${isTwoTrips ? "2 pickups & drop-offs (+$149)" : "1 pickup & drop-off"}`;

      const est = computeEstimate();
      const summary = [
        "boxedin — Drop-Off Quote Request",
        "--------------------------------",
        `Name: ${data.name}`,
        `Phone: ${data.phone}`,
        `Email: ${data.email}`,
        `Package: ${data.package}`,
        isCustomPackage
          ? `Rental Days: ${data.customDays || 1}`
          : null,
        isCustomPackage
          ? `Totes: ${Number(data.customTotes || 0)} × 102L totes`
          : null,
        tripsLine,
        est ? `Estimated Total: ${est.summaryText}` : null,
        `Preferred Drop-Off: ${data.dropoffDate}`,
        hasExtraHaul && data.secondTripDate
          ? `Extra Haul Date: ${data.secondTripDate}`
          : null,
        hasExtraHaul && data.secondTripItems?.trim()
          ? `Extra Load Items: ${data.secondTripItems.trim()}`
          : null,
        `Pickup Address: ${data.pickupArea}`,
        `Destination Address: ${data.destArea}`,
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
      syncCustomPackageFields();
      syncCustomReadouts();
      syncTripFields();
      form.hidden = false;
      successBox.hidden = true;
    });
  }
});
