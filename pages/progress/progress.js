import { initializeSidebar } from "../sidebar/sidebar.js";
import { apiRequest } from "../auth.js";
import { API_BASE_URL } from "../../api-config.js";

const nav = document.querySelector("#sidebar");
const progressMessage = document.querySelector("#progress-message");
const subjectProgressList = document.querySelector("#subject-progress-list");

async function loadSidebar() {
  const response = await fetch("../sidebar/sidebar.html");
  if (!response.ok) {
    throw new Error("Failed to load sidebar");
  }
  nav.innerHTML = await response.text();
  initializeSidebar();
}

function validateCount(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Progress response has an invalid ${label} count.`);
  }
  return value;
}

function validatePercentage(value, label) {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`Progress response has an invalid ${label} percentage.`);
  }
  return value;
}

function getSubjectHue(subjectName) {
  return Array.from(subjectName).reduce(
    (hue, character) => (hue * 31 + character.codePointAt(0)) % 360,
    0,
  );
}

function updateRing(ring, valueElement, percentage) {
  const displayedPercentage = Math.round(percentage);
  ring.style.setProperty("--progress-value", `${percentage}%`);
  ring.setAttribute("aria-valuenow", String(displayedPercentage));
  ring.setAttribute("aria-valuetext", `${displayedPercentage} percent`);
  valueElement.textContent = `${displayedPercentage}%`;
}

function renderSubjectProgress(subjects) {
  if (subjects.length === 0) {
    const message = document.createElement("p");
    message.className = "subject-progress-message";
    message.textContent = "No subject progress yet.";
    subjectProgressList.replaceChildren(message);
    return;
  }

  const rows = subjects.map((subject) => {
    if (!subject || typeof subject.subjectName !== "string") {
      throw new Error("Progress response contains an invalid subject.");
    }

    const subjectName = subject.subjectName.trim() || "Unassigned";
    const percentage = validatePercentage(subject.progress, "subject");
    const total = validateCount(subject.totalTask, "subject total task");
    const completed = validateCount(subject.completed, "subject completed task");

    const row = document.createElement("article");
    row.className = "subject-progress-row";
    row.style.setProperty("--subject-hue", String(getSubjectHue(subjectName)));

    const name = document.createElement("h3");
    name.className = "subject-progress-name";
    name.textContent = subjectName;

    const track = document.createElement("div");
    track.className = "subject-progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", `${subjectName} progress`);
    track.setAttribute("aria-valuenow", String(Math.round(percentage)));
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");

    const fill = document.createElement("span");
    fill.className = "subject-progress-fill";
    fill.style.width = `${percentage}%`;
    track.append(fill);

    const taskCount = document.createElement("span");
    taskCount.className = "subject-task-count";
    taskCount.textContent = `${completed} / ${total}`;
    taskCount.setAttribute(
      "aria-label",
      `${completed} of ${total} tasks completed`,
    );

    const percentageLabel = document.createElement("span");
    percentageLabel.className = "subject-progress-value";
    percentageLabel.textContent = `${Math.round(percentage)}%`;

    row.append(name, track, taskCount, percentageLabel);
    return row;
  });

  subjectProgressList.replaceChildren(...rows);
}

function renderProgress(data) {
  const summary = data?.total;
  const todaySummary = data?.today;
  if (!summary || !todaySummary || !Array.isArray(data.subjectProgress)) {
    throw new Error(
      "Progress response is missing overall, today's, or subject statistics.",
    );
  }

  const total = validateCount(summary.totalTasks, "total task");
  const completed = validateCount(summary.completed, "completed task");
  const pending = validateCount(summary.pending, "pending task");
  const percentage = validatePercentage(
    summary.completionPercentage,
    "overall completion",
  );
  const todayTotal = validateCount(todaySummary.totalTasks, "today total task");
  const todayCompleted = validateCount(
    todaySummary.completed,
    "today completed task",
  );
  const todayPending = validateCount(
    todaySummary.pending,
    "today pending task",
  );
  const todayPercentage = validatePercentage(
    todaySummary.completionPercentage,
    "today completion",
  );

  document.querySelector("#total-tasks-value").textContent =
    total.toLocaleString();
  document.querySelector("#completed-tasks-value").textContent =
    completed.toLocaleString();
  document.querySelector("#pending-tasks-value").textContent =
    pending.toLocaleString();
  document.querySelector("#completion-legend-completed").textContent =
    completed.toLocaleString();
  document.querySelector("#completion-legend-pending").textContent =
    pending.toLocaleString();
  document.querySelector("#overall-progress-description").textContent =
    `You have completed ${Math.round(percentage)}% of your tasks.`;

  const overallRing = document.querySelector("#overall-progress-ring");
  updateRing(
    overallRing,
    document.querySelector("#overall-progress-value"),
    percentage,
  );

  const overallTrack = document.querySelector("#overall-progress-track");
  overallTrack.setAttribute("aria-valuenow", String(Math.round(percentage)));
  document.querySelector("#overall-progress-fill").style.width =
    `${percentage}%`;

  document.querySelector("#today-progress-value").textContent =
    `${Math.round(todayPercentage)}%`;
  document.querySelector("#today-progress-description").textContent =
    `${todayCompleted} of ${todayTotal} tasks completed today.`;
  const todayTrack = document.querySelector("#today-progress-track");
  todayTrack.setAttribute(
    "aria-valuenow",
    String(Math.round(todayPercentage)),
  );
  todayTrack.setAttribute(
    "aria-valuetext",
    `${Math.round(todayPercentage)} percent`,
  );
  document.querySelector("#today-progress-fill").style.width =
    `${todayPercentage}%`;
  document.querySelector("#today-total-value").textContent =
    todayTotal.toLocaleString();
  document.querySelector("#today-completed-value").textContent =
    todayCompleted.toLocaleString();
  document.querySelector("#today-pending-value").textContent =
    todayPending.toLocaleString();

  updateRing(
    document.querySelector("#completion-rate-ring"),
    document.querySelector("#completion-rate-value"),
    percentage,
  );
  renderSubjectProgress(data.subjectProgress);
}

async function loadProgress() {
  try {
    const result = await apiRequest(`${API_BASE_URL}/api/v1/dashboard/`, {
      method: "GET",
    });
    if (result === undefined) {
      return;
    }

    renderProgress(result.data);
  } catch (error) {
    progressMessage.textContent = "Unable to load progress. Please try again.";
    progressMessage.hidden = false;
    subjectProgressList.replaceChildren();
    console.error("Progress page error:", error);
  }
}

loadSidebar().catch((error) => {
  console.error("Unable to load sidebar:", error);
});
loadProgress();
