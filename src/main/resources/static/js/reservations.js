(function () {
  "use strict";

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const currencyFmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const modalEl = document.getElementById("newReservationModal");
  if (!modalEl) {
    return;
  }

  const form = document.getElementById("newReservationForm");
  const errorEl = document.getElementById("reservation-error");
  const pitchSelect = document.getElementById("reservation-pitch");
  const nameInput = document.getElementById("reservation-client-name");
  const phoneInput = document.getElementById("reservation-client-phone");
  const startInput = document.getElementById("reservation-start");
  const endInput = document.getElementById("reservation-end");
  const paymentSelect = document.getElementById("reservation-payment-status");
  const paidAmountInput = document.getElementById("reservation-paid-amount");
  const paidAmountGroup = document.getElementById("reservation-paid-amount-group");
  const totalPreview = document.getElementById("reservation-total-preview");
  const submitButton = document.getElementById("reservation-submit");

  function showError(message) {
    errorEl.textContent = message;
    errorEl.classList.remove("d-none");
  }

  function clearError() {
    errorEl.textContent = "";
    errorEl.classList.add("d-none");
  }

  function selectedPitch() {
    const option = pitchSelect.options[pitchSelect.selectedIndex];
    if (!option || !option.value) {
      return null;
    }
    return {
      id: Number(option.value),
      name: option.dataset.name || "",
      pricePerHour: Number(option.dataset.price) || 0
    };
  }

  function parseDateTime(value) {
    if (!value) {
      return null;
    }
    const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/);
    if (!match) {
      return null;
    }
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
      return null;
    }
    const date = new Date(year, month - 1, day, hour, minute, 0, 0);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1
        || date.getDate() !== day || date.getHours() !== hour || date.getMinutes() !== minute) {
      return null;
    }
    return date;
  }

  function computeDurationHours() {
    const start = parseDateTime(startInput.value);
    const end = parseDateTime(endInput.value);
    if (!start || !end) {
      return null;
    }
    const diff = end.getTime() - start.getTime();
    if (diff <= 0) {
      return null;
    }
    return diff / 3600000;
  }

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function formatPickerDateTime(value) {
    if (!value || value.length < 16) {
      return null;
    }
    const dateParts = value.slice(0, 10).split("-");
    if (dateParts.length !== 3) {
      return null;
    }
    const timePart = value.slice(11, 16);
    return dateParts[2] + "/" + dateParts[1] + "/" + dateParts[0] + " " + timePart;
  }

  function toPickerValue(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate())
      + "T" + pad2(date.getHours()) + ":" + pad2(date.getMinutes());
  }

  function updateTotalPreview() {
    const pitch = selectedPitch();
    const hours = computeDurationHours();
    if (!pitch || hours == null) {
      totalPreview.textContent = "$0";
      return;
    }
    const total = Math.round(pitch.pricePerHour * hours * 100) / 100;
    totalPreview.textContent = currencyFmt.format(total);
  }

  function updatePaymentFields() {
    if (paymentSelect.value === "DEPOSIT_PAID") {
      paidAmountGroup.classList.remove("d-none");
      paidAmountInput.required = true;
    } else {
      paidAmountGroup.classList.add("d-none");
      paidAmountInput.required = false;
      paidAmountInput.value = "";
    }
  }

  function resetForm() {
    form.reset();
    clearError();
    updatePaymentFields();
    updateTotalPreview();
    submitButton.disabled = false;
  }

  async function loadPitches() {
    pitchSelect.textContent = "";
    const loading = document.createElement("option");
    loading.value = "";
    loading.textContent = "Loading pitches...";
    pitchSelect.appendChild(loading);
    pitchSelect.disabled = true;

    try {
      const response = await fetch("/api/dashboard?tz=" + encodeURIComponent(tz), {
        headers: { Accept: "application/json" },
        credentials: "same-origin"
      });
      const contentType = response.headers.get("content-type") || "";
      if (response.redirected || response.status === 401 || response.status === 403
          || !contentType.includes("application/json")) {
        window.location.href = "/login.html";
        return;
      }
      if (!response.ok) {
        throw new Error("Failed to load pitches: " + response.status);
      }

      const data = await response.json();
      const activePitches = (data.pitches || []).filter(function (p) {
        return p.status !== "MAINTENANCE";
      });

      pitchSelect.textContent = "";
      if (activePitches.length === 0) {
        const none = document.createElement("option");
        none.value = "";
        none.textContent = "No active pitches available";
        pitchSelect.appendChild(none);
        submitButton.disabled = true;
      } else {
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Select a pitch";
        pitchSelect.appendChild(placeholder);

        activePitches.forEach(function (p) {
          const option = document.createElement("option");
          option.value = String(p.id);
          option.dataset.price = String(p.pricePerHour == null ? 0 : p.pricePerHour);
          option.dataset.name = p.name;
          option.textContent = p.name + " \u2014 "
            + currencyFmt.format(Number(p.pricePerHour) || 0) + "/h";
          pitchSelect.appendChild(option);
        });
        submitButton.disabled = false;
      }
      pitchSelect.disabled = false;
      updateTotalPreview();
    } catch (error) {
      console.error("Failed to load pitches:", error);
      pitchSelect.textContent = "";
      const failed = document.createElement("option");
      failed.value = "";
      failed.textContent = "Unable to load pitches";
      pitchSelect.appendChild(failed);
      pitchSelect.disabled = false;
      submitButton.disabled = true;
    }
  }

  async function fetchCsrfToken() {
    const response = await fetch("/api/csrf", {
      headers: { Accept: "application/json" },
      credentials: "same-origin"
    });
    const contentType = response.headers.get("content-type") || "";
    if (response.redirected || response.status === 401 || response.status === 403
        || !contentType.includes("application/json")) {
      window.location.href = "/login.html";
      return null;
    }
    if (!response.ok) {
      throw new Error("Failed to get CSRF token: " + response.status);
    }
    const data = await response.json();
    return data.token;
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearError();

    const pitch = selectedPitch();
    if (!pitch) {
      showError("Please select a pitch.");
      return;
    }
    if (!nameInput.value.trim()) {
      showError("Client name is required.");
      return;
    }
    if (!phoneInput.value.trim()) {
      showError("Client phone is required.");
      return;
    }

    const startDate = parseDateTime(startInput.value);
    const endDate = parseDateTime(endInput.value);
    if (!startDate || !endDate) {
      showError("Enter start and end times as dd/mm/yyyy HH:mm.");
      return;
    }
    if (endDate.getTime() <= startDate.getTime()) {
      showError("End time must be after start time.");
      return;
    }
    const startTime = startDate.toISOString();
    const endTime = endDate.toISOString();

    const paymentStatus = paymentSelect.value;
    let paidAmount = null;
    if (paymentStatus === "DEPOSIT_PAID") {
      paidAmount = Number(paidAmountInput.value);
      if (!Number.isFinite(paidAmount) || paidAmount <= 0) {
        showError("Deposit amount must be greater than 0.");
        return;
      }
    }

    submitButton.disabled = true;
    try {
      const csrfToken = await fetchCsrfToken();
      if (!csrfToken) {
        return;
      }

      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "X-XSRF-TOKEN": csrfToken
        },
        credentials: "same-origin",
        body: JSON.stringify({
          pitchId: pitch.id,
          clientName: nameInput.value.trim(),
          clientPhone: phoneInput.value.trim(),
          startTime: startTime,
          endTime: endTime,
          paymentStatus: paymentStatus,
          paidAmount: paidAmount
        })
      });

      const contentType = response.headers.get("content-type") || "";
      if (response.redirected || response.status === 401) {
        window.location.href = "/login.html";
        return;
      }
      if (response.status === 403) {
        showError("Your session or request token is invalid. Please try again.");
        return;
      }

      let data = null;
      if (contentType.includes("application/json")) {
        data = await response.json();
      }

      if (!response.ok) {
        showError((data && data.message) ? data.message : "Unable to create the reservation.");
        return;
      }

      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) {
        modalInstance.hide();
      }
      resetForm();
      document.dispatchEvent(new Event("dashboard:refresh"));
    } catch (error) {
      console.error("Failed to create reservation:", error);
      showError("Unable to create the reservation. Please try again.");
    } finally {
      submitButton.disabled = false;
    }
  });

  modalEl.addEventListener("show.bs.modal", function () {
    clearError();
    loadPitches();
    updatePaymentFields();
    updateTotalPreview();
  });

  modalEl.addEventListener("hidden.bs.modal", function () {
    resetForm();
  });

  pitchSelect.addEventListener("change", updateTotalPreview);
  startInput.addEventListener("input", updateTotalPreview);
  endInput.addEventListener("input", updateTotalPreview);
  paymentSelect.addEventListener("change", updatePaymentFields);

  document.querySelectorAll(".date-picker-btn").forEach(function (button) {
    const pickerInput = document.getElementById(button.dataset.pickerTarget);
    if (!pickerInput) {
      return;
    }
    const textInput = document.getElementById(pickerInput.dataset.textTarget);

    button.addEventListener("click", function () {
      if (textInput) {
        const parsed = parseDateTime(textInput.value);
        if (parsed) {
          pickerInput.value = toPickerValue(parsed);
        }
      }
      try {
        if (typeof pickerInput.showPicker === "function") {
          pickerInput.showPicker();
        } else {
          pickerInput.focus();
          pickerInput.click();
        }
      } catch (error) {
        pickerInput.focus();
        pickerInput.click();
      }
    });

    pickerInput.addEventListener("change", function () {
      const formatted = formatPickerDateTime(pickerInput.value);
      if (!formatted || !textInput) {
        return;
      }
      textInput.value = formatted;
      textInput.dispatchEvent(new Event("input", { bubbles: true }));
      updateTotalPreview();
    });
  });
})();
