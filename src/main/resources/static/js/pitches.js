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
  const pageAlert = document.getElementById("pitches-alert");
  const form = document.getElementById("pitchForm");
  const errorEl = document.getElementById("pitch-error");
  const nameInput = document.getElementById("pitch-name");
  const priceInput = document.getElementById("pitch-price");
  const activeInput = document.getElementById("pitch-active");
  const descriptionInput = document.getElementById("pitch-description");
  const submitButton = document.getElementById("pitch-submit");
  const submitLabel = document.getElementById("pitch-submit-label");
  const modalEl = document.getElementById("pitchModal");
  const modalTitle = document.getElementById("pitchModalLabel");
  const newPitchButton = document.getElementById("new-pitch-btn");
  const deleteModalEl = document.getElementById("deletePitchModal");
  const deletePitchName = document.getElementById("delete-pitch-name");
  const deleteErrorEl = document.getElementById("delete-pitch-error");
  const deleteConfirmButton = document.getElementById("delete-pitch-confirm");

  let editingPitchId = null;
  let pendingDeletePitch = null;

  function showAlert(element, message) {
    if (!element) {
      return;
    }
    element.textContent = message;
    element.classList.remove("d-none");
  }

  function clearAlert(element) {
    if (!element) {
      return;
    }
    element.textContent = "";
    element.classList.add("d-none");
  }

  function errorMessage(result, fallback) {
    if (result && result.data && result.data.message) {
      return result.data.message;
    }
    return fallback;
  }

  function resetForm() {
    if (form) {
      form.reset();
    }
    clearAlert(errorEl);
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

  async function requestWithCsrf(url, method, body) {
    const csrfToken = await fetchCsrfToken();
    if (!csrfToken) {
      return null;
    }

    const headers = {
      "Accept": "application/json",
      "X-XSRF-TOKEN": csrfToken
    };
    const options = {
      method: method,
      headers: headers,
      credentials: "same-origin"
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    if (response.redirected || response.status === 401) {
      window.location.href = "/login.html";
      return null;
    }

    const contentType = response.headers.get("content-type") || "";
    let data = null;
    if (contentType.includes("application/json")) {
      data = await response.json();
    }
    return { status: response.status, ok: response.ok, data: data };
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

  function createActionButton(iconClass, label, extraClass, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm " + (extraClass || "btn-outline-secondary");
    button.title = label;
    button.setAttribute("aria-label", label);
    const icon = document.createElement("i");
    icon.className = iconClass;
    icon.setAttribute("aria-hidden", "true");
    button.appendChild(icon);
    if (onClick) {
      button.addEventListener("click", onClick);
    }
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

  function openCreateModal() {
    editingPitchId = null;
    resetForm();
    if (modalTitle) {
      modalTitle.textContent = "New Pitch";
    }
    if (submitLabel) {
      submitLabel.textContent = "Create Pitch";
    }
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  function openEditModal(pitch) {
    editingPitchId = pitch.id;
    resetForm();
    if (modalTitle) {
      modalTitle.textContent = "Edit Pitch";
    }
    if (submitLabel) {
      submitLabel.textContent = "Save Changes";
    }
    if (nameInput) {
      nameInput.value = pitch.name || "";
    }
    if (priceInput) {
      priceInput.value = pitch.pricePerHour == null ? "" : pitch.pricePerHour;
    }
    if (activeInput) {
      activeInput.checked = Boolean(pitch.active);
    }
    if (descriptionInput) {
      descriptionInput.value = pitch.description || "";
    }
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  function openDeleteModal(pitch) {
    pendingDeletePitch = pitch;
    clearAlert(deleteErrorEl);
    if (deletePitchName) {
      deletePitchName.textContent = pitch.name || "";
    }
    if (deleteConfirmButton) {
      deleteConfirmButton.disabled = false;
    }
    bootstrap.Modal.getOrCreateInstance(deleteModalEl).show();
  }

  async function togglePitch(pitch, button) {
    clearAlert(pageAlert);
    if (button) {
      button.disabled = true;
    }
    try {
      const result = await requestWithCsrf(
        "/api/pitches/" + pitch.id + "/active",
        "PATCH",
        { active: !pitch.active });
      if (!result) {
        return;
      }
      if (result.status === 403) {
        showAlert(pageAlert, "Your session or request token is invalid. Please try again.");
        return;
      }
      if (!result.ok) {
        showAlert(pageAlert, errorMessage(result, "Unable to update the pitch status."));
        return;
      }
      await loadPitches();
    } catch (error) {
      console.error("Failed to update pitch status:", error);
      showAlert(pageAlert, "Unable to update the pitch status. Please try again.");
    } finally {
      if (button) {
        button.disabled = false;
      }
    }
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

      tdActions.appendChild(createActionButton(
        "bi bi-pencil", "Edit pitch", "btn-outline-secondary",
        function () {
          openEditModal(p);
        }));

      const toggleButton = createActionButton(
        p.active ? "bi bi-toggle-off" : "bi bi-toggle-on",
        p.active ? "Deactivate pitch" : "Activate pitch",
        "btn-outline-secondary",
        null);
      toggleButton.classList.add("ms-1");
      toggleButton.addEventListener("click", function () {
        togglePitch(p, toggleButton);
      });
      tdActions.appendChild(toggleButton);

      const deleteButton = createActionButton(
        "bi bi-trash", "Delete pitch", "btn-outline-danger",
        function () {
          openDeleteModal(p);
        });
      deleteButton.classList.add("ms-1");
      tdActions.appendChild(deleteButton);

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

  if (newPitchButton) {
    newPitchButton.addEventListener("click", function () {
      openCreateModal();
    });
  }

  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearAlert(errorEl);

      const name = nameInput ? nameInput.value.trim() : "";
      if (!name) {
        showAlert(errorEl, "Pitch name is required.");
        return;
      }

      const pricePerHour = priceInput ? Number(priceInput.value) : NaN;
      if (!Number.isFinite(pricePerHour) || pricePerHour <= 0) {
        showAlert(errorEl, "Price per hour must be greater than 0.");
        return;
      }

      const description = descriptionInput ? descriptionInput.value.trim() : "";
      const active = activeInput ? activeInput.checked : true;
      const isEdit = editingPitchId !== null;
      const payload = {
        name: name,
        description: description || null,
        pricePerHour: pricePerHour,
        active: active
      };

      if (submitButton) {
        submitButton.disabled = true;
      }
      try {
        const result = await requestWithCsrf(
          isEdit ? "/api/pitches/" + editingPitchId : "/api/pitches",
          isEdit ? "PUT" : "POST",
          payload);
        if (!result) {
          return;
        }
        if (result.status === 403) {
          showAlert(errorEl, "Your session or request token is invalid. Please try again.");
          return;
        }
        if (!result.ok) {
          showAlert(errorEl, errorMessage(
            result,
            isEdit ? "Unable to update the pitch." : "Unable to create the pitch."));
          return;
        }

        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) {
          modalInstance.hide();
        }
        resetForm();
        editingPitchId = null;
        await loadPitches();
      } catch (error) {
        console.error("Failed to save pitch:", error);
        showAlert(errorEl, "Unable to save the pitch. Please try again.");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }
      }
    });
  }

  if (modalEl) {
    modalEl.addEventListener("hidden.bs.modal", function () {
      editingPitchId = null;
      resetForm();
    });
  }

  if (deleteConfirmButton) {
    deleteConfirmButton.addEventListener("click", async function () {
      if (!pendingDeletePitch) {
        return;
      }
      clearAlert(deleteErrorEl);
      deleteConfirmButton.disabled = true;
      try {
        const result = await requestWithCsrf(
          "/api/pitches/" + pendingDeletePitch.id,
          "DELETE");
        if (!result) {
          return;
        }
        if (result.status === 403) {
          showAlert(deleteErrorEl, "Your session or request token is invalid. Please try again.");
          return;
        }
        if (!result.ok) {
          showAlert(deleteErrorEl, errorMessage(result, "Unable to delete the pitch."));
          return;
        }

        const modalInstance = bootstrap.Modal.getInstance(deleteModalEl);
        if (modalInstance) {
          modalInstance.hide();
        }
        pendingDeletePitch = null;
        await loadPitches();
      } catch (error) {
        console.error("Failed to delete pitch:", error);
        showAlert(deleteErrorEl, "Unable to delete the pitch. Please try again.");
      } finally {
        deleteConfirmButton.disabled = false;
      }
    });
  }

  if (deleteModalEl) {
    deleteModalEl.addEventListener("hidden.bs.modal", function () {
      pendingDeletePitch = null;
      clearAlert(deleteErrorEl);
      if (deleteConfirmButton) {
        deleteConfirmButton.disabled = false;
      }
    });
  }

  if (tbody) {
    loadPitches();
  }
})();
