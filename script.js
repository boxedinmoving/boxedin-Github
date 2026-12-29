/* ==========================================================================
   boxedin — Client-side interactivity (static / GitHub Pages compatible)
   ========================================================================== */

// FormSubmit AJAX endpoint — sends every submission directly to mhboxedin@gmail.com
// (One-time activation: submit once from https://www.boxedin.ca/ and click "Activate Form" in Gmail)
const FORM_ENDPOINT = "https://formsubmit.co/ajax/mhboxedin@gmail.com";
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
    pricePerTote: 4, // $4 per 102L reusable tote (60+ in Tote Rental Only; custom package)
    toteTiers: {
      smallMax: 29, // 20–29 totes = $6/tote
      smallPrice: 6,
      midMax: 59, // 30–59 totes = $5/tote
      midPrice: 5,
      bulkPrice: 4, // 60+ totes = $4/tote
    },
    binIncludedDays: 7,
    binShortRentalDiscountPercent: 0.10, // -10% when under 7 days
    binExtraDayPercent: 0.10, // +10% of bin total per day beyond 7 days
  },
};

const formatMoney = (amount) => {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2)}`;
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
  const builderHeading = document.getElementById("builder-heading");
  const builderGrid = document.getElementById("builder-grid");
  const builderCardDays = document.getElementById("builder-card-days");
  const builderCardTotes = document.getElementById("builder-card-totes");
  const builderCardExtraTrips = document.getElementById("builder-card-extra-trips");
  const builderDaysHint = document.getElementById("builder-days-hint");
  const builderTotesHint = document.getElementById("builder-totes-hint");
  const builderNote = document.getElementById("builder-note");
  const standardTripFieldset = document.getElementById("standard-trip-fieldset");
  const customDaysInput = document.getElementById("custom-days");
  const customTotesInput = document.getElementById("custom-totes");
  const customExtraTripsInput = document.getElementById("custom-extra-trips");
  const customSummaryText = document.getElementById("custom-summary-text");

  const isBuilderMode = (pkg) =>
    pkg === "Custom Package" ||
    pkg === "Tote Rental Only" ||
    pkg === "Trailer Rental Only";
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

  const clampInput = (input, fallback, writeBack = true) => {
    if (!input) return fallback;
    const min = input.min !== "" ? Number(input.min) : -Infinity;
    const max = input.max !== "" ? Number(input.max) : Infinity;
    let val = Number(input.value);
    if (input.value === "" || Number.isNaN(val)) val = fallback;
    val = Math.min(max, Math.max(min, val));
    if (writeBack) {
      input.value = String(val);
    }
    return val;
  };

  const computeEstimate = (writeBack = true) => {
    const pkg = packageSelect?.value || "";
    if (!pkg) return null;

    if (pkg === "Tote Rental Only") {
      const days = clampInput(customDaysInput, 1, writeBack);
      const totes = clampInput(customTotesInput, 20, writeBack);
      const { smallMax, smallPrice, midMax, midPrice, bulkPrice } = PRICING.custom.toteTiers;
      const activeRate =
        totes <= smallMax ? smallPrice : totes <= midMax ? midPrice : bulkPrice;
      const binSubtotal = totes * activeRate;
      const extraBinDays = Math.max(0, days - PRICING.custom.binIncludedDays);
      const qualifiesShortDiscount = days < PRICING.custom.binIncludedDays;
      const shortDiscountAmount = qualifiesShortDiscount
        ? binSubtotal * PRICING.custom.binShortRentalDiscountPercent
        : 0;
      const perExtraDayFee = binSubtotal * PRICING.custom.binExtraDayPercent;
      const extraDaysCost = extraBinDays * perExtraDayFee;
      const total = binSubtotal - shortDiscountAmount + extraDaysCost;
      const lines = [
        {
          label: `${totes} × 102L reusable totes ($${activeRate}/tote)`,
          value: formatMoney(binSubtotal),
        },
      ];
      if (qualifiesShortDiscount) {
        lines.push({
          label: `Short-rental discount (10% off under ${PRICING.custom.binIncludedDays} days)`,
          value: `-${formatMoney(shortDiscountAmount)}`,
          isDiscount: true,
        });
      }
      lines.push({
        label: "Requested duration",
        value: `${days} ${days === 1 ? "day" : "days"}`,
      });
      if (extraBinDays > 0) {
        lines.push({
          label: `Extended days (${extraBinDays} × 10% = ${formatMoney(perExtraDayFee)}/day)`,
          value: `+${formatMoney(extraDaysCost)}`,
        });
      }
      const adjustmentNote = qualifiesShortDiscount
        ? `; includes 10% short-rental discount`
        : extraBinDays > 0
        ? `; includes +${formatMoney(extraDaysCost)} for ${extraBinDays} extra day${extraBinDays === 1 ? "" : "s"}`
        : "";
      return {
        lines,
        totalLabel: "Estimated tote total",
        totalText: formatMoney(total),
        summaryText: `${formatMoney(total)} (${totes} × 102L totes @ $${activeRate}/tote, ${days} ${days === 1 ? "day" : "days"}${adjustmentNote})`,
        note: "Totes only — no trailer included. $6 (20–29), $5 (30–59), $4 (60+). 10% off under 7 days; +10%/day after 7 days.",
      };
    }

    if (pkg === "Custom Package" || pkg === "Trailer Rental Only") {
      const isTrailerOnly = pkg === "Trailer Rental Only";
      const days = isTrailerOnly ? 1 : clampInput(customDaysInput, 1, writeBack);
      const totes = isTrailerOnly ? 0 : clampInput(customTotesInput, 25, writeBack);
      const extraTrips = clampInput(customExtraTripsInput, 0, writeBack);
      const extraTripCost = extraTrips * PRICING.extraTripFee;
      const lines = [
        { label: `Rental duration`, value: `${days} ${days === 1 ? "day" : "days"}` },
      ];
      if (!isTrailerOnly) {
        lines.push({
          label: `102L reusable totes`,
          value: totes === 0 ? "0 (furniture only)" : `${totes} totes`,
        });
      }

      if (extraTrips > 0) {
        lines.push({
          label: `Extra pickups & drop-offs (${extraTrips} × $${PRICING.extraTripFee})`,
          value: `+$${extraTripCost}`,
        });
      }

      if (PRICING.custom.basePrice !== null) {
        const extraDays = Math.max(0, days - PRICING.custom.includedDays);
        const regularExtraMax = Math.max(0, PRICING.discountAfterDays - PRICING.custom.includedDays);
        const discountedExtraDays = Math.max(0, extraDays - regularExtraMax);
        const extraDayCost =
          extraDays * PRICING.extraDayFee -
          discountedExtraDays * (PRICING.extraDayFee - PRICING.discountedExtraDayFee);
        const toteRate = PRICING.custom.pricePerTote;
        const toteCost = !isTrailerOnly && toteRate !== null ? totes * toteRate : 0;
        const total = PRICING.custom.basePrice + toteCost + extraDayCost + extraTripCost;
        const customLines = [
          {
            label: isTrailerOnly
              ? `Same-day trailer & haul (1 day)`
              : `Base trailer & haul (${PRICING.custom.includedDays} day included)`,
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
        if (!isTrailerOnly) {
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
        }
        if (extraTrips > 0) {
          customLines.push({
            label: `Extra pickups & drop-offs (${extraTrips} × $${PRICING.extraTripFee})`,
            value: `+$${extraTripCost}`,
          });
        }
        const toteNote =
          !isTrailerOnly && toteRate === null && totes > 0
            ? " Any tote fee is confirmed before drop-off."
            : "";
        return {
          lines: customLines,
          totalLabel: !isTrailerOnly && toteRate === null && totes > 0 ? "Estimated subtotal" : "Estimated total",
          totalText: `$${total}`,
          summaryText:
            !isTrailerOnly && toteRate === null && totes > 0
              ? `$${total} (trailer, days & hauls; ${totes} totes confirmed with quote)`
              : `$${total}`,
          note: isTrailerOnly
            ? `Same-day haul only (no overnight trailer). Moving dolly included. No totes included.`
            : `Moving dolly included.${toteNote}`,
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
      note: `Moving dolly included. Additional days are $${PRICING.extraDayFee}/day.`,
    };
  };

  const renderEstimate = (writeBack = true) => {
    if (!quoteEstimate || !quoteEstimateLines || !quoteTotalLabel || !quoteTotalValue || !quoteEstimateNote) {
      return;
    }
    const est = computeEstimate(writeBack);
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

  const syncCustomReadouts = (writeBack = true) => {
    const pkg = packageSelect?.value || "";
    const days = clampInput(customDaysInput, 1, writeBack);
    const totes = clampInput(customTotesInput, 20, writeBack);
    const extraTrips = clampInput(customExtraTripsInput, 0, writeBack);
    const totalTrips = 1 + extraTrips;

    if (customSummaryText) {
      const daysLabel = `${days} ${days === 1 ? "day" : "days"}`;
      const totesLabel = totes === 0 ? "0 totes (furniture only)" : `${totes} × 102L totes`;
      const tripsLabel =
        extraTrips === 0
          ? "1 total pickup & drop-off"
          : `${totalTrips} total (${extraTrips} extra, +$${extraTrips * PRICING.extraTripFee})`;

      if (pkg === "Tote Rental Only") {
        customSummaryText.textContent = `${totes} × 102L totes · ${daysLabel} (no trailer)`;
      } else if (pkg === "Trailer Rental Only") {
        customSummaryText.textContent = `Same-day haul (1 day) · No totes · ${tripsLabel}`;
      } else {
        customSummaryText.textContent = `${daysLabel} · ${totesLabel} · ${tripsLabel}`;
      }
    }
    renderEstimate(writeBack);
  };

  const syncTripFields = (writeBack = true) => {
    const pkg = packageSelect?.value || "";
    let showExtraHaul = false;

    if (pkg === "Tote Rental Only") {
      showExtraHaul = false;
    } else if (pkg === "Custom Package" || pkg === "Trailer Rental Only") {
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
    renderEstimate(writeBack);
  };

  const syncCustomPackageFields = () => {
    const pkg = packageSelect?.value || "";
    const showBuilder = isBuilderMode(pkg);
    const isBinsOnly = pkg === "Tote Rental Only";
    const isTrailerOnly = pkg === "Trailer Rental Only";

    if (customPackageFields) {
      customPackageFields.hidden = !showBuilder;
    }
    if (standardTripFieldset) {
      standardTripFieldset.hidden = showBuilder;
    }
    if (builderCardDays) {
      builderCardDays.hidden = isTrailerOnly;
    }
    if (builderCardTotes) {
      builderCardTotes.hidden = isTrailerOnly;
    }
    if (builderCardExtraTrips) {
      builderCardExtraTrips.hidden = isBinsOnly;
    }
    if (builderGrid) {
      builderGrid.classList.toggle("builder-grid-2", isBinsOnly);
      builderGrid.classList.toggle("builder-grid-1", isTrailerOnly);
    }
    if (isTrailerOnly && customDaysInput) {
      customDaysInput.value = "1";
    }
    if (customTotesInput) {
      if (isBinsOnly) {
        customTotesInput.min = "20";
        customTotesInput.value = "20";
      } else {
        customTotesInput.min = "0";
      }
    }
    const datesRow = document.getElementById("dates-row");
    const toteDateField = document.getElementById("tote-date-field");
    const haulDateField = document.getElementById("haul-date-field");
    const haulDateHint = document.getElementById("haul-date-hint");
    const haulDateInput = document.getElementById("haul-date");
    const dropoffDateInput = document.getElementById("dropoff-date");

    if (toteDateField) {
      toteDateField.hidden = isTrailerOnly;
    }
    if (haulDateField) {
      haulDateField.hidden = isBinsOnly;
    }
    if (datesRow) {
      datesRow.classList.toggle("form-row-single", isBinsOnly || isTrailerOnly);
    }
    if (dropoffDateInput) {
      dropoffDateInput.required = !isTrailerOnly;
      if (isTrailerOnly) {
        dropoffDateInput.value = "";
        dropoffDateInput.classList.remove("is-invalid");
        const err = document.querySelector('[data-error-for="dropoffDate"]');
        if (err) err.textContent = "";
      }
    }
    if (haulDateInput) {
      haulDateInput.required = isTrailerOnly;
      if (isBinsOnly) {
        haulDateInput.value = "";
        haulDateInput.classList.remove("is-invalid");
        const err = document.querySelector('[data-error-for="haulDate"]');
        if (err) err.textContent = "";
      }
    }
    if (haulDateHint) {
      haulDateHint.hidden = isTrailerOnly;
    }
    if (builderHeading) {
      builderHeading.textContent = isBinsOnly
        ? "Configure tote rental"
        : isTrailerOnly
        ? "Configure trailer rental"
        : "Build your custom package";
    }
    if (customDaysInput) {
      customDaysInput.max = "30";
    }
    if (builderDaysHint) {
      builderDaysHint.textContent = isBinsOnly
        ? "−10% under 7 days · +10%/day after 7"
        : "$199 day 1 · $79/day · $39/day (6+)";
    }
    if (builderTotesHint) {
      builderTotesHint.textContent = isBinsOnly
        ? "$6 (20–29) · $5 (30–59) · $4 (60+)"
        : "$4/tote · 0 = furniture only";
    }
    if (builderNote) {
      builderNote.innerHTML = isBinsOnly
        ? "Totes only &mdash; <strong>no trailer included</strong>. <strong>10% off</strong> under 7 days; <strong>+10%/day</strong> after 7 days."
        : isTrailerOnly
        ? "Same-day trailer haul only (<strong>no overnight</strong>, <strong>no totes</strong>). Moving dolly included."
        : "Every package includes a <strong>moving dolly</strong>. We&rsquo;ll confirm your custom flat-rate quote before drop-off.";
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
        syncCustomReadouts(true);
        syncTripFields(true);
      });
      input.addEventListener("blur", () => {
        syncCustomReadouts(true);
        syncTripFields(true);
      });
      input.addEventListener("input", () => {
        syncCustomReadouts(false);
        syncTripFields(false);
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
            chosen === "Tote Rental Only"
              ? document.getElementById("custom-totes")
              : chosen === "Trailer Rental Only"
              ? document.getElementById("custom-extra-trips")
              : chosen === "Custom Package"
              ? document.getElementById("custom-days")
              : document.getElementById("name");
          if (focusTarget) focusTarget.focus({ preventScroll: true });
        }, 450);
      }
    });
  });

  // Set minimum date to today for drop-off & moving-day haul date inputs
  const dateInput = document.getElementById("dropoff-date");
  const haulDateInputEl = document.getElementById("haul-date");
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const minDate = `${yyyy}-${mm}-${dd}`;
  if (dateInput) dateInput.min = minDate;
  if (haulDateInputEl) haulDateInputEl.min = minDate;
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

    const selectedPkg = packageSelect?.value || "";
    const requiredFields = [
      { name: "name", label: "Please enter your name." },
      { name: "phone", label: "Please enter your phone number." },
      { name: "email", label: "Please enter a valid email address." },
      ...(selectedPkg === "Trailer Rental Only"
        ? [{ name: "haulDate", label: "Please choose a preferred moving-day haul date." }]
        : [{ name: "dropoffDate", label: "Please choose a preferred tote drop-off date." }]),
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
      const pkg = data.package;
      const isCustomPackage = pkg === "Custom Package";
      const isBinsOnly = pkg === "Tote Rental Only";
      const isTrailerOnly = pkg === "Trailer Rental Only";
      const usesTripStepper = isCustomPackage || isTrailerOnly;
      const extraTripsCount = usesTripStepper ? Number(data.customExtraTrips || 0) : 0;
      const isTwoTrips = !isBuilderMode(pkg) && data.trips === "2 pickups & drop-offs";
      const hasExtraHaul = usesTripStepper ? extraTripsCount > 0 : isTwoTrips;
      const est = computeEstimate();
      const tripsSummary = isBinsOnly
        ? "None (totes only)"
        : usesTripStepper
        ? `${1 + extraTripsCount} total (${extraTripsCount} additional)`
        : isTwoTrips
        ? `2 pickups & drop-offs (+$${PRICING.extraTripFee})`
        : "1 pickup & drop-off";
      const subjectDate = isTrailerOnly ? data.haulDate : data.dropoffDate;
      const payload = {
        _subject: `boxedin Availability Request — ${subjectDate || data.name}`,
        _template: "table",
        _replyto: data.email,
        _captcha: "false",
        Name: data.name,
        Phone: data.phone,
        Email: data.email,
        Package: pkg,
        ...(isBuilderMode(pkg)
          ? {
              "Rental Days": String(data.customDays || 1),
              ...(!isTrailerOnly
                ? { "102L Totes": String(Number(data.customTotes || 0)) }
                : {}),
            }
          : {}),
        "Pickups & Drop-Offs": tripsSummary,
        "Estimated Total": est ? est.summaryText : "",
        ...(!isTrailerOnly && data.dropoffDate
          ? { "Preferred Tote Drop-Off Date": data.dropoffDate }
          : {}),
        ...(!isBinsOnly && data.haulDate
          ? { "Preferred Moving-Day Haul Date": data.haulDate }
          : {}),
        ...(hasExtraHaul && data.secondTripDate
          ? { "Extra Haul Date": data.secondTripDate }
          : {}),
        ...(hasExtraHaul && data.secondTripItems?.trim()
          ? { "Extra Load Items": data.secondTripItems.trim() }
          : {}),
        "Pickup Address": data.pickupArea,
        "Destination Address": data.destArea,
        ...(data.notes?.trim() ? { Notes: data.notes.trim() } : {}),
      };

      if (FORM_ENDPOINT) {
        const originalText = submitBtn?.textContent || "Submit & Check Availability";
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
            body: JSON.stringify(payload),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || result.success === "false" || result.success === false) {
            throw new Error(result.message || "Network error");
          }
          if (successMessage) {
            successMessage.textContent =
              "Thanks! We will be reviewing your moving request and will email you shortly.";
          }
        } catch (err) {
          const needsActivation = /activat/i.test(err?.message || "");
          if (successMessage) {
            successMessage.textContent = needsActivation
              ? "Almost ready! Check " +
                BUSINESS_EMAIL +
                " (including Spam) and click Activate Form once to turn on email alerts."
              : "We couldn't reach the online form right now. Please email us directly at " +
                BUSINESS_EMAIL +
                ".";
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
          }
        }
      } else {
        if (successMessage) {
          successMessage.textContent =
            "Thanks! We will be reviewing your moving request and will email you shortly.";
        }
      }

      form.hidden = true;
      if (successBox) successBox.hidden = false;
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
