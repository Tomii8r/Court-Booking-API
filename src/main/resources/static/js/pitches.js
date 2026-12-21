(function () {
  "use strict";

  const currencyFmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const dateTimeFmt = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  const tbody = document.getElementById("pitches-body");
  const form = document.getElementById("newPitchForm");
  const errorEl = document.getElementById("pitch-error");
  const nameInput = document.getElementById("pitch-name");
  const priceInput = document.getElementById("pitch-price");
  const activeInput = document.getElementById("pitch-active");
  const descriptionInput = document.getElementById("pitch-description");
  const submitButton = document.getElementById("pitch-submit");
  const modalEl = document.getElementById("newPitchModal");

  function showError(message) {
    if (!errorEl) {
      return;
    }
    errorEl.textContent = message;
    errorEl.classList.remove("d-none");
  }

  function clearError() {
    if (!errorEl) {
      return;
    }
    errorEl.textContent = "";
    errorEl.classList.add("d-none");
  }

  function resetForm() {
    if (form) {
      form.reset();
    }
    clearError();
    if (submitButton) {
      submitButton.disabled = false;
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

  function formatDateTime(iso) {
    if (!iso) {
      return "\u2014";
    }
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? "\u2014" : dateTimeFmt.format(date);
  }

  function createCell(text, className) {
    const td = document.createElement("td");
    if (className) {
      td.className = className;
    }
    td.textContent = text == null ? "" : text;
    return td;
  }

  function createActionButton(iconClass, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm btn-outline-secondary";
    button.title = label;
    button.setAttribute("aria-label", label);
    const icon = document.createElement("i");
    icon.className = iconClass;
    icon.setAttribute("aria-hidden", "true");
    button.appendChild(icon);
    return button;
  }

  function renderEmpty(message, className) {
    tbody.textContent = "";
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.className = "text-center py-4 empty-state " + (className || "text-muted");
    td.textContent = message;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  function renderPitches(pitches) {
    tbody.textContent = "";
    if (!pitches || pitches.length === 0) {
      renderEmpty("No pitches configured yet", "text-muted");
      return;
    }

    pitches.forEach(function (p) {
      const tr = document.createElement("tr");

      tr.appendChild(createCell(p.name, "client-name"));

      const tdDescription = document.createElement("td");
      tdDescription.className = "pitch-description";
      tdDescription.textContent = p.description && p.description.trim() ? p.description : "\u2014";
      tr.appendChild(tdDescription);

      tr.appendChild(createCell(
        currencyFmt.format(Number(p.pricePerHour) || 0),
        "text-end total-price"));

      const tdStatus = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "status-pill " + (p.active ? "status-available" : "status-maintenance");
      pill.textContent = p.active ? "Available" : "Maintenance";
      tdStatus.appendChild(pill);
      tr.appendChild(tdStatus);

      tr.appendChild(createCell(formatDateTime(p.createdAt), "date-cell"));
      tr.appendChild(createCell(formatDateTime(p.updatedAt), "date-cell"));

      const tdActions = document.createElement("td");
      tdActions.className = "text-end table-actions";
      tdActions.appendChild(createActionButton("bi bi-pencil", "Edit pitch"));
      const toggleButton = createActionButton(
        p.active ? "bi bi-toggle-off" : "bi bi-toggle-on",
        p.active ? "Deactivate pitch" : "Activate pitch");
      toggleButton.classList.add("ms-1");
      tdActions.appendChild(toggleButton);
      tr.appendChild(tdActions);

      tbody.appendChild(tr);
    });
  }

  async function loadPitches() {
    try {
      const response = await fetch("/api/pitches", {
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
      renderPitches(await response.json());
    } catch (error) {
      console.error("Failed to load pitches:", error);
      renderEmpty("Unable to load pitches.", "text-danger");
    }
  }

  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearError();

      const name = nameInput ? nameInput.value.trim() : "";
      if (!name) {
        showError("Pitch name is required.");
        return;
      }

      const pricePerHour = priceInput ? Number(priceInput.value) : NaN;
      if (!Number.isFinite(pricePerHour) || pricePerHour <= 0) {
        showError("Price per hour must be greater than 0.");
        return;
      }

      const description = descriptionInput ? descriptionInput.value.trim() : "";
      const active = activeInput ? activeInput.checked : true;

      if (submitButton) {
        submitButton.disabled = true;
      }
      try {
        const csrfToken = await fetchCsrfToken();
        if (!csrfToken) {
          return;
        }

        const response = await fetch("/api/pitches", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-XSRF-TOKEN": csrfToken
          },
          credentials: "same-origin",
          body: JSON.stringify({
            name: name,
            description: description || null,
            pricePerHour: pricePerHour,
            active: active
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
          showError((data && data.message) ? data.message : "Unable to create the pitch.");
          return;
        }

        const modalInstance = modalEl ? bootstrap.Modal.getInstance(modalEl) : null;
        if (modalInstance) {
          modalInstance.hide();
        }
        resetForm();
        loadPitches();
      } catch (error) {
        console.error("Failed to create pitch:", error);
        showError("Unable to create the pitch. Please try again.");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }
      }
    });
  }

  if (modalEl) {
    modalEl.addEventListener("show.bs.modal", function () {
      clearError();
    });
    modalEl.addEventListener("hidden.bs.modal", function () {
      resetForm();
    });
  }

  if (tbody) {
    loadPitches();
  }
})();
