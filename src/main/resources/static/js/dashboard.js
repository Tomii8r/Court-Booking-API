(function () {
  "use strict";

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const currencyFmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

  const timeFmt = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  const PAYMENT_BADGES = {
    PAID: { cls: "badge-paid", label: "Paid" },
    DEPOSIT_PAID: { cls: "badge-deposit", label: "Deposit" },
    PENDING: { cls: "badge-pending", label: "Pending" }
  };

  const RESERVATION_STATUS = {
    LIVE: { cls: "status-live", label: "Live", live: true },
    ENDING_SOON: { cls: "status-ending", label: "Ending soon" },
    UPCOMING: { cls: "status-upcoming", label: "Upcoming" },
    OVERDUE: { cls: "status-overdue", label: "Overdue" }
  };

  const PITCH_STATUS = {
    IN_PLAY: { cls: "status-inplay", label: "In play", live: true },
    ENDING_SOON: { cls: "status-ending", label: "Ending soon" },
    AVAILABLE: { cls: "status-available", label: "Available" },
    MAINTENANCE: { cls: "status-maintenance", label: "Maintenance" }
  };

  const deleteModalEl = document.getElementById("deletePitchModal");
  const deletePitchName = document.getElementById("delete-pitch-name");
  const deleteErrorEl = document.getElementById("delete-pitch-error");
  const deleteConfirmButton = document.getElementById("delete-pitch-confirm");

  let pendingDeletePitch = null;

  function formatTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return timeFmt.format(date);
  }

  function createTextCell(text, className) {
    const td = document.createElement("td");
    if (className) {
      td.className = className;
    }
    td.textContent = text == null ? "" : text;
    return td;
  }

  function createPaymentBadge(status) {
    const info = PAYMENT_BADGES[status] || { cls: "badge-completed", label: status };
    const badge = document.createElement("span");
    badge.className = "badge " + info.cls;
    badge.textContent = info.label;
    return badge;
  }

  function createStatusPill(status, map) {
    const info = map[status] || { cls: "status-upcoming", label: status };
    const pill = document.createElement("span");
    pill.className = "status-pill " + info.cls;
    if (info.live) {
      const dot = document.createElement("span");
      dot.className = "live-dot";
      dot.setAttribute("aria-hidden", "true");
      pill.appendChild(dot);
    }
    pill.appendChild(document.createTextNode(info.label));
    return pill;
  }

  function showDeleteError(message) {
    if (!deleteErrorEl) {
      return;
    }
    deleteErrorEl.textContent = message;
    deleteErrorEl.classList.remove("d-none");
  }

  function clearDeleteError() {
    if (!deleteErrorEl) {
      return;
    }
    deleteErrorEl.textContent = "";
    deleteErrorEl.classList.add("d-none");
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

  function openDeleteModal(pitch) {
    pendingDeletePitch = pitch;
    clearDeleteError();
    if (deletePitchName) {
      deletePitchName.textContent = pitch.name || "";
    }
    if (deleteConfirmButton) {
      deleteConfirmButton.disabled = false;
    }
    bootstrap.Modal.getOrCreateInstance(deleteModalEl).show();
  }

  function renderSummary(summary) {
    document.getElementById("stat-bookings").textContent = summary.bookingsToday;
    document.getElementById("stat-playing").textContent = summary.playingNow;
    document.getElementById("stat-revenue").textContent =
      currencyFmt.format(Number(summary.revenueToday) || 0);
    document.getElementById("stat-occupancy").textContent = summary.occupancyPct + "%";
    document.getElementById("live-count").textContent = summary.liveCount;

    const dot = document.getElementById("playing-dot");
    if (dot) {
      dot.classList.toggle("d-none", summary.playingNow === 0);
    }
  }

  function renderReservations(reservations) {
    const tbody = document.getElementById("reservations-body");
    tbody.textContent = "";

    if (!reservations || reservations.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 8;
      td.className = "text-center text-muted py-4 empty-state";
      td.textContent = "No reservations for today";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    reservations.forEach(function (r) {
      const tr = document.createElement("tr");

      tr.appendChild(createTextCell(
        formatTime(r.startTime) + " \u2013 " + formatTime(r.endTime),
        "time-slot"));
      tr.appendChild(createTextCell(r.court));
      tr.appendChild(createTextCell(r.clientName, "client-name"));
      tr.appendChild(createTextCell(r.clientPhone, "client-phone"));
      tr.appendChild(createTextCell(currencyFmt.format(Number(r.totalPrice) || 0), "text-end total-price"));

      const tdPayment = document.createElement("td");
      tdPayment.appendChild(createPaymentBadge(r.paymentStatus));
      tr.appendChild(tdPayment);

      const tdStatus = document.createElement("td");
      tdStatus.appendChild(createStatusPill(r.status, RESERVATION_STATUS));
      tr.appendChild(tdStatus);

      const tdAction = document.createElement("td");
      tdAction.className = "text-end";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tick-btn";
      button.title = "Mark as completed";
      button.setAttribute("aria-label", "Mark as completed");
      const icon = document.createElement("i");
      icon.className = "bi bi-check-lg";
      button.appendChild(icon);
      tdAction.appendChild(button);
      tr.appendChild(tdAction);

      tbody.appendChild(tr);
    });
  }

  function renderPitches(pitches) {
    const list = document.getElementById("pitches-list");
    list.textContent = "";

    if (!pitches || pitches.length === 0) {
      const item = document.createElement("li");
      item.className = "availability-item empty-state justify-content-center text-muted";
      item.textContent = "No pitches configured yet";
      list.appendChild(item);
      return;
    }

    pitches.forEach(function (p) {
      const item = document.createElement("li");
      item.className = "availability-item";

      const info = document.createElement("div");
      const name = document.createElement("div");
      name.className = "availability-name";
      name.textContent = p.name;

      const meta = document.createElement("div");
      meta.className = "availability-meta";
      meta.textContent = p.description && p.description.trim() ? p.description : "No description";

      info.appendChild(name);
      info.appendChild(meta);
      item.appendChild(info);

      const actions = document.createElement("div");
      actions.className = "d-flex align-items-center gap-2";
      actions.appendChild(createStatusPill(p.status, PITCH_STATUS));

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn btn-sm btn-outline-danger";
      deleteButton.title = "Delete pitch";
      deleteButton.setAttribute("aria-label", "Delete pitch");
      const deleteIcon = document.createElement("i");
      deleteIcon.className = "bi bi-trash";
      deleteIcon.setAttribute("aria-hidden", "true");
      deleteButton.appendChild(deleteIcon);
      deleteButton.addEventListener("click", function () {
        openDeleteModal(p);
      });
      actions.appendChild(deleteButton);

      item.appendChild(actions);
      list.appendChild(item);
    });
  }

  function renderLoadError() {
    const tbody = document.getElementById("reservations-body");
    tbody.textContent = "";
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.className = "text-center text-danger py-4 empty-state";
    td.textContent = "Unable to load dashboard data.";
    tr.appendChild(td);
    tbody.appendChild(tr);

    const list = document.getElementById("pitches-list");
    list.textContent = "";
    const item = document.createElement("li");
    item.className = "availability-item empty-state justify-content-center text-danger";
    item.textContent = "Unable to load court availability.";
    list.appendChild(item);
  }

  function renderToday() {
    const todayEl = document.getElementById("today");
    if (!todayEl) {
      return;
    }
    todayEl.textContent = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  async function loadDashboard() {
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
        throw new Error("Request failed with status " + response.status);
      }

      const data = await response.json();
      renderSummary(data.summary);
      renderReservations(data.reservations);
      renderPitches(data.pitches);
    } catch (error) {
      console.error("Failed to load dashboard:", error);
      renderLoadError();
    }
  }

  if (deleteConfirmButton) {
    deleteConfirmButton.addEventListener("click", async function () {
      if (!pendingDeletePitch) {
        return;
      }
      clearDeleteError();
      deleteConfirmButton.disabled = true;
      try {
        const result = await requestWithCsrf(
          "/api/pitches/" + pendingDeletePitch.id,
          "DELETE");
        if (!result) {
          return;
        }
        if (result.status === 403) {
          showDeleteError("Your session or request token is invalid. Please try again.");
          return;
        }
        if (!result.ok) {
          showDeleteError(
            (result.data && result.data.message)
              ? result.data.message
              : "Unable to delete the pitch.");
          return;
        }

        const modalInstance = bootstrap.Modal.getInstance(deleteModalEl);
        if (modalInstance) {
          modalInstance.hide();
        }
        pendingDeletePitch = null;
        await loadDashboard();
      } catch (error) {
        console.error("Failed to delete pitch:", error);
        showDeleteError("Unable to delete the pitch. Please try again.");
      } finally {
        deleteConfirmButton.disabled = false;
      }
    });
  }

  if (deleteModalEl) {
    deleteModalEl.addEventListener("hidden.bs.modal", function () {
      pendingDeletePitch = null;
      clearDeleteError();
      if (deleteConfirmButton) {
        deleteConfirmButton.disabled = false;
      }
    });
  }

  document.addEventListener("dashboard:refresh", loadDashboard);

  renderToday();
  loadDashboard();
})();
