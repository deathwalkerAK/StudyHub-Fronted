import { initializeSidebar } from "../sidebar/sidebar.js";
import {
  renderSubjectProgress,
  showSubjectProgressMessage,
} from "./subjectProgress.js";
import { apiRequest } from "../auth.js";
import { API_BASE_URL } from "../../api-config.js";
const profileToggle = document.querySelector("#profile-toggle");
const profilePopover = document.querySelector("#profile-popover");
const profileControl = document.querySelector(".profile-control");
const accountToast = document.querySelector("#account-toast");
const accountName = document.querySelector("#account-name");
const accountFullName = document.querySelector("#account-full-name");
const accountAvatar = document.querySelector("#account-avatar");
const accountCreatedAt = document.querySelector("#account-created-at");
const changePasswordForm = document.querySelector("#change-password-form");
const changePasswordButton = document.querySelector("#change-password-submit");
const accountFeedback = document.querySelector("#account-feedback");
const logoutButton = document.querySelector("#logout-button");
let accountToastTimer;

// Load the current user's greeting.
const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
};

const loadCurrentUser = async () => {
  try {
    const result = await apiRequest(
      `${API_BASE_URL}/api/v1/auth/current-user`,
      { method: "GET" },
    );
    if (result === undefined) {
      return;
    }

    const user = result?.data?.user;
    if (!user || typeof user.username !== "string" || !user.username.trim()) {
      throw new Error("Current-user response does not contain a username.");
    }
    const username = user.username.trim();

    const heading = document.querySelector("#welcome-heading");

    heading.textContent = `${getGreeting()}, ${username} 👋`;
    profileToggle.textContent = username[0].toUpperCase();
    profileToggle.setAttribute("aria-label", `Open account profile for ${username}`);
    accountName.textContent = username;
    accountAvatar.textContent = username[0].toUpperCase();
    accountFullName.textContent =
      typeof user.fullName === "string" && user.fullName.trim()
        ? `Full name: ${user.fullName.trim()}`
        : "Full name unavailable";

    const createdAt = user.createdAt || user.created_at;
    const createdDate = createdAt ? new Date(createdAt) : null;
    accountCreatedAt.textContent =
      createdDate && !Number.isNaN(createdDate.getTime())
        ? `Account created ${new Intl.DateTimeFormat("en-IN", {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "Asia/Kolkata",
          }).format(createdDate)}`
        : "Account creation date unavailable";
  } catch (error) {
    window.location.href = "../../login/login.html";
    console.error("Dashboard error:", error);
  }
};

loadCurrentUser();

function showAccountFeedback(message, kind) {
  accountFeedback.textContent = message;
  accountFeedback.className = `account-feedback account-feedback--${kind}`;
  accountFeedback.hidden = false;
}

function showAccountToast(message) {
  accountToast.textContent = message;
  accountToast.hidden = false;
  window.clearTimeout(accountToastTimer);
  accountToastTimer = window.setTimeout(() => {
    accountToast.hidden = true;
  }, 5000);
}

function closeProfilePopover(returnFocus = false) {
  profilePopover.hidden = true;
  profileToggle.setAttribute("aria-expanded", "false");
  changePasswordForm.reset();
  accountFeedback.hidden = true;
  if (returnFocus) {
    profileToggle.focus();
  }
}

profileToggle.addEventListener("click", () => {
  const isOpening = profilePopover.hidden;
  if (isOpening) {
    profilePopover.hidden = false;
    profileToggle.setAttribute("aria-expanded", "true");
  } else {
    closeProfilePopover();
  }
});

document.addEventListener("click", (event) => {
  if (!profilePopover.hidden && !profileControl.contains(event.target)) {
    closeProfilePopover();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !profilePopover.hidden) {
    closeProfilePopover(true);
  }
});

changePasswordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (changePasswordButton.disabled) {
    return;
  }

  const formData = new FormData(changePasswordForm);
  const oldPassword = formData.get("oldPassword");
  const newPassword = formData.get("newPassword");
  changePasswordButton.disabled = true;
  accountFeedback.hidden = true;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/auth/change-password`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ oldPassword, newPassword }),
      },
    );
    const contentType = response.headers.get("content-type") || "";
    let result = null;
    if (response.status !== 204 && contentType.includes("json")) {
      result = await response.json();
    } else if (contentType.includes("text/plain")) {
      const message = (await response.text()).trim();
      if (message) {
        result = { message };
      }
    }

    if (!response.ok) {
      const error = new Error(
        result?.message || `Request failed with status ${response.status}.`,
      );
      error.status = response.status;
      throw error;
    }

    changePasswordForm.reset();
    const successMessage =
      typeof result?.message === "string"
        ? result.message
        : typeof result?.data?.message === "string"
          ? result.data.message
          : "Password changed successfully.";
    showAccountFeedback(
      successMessage,
      "success",
    );
  } catch (error) {
    if (error.status === 404) {
      accountFeedback.hidden = true;
      showAccountToast(error.message || "Unable to change password (404).");
    } else {
      showAccountFeedback(error.message || "Unable to change password.", "error");
    }
  } finally {
    changePasswordButton.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  if (logoutButton.disabled) {
    return;
  }

  logoutButton.disabled = true;
  accountFeedback.hidden = true;
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    const contentType = response.headers.get("content-type") || "";
    const result =
      response.status === 204 || !contentType.includes("json")
        ? null
        : await response.json();
    if (!response.ok) {
      throw new Error(
        result?.message || `Logout failed with status ${response.status}.`,
      );
    }

    window.location.href = "../../login/login.html";
  } catch (error) {
    showAccountFeedback(error.message || "Unable to log out.", "error");
    logoutButton.disabled = false;
  }
});

// Load and initialize the shared sidebar.
const nav = document.querySelector("#sidebar");
const loadSidebar = async () => {
  const r = await fetch("../sidebar/sidebar.html");
  if (!r.ok) {
    throw new Error("Failed to load sidebar");
  }
  const sidebar_html = await r.text();
  nav.innerHTML = sidebar_html;
  initializeSidebar();
};
loadSidebar();

// Load dashboard statistics and update the summary sections.
const loadDashboardStats = async () => {
  try {
    const result = await apiRequest(`${API_BASE_URL}/api/v1/dashboard/`, {
      method: "GET",
    });
    if (result === undefined) {
      return;
    }

    const data = result.data;
    if (
      !data ||
      !data.total ||
      !data.today ||
      !Array.isArray(data.subjectProgress) ||
      !Number.isSafeInteger(data.overdue) ||
      data.overdue < 0 ||
      !Number.isSafeInteger(data.upcoming) ||
      data.upcoming < 0
    ) {
      throw new Error("Dashboard response is missing or has invalid statistics");
    }

    updateSummary("overall", data.total);
    updateSummary("today", data.today);
    updateTaskReminders(data.overdue, data.upcoming);
    renderSubjectProgress(data.subjectProgress);
  } catch (error) {
    showSubjectProgressMessage("Unable to load subject progress.");
    console.error("Dashboard statistics error:", error);
  }
};

// Update the all-time or today's summary cards.
const updateSummary = (prefix, stats) => {
  if (
    !Number.isFinite(stats.totalTasks) ||
    !Number.isFinite(stats.completed) ||
    !Number.isFinite(stats.pending) ||
    !Number.isFinite(stats.completionPercentage) ||
    stats.completionPercentage < 0 ||
    stats.completionPercentage > 100
  ) {
    throw new Error(`Dashboard ${prefix} statistics are invalid`);
  }

  const total = stats.totalTasks;
  const completed = stats.completed;
  const remaining = stats.pending;
  const percentage = stats.completionPercentage;
  const displayedPercentage = percentage.toFixed(2);

  document.querySelector(`#${prefix}-total`).textContent = total;
  document.querySelector(`#${prefix}-completed`).textContent = completed;
  document.querySelector(`#${prefix}-remaining`).textContent = remaining;
  document.querySelector(`#${prefix}-completion`).textContent =
    `${displayedPercentage}%`;
  document.querySelector(`#${prefix}-completion-detail`).textContent =
    `${completed} of ${total} completed`;

  const progress = document.querySelector(`#${prefix}-completion-progress`);
  progress.setAttribute("aria-valuenow", displayedPercentage);
  progress.setAttribute("aria-valuetext", `${displayedPercentage} percent`);
  document.querySelector(`#${prefix}-completion-fill`).style.width =
    `${Math.min(100, Math.max(0, percentage))}%`;
};

// Display deadline-based task reminder counts.
const updateTaskReminders = (overdue, upcoming) => {
  document.querySelector("#overdue-count").textContent = overdue;
  document.querySelector("#upcoming-count").textContent = upcoming;
};

// Start dashboard data loading.
loadDashboardStats();
