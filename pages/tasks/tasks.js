import { initializeSidebar } from "../sidebar/sidebar.js";
import { apiRequest } from "../auth.js";
import { API_BASE_URL } from "../../api-config.js";

const nav = document.querySelector("#sidebar");
const taskList = document.querySelector("#task-list");
const filterButtons = document.querySelectorAll(".task-filter");
const subjectFilterSelect = document.querySelector("#subject-filter");
const openCreateTaskButton = document.querySelector("#open-create-task");
const createTaskModal = document.querySelector("#create-task-modal");
const createTaskForm = document.querySelector("#create-task-form");
const taskTitleInput = document.querySelector("#new-task-title");
const taskDescriptionInput = document.querySelector("#new-task-description");
const taskDeadlineInput = document.querySelector("#new-task-deadline");
const taskSubjectSelect = document.querySelector("#new-task-subject");
const subjectLoadError = document.querySelector("#subject-load-error");
const createTaskError = document.querySelector("#create-task-error");
const submitTaskButton = createTaskForm.querySelector('button[type="submit"]');
const taskModalHeading = document.querySelector("#create-task-heading");
const taskModalDescription = document.querySelector("#task-modal-description");
const taskFormDismissButtons = createTaskForm.querySelectorAll(
  ".close-task-modal, .cancel-task-form",
);
let allTasks = [];
let completedTasks = [];
let totalTaskCount = null;
let activeFilter = "all";
let subjectsLoaded = false;
let subjectsLoadPromise = null;
let editingTask = null;
let isSubmittingTask = false;
let taskModalReturnFocus = openCreateTaskButton;
let taskListRequestId = 0;
let taskFeedbackTimer;
const taskFeedback = document.querySelector("#task-feedback");
const istCalendarFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const istDeadlineFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const loadSidebar = async () => {
  const r = await fetch("../sidebar/sidebar.html");
  if (!r.ok) {
    throw new Error("Failed to load sidebar");
  }
  const sidebar_html = await r.text();
  nav.innerHTML = sidebar_html;
  initializeSidebar();
};
loadSidebar().catch((error) => {
  console.error("Unable to load sidebar:", error);
});

function showTaskListMessage(message) {
  const status = document.createElement("p");
  status.className = "task-list-message";
  status.textContent = message;
  taskList.replaceChildren(status);
}

function showTaskFeedback(message) {
  taskFeedback.textContent = message;
  taskFeedback.hidden = false;
  window.clearTimeout(taskFeedbackTimer);
  taskFeedbackTimer = window.setTimeout(() => {
    taskFeedback.hidden = true;
  }, 4500);
}

function extractTaskList(result, label) {
  const data = result.data;
  const tasks = Array.isArray(data)
    ? data
    : data?.tasks || data?.completedTasks;
  if (!Array.isArray(tasks)) {
    throw new Error(`The ${label} response does not contain a task list.`);
  }
  return tasks;
}

function getIstDayKey(date) {
  const parts = istCalendarFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;
  return Number(`${year}${month}${day}`);
}

function getIstDateInputValue(dateValue) {
  if (!dateValue) {
    return "";
  }
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const parts = istCalendarFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;
  return `${year}-${month}-${day}`;
}

function getDeadlineStatus(deadline, isCompleted) {
  if (isCompleted) {
    return null;
  }

  const dueDate = new Date(deadline);
  if (Number.isNaN(dueDate.getTime())) {
    return null;
  }

  const today = getIstDayKey(new Date());
  const dueDay = getIstDayKey(dueDate);

  if (dueDay < today) {
    return "overdue";
  }
  if (dueDay === today) {
    return "today";
  }
  return "upcoming";
}

function createTaskRow(task) {
  if (!task || typeof task.task?.title !== "string") {
    throw new Error("The tasks response contains an invalid task.");
  }

  const row = document.createElement("article");
  row.className = "task-row";
  if (task._id !== undefined && task._id !== null) {
    row.dataset.taskId = String(task._id);
  }
  row.dataset.taskTitle = task.task.title;
  row.dataset.taskDescription =
    typeof task.task.description === "string" ? task.task.description : "";
  row.dataset.deadLine = getIstDateInputValue(task.deadLine);
  row.dataset.subjectId =
    task.subject?._id !== undefined && task.subject?._id !== null
      ? String(task.subject._id)
      : "";
  row.dataset.subjectName = task.subject?.subjectName || "";

  const main = document.createElement("div");
  main.className = "task-main";

  const completion = document.createElement("input");
  completion.className = "task-complete";
  completion.type = "checkbox";
  completion.checked = task.isCompleted === true;
  completion.setAttribute(
    "aria-label",
    `${completion.checked ? "Completed" : "Mark"} ${task.task.title} ${
      completion.checked ? "" : "complete"
    }`.trim(),
  );

  const copy = document.createElement("div");
  copy.className = "task-copy";
  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.task.title;
  copy.append(title);

  if (typeof task.task.description === "string" && task.task.description.trim()) {
    const description = document.createElement("span");
    description.className = "task-description";
    description.textContent = task.task.description;
    copy.append(description);
  }
  main.append(completion, copy);

  const subject = document.createElement("span");
  subject.className = "task-subject";
  subject.textContent = task.subject?.subjectName || "Unassigned";
  subject.dataset.label = "Subject";
  if (task.subject?._id !== undefined && task.subject?._id !== null) {
    subject.dataset.subjectId = String(task.subject._id);
  }

  const deadlineElement = document.createElement("div");
  deadlineElement.className = "task-deadline";
  deadlineElement.dataset.label = "Deadline";
  const deadline = task.deadLine ? new Date(task.deadLine) : null;
  const hasDeadline = deadline && !Number.isNaN(deadline.getTime());
  if (hasDeadline) {
    const time = document.createElement("time");
    time.dateTime = deadline.toISOString();
    time.textContent = istDeadlineFormatter.format(deadline);
    deadlineElement.append(time);
  } else {
    deadlineElement.textContent = "None";
  }

  const statusElement = document.createElement("span");
  const deadlineStatus =
    hasDeadline && task.isCompleted !== true
      ? getDeadlineStatus(task.deadLine, false)
      : null;
  const taskStatus =
    task.isCompleted === true ? "completed" : deadlineStatus || "pending";
  statusElement.className = `task-status task-status--${taskStatus}`;
  statusElement.dataset.label = "Status";
  statusElement.textContent =
    taskStatus.charAt(0).toUpperCase() + taskStatus.slice(1);

  const menu = document.createElement("details");
  menu.className = "task-menu";
  const menuToggle = document.createElement("summary");
  menuToggle.setAttribute("aria-label", `Actions for ${task.task.title}`);
  const menuIcon = document.createElement("i");
  menuIcon.className = "ri-more-2-fill";
  menuIcon.setAttribute("aria-hidden", "true");
  menuToggle.append(menuIcon);

  const menuOptions = document.createElement("div");
  menuOptions.className = "task-menu-options";
  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.dataset.taskAction = "edit";
  editButton.textContent = "Edit task";
  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "delete-task-action";
  deleteButton.dataset.taskAction = "delete";
  deleteButton.textContent = "Delete task";
  menuOptions.append(editButton, deleteButton);
  menu.append(menuToggle, menuOptions);

  row.append(main, deadlineElement, statusElement, subject, menu);
  return row;
}

function updateFilterCounts() {
  const counts = {
    all: totalTaskCount ?? allTasks.length,
    pending: Math.max(
      0,
      (totalTaskCount ?? allTasks.length) - completedTasks.length,
    ),
    completed: completedTasks.length,
  };

  filterButtons.forEach((button) => {
    button.querySelector("span").textContent = counts[button.dataset.filter];
  });
}

async function renderCurrentTasks() {
  const requestId = ++taskListRequestId;
  let tasks;
  const subjectId = subjectFilterSelect.value;

  try {
    if (subjectId) {
      showTaskListMessage("Loading tasks...");
      const result = await apiRequest(
        `${API_BASE_URL}/api/v1/tasks/get-task-by-subject/${encodeURIComponent(subjectId)}`,
      );
      if (result === undefined) {
        return;
      }
      tasks = extractTaskList(result, "subject tasks");
    } else if (activeFilter === "completed") {
      tasks = completedTasks;
    } else {
      tasks = allTasks;
    }

    if (requestId !== taskListRequestId) {
      return;
    }

    const visibleTasks = tasks.filter((task) => {
      if (activeFilter === "completed") {
        return task.isCompleted === true;
      }
      if (activeFilter === "pending") {
        return task.isCompleted !== true;
      }
      return true;
    });

    taskList.replaceChildren();
    if (visibleTasks.length === 0) {
      showTaskListMessage(
        tasks.length === 0 ? "No tasks yet." : `No ${activeFilter} tasks.`,
      );
      return;
    }

    visibleTasks.forEach((task) => taskList.append(createTaskRow(task)));
  } catch (error) {
    if (requestId === taskListRequestId) {
      showTaskListMessage("Unable to load tasks.");
      console.error("Unable to load filtered tasks:", error);
    }
  }
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    renderCurrentTasks();
  });
});

subjectFilterSelect.addEventListener("change", renderCurrentTasks);

async function loadTasks() {
  try {
    const result = await apiRequest(`${API_BASE_URL}/api/v1/tasks/all-tasks`);
    if (result === undefined) {
      return false;
    }

    allTasks = extractTaskList(result, "all-tasks");
    return true;
  } catch (error) {
    showTaskListMessage("Unable to load tasks.");
    console.error("Unable to load tasks:", error);
    return false;
  }
}

async function loadTaskCounts() {
  try {
    const completedResult = await apiRequest(
      `${API_BASE_URL}/api/v1/tasks/completed-tasks`,
    );
    if (completedResult === undefined) {
      return false;
    }

    completedTasks = extractTaskList(completedResult, "completed-tasks");
    totalTaskCount = allTasks.length;
    updateFilterCounts();
    return true;
  } catch (error) {
    console.error("Unable to load task counts:", error);
    showTaskFeedback(error.message || "Unable to load task counts.");
    return false;
  }
}

async function refreshTaskData() {
  const tasksLoaded = await loadTasks();
  if (!tasksLoaded) {
    return;
  }

  await loadTaskCounts();
  updateFilterCounts();
  await renderCurrentTasks();
}

function closeCreateTaskModal() {
  if (isSubmittingTask) {
    return;
  }

  createTaskModal.hidden = true;
  openCreateTaskButton.setAttribute("aria-expanded", "false");
  editingTask = null;
  const returnFocus = taskModalReturnFocus;
  taskModalReturnFocus = openCreateTaskButton;
  (returnFocus.isConnected ? returnFocus : openCreateTaskButton).focus();
}

function loadSubjects() {
  if (subjectsLoaded) {
    return Promise.resolve();
  }
  if (subjectsLoadPromise) {
    return subjectsLoadPromise;
  }

  taskSubjectSelect.disabled = true;
  subjectFilterSelect.disabled = true;
  taskSubjectSelect.replaceChildren(new Option("Loading subjects...", ""));
  subjectLoadError.hidden = true;
  subjectLoadError.textContent = "";

  subjectsLoadPromise = (async () => {
    try {
      const result = await apiRequest(
        `${API_BASE_URL}/api/v1/subjects/all-subjects`,
      );
      if (result === undefined) {
        return;
      }

      const subjects = Array.isArray(result.data)
        ? result.data
        : result.data?.subjects;
      if (!Array.isArray(subjects)) {
        throw new Error("The all-subjects response does not contain a subject list.");
      }

      const taskOptions = [new Option("No subject", "")];
      const filterOptions = [new Option("All subjects", "")];
      subjects.forEach((subject) => {
        if (
          !subject ||
          subject._id === undefined ||
          subject._id === null ||
          typeof subject.subjectName !== "string"
        ) {
          throw new Error("The subjects response contains an invalid subject.");
        }

        const taskOption = document.createElement("option");
        taskOption.value = String(subject._id);
        taskOption.textContent = subject.subjectName;
        taskOptions.push(taskOption);

        const filterOption = document.createElement("option");
        filterOption.value = String(subject._id);
        filterOption.textContent = subject.subjectName;
        filterOptions.push(filterOption);
      });

      taskSubjectSelect.replaceChildren(...taskOptions);
      subjectFilterSelect.replaceChildren(...filterOptions);
      subjectsLoaded = true;
    } catch (error) {
      taskSubjectSelect.replaceChildren(new Option("Subjects unavailable", ""));
      subjectFilterSelect.replaceChildren(new Option("All subjects", ""));
      subjectLoadError.textContent =
        error.message || "Unable to load subjects.";
      subjectLoadError.hidden = false;
      showTaskFeedback("Unable to load subjects.");
      console.error("Unable to load subjects:", error);
    } finally {
      taskSubjectSelect.disabled = false;
      subjectFilterSelect.disabled = false;
      subjectsLoadPromise = null;
    }
  })();

  return subjectsLoadPromise;
}

function validateDateOnly(dateValue) {
  const dateParts = dateValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateParts) {
    throw new Error("Enter a valid deadline.");
  }

  const [, year, month, day] = dateParts;
  const calendarDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    calendarDate.getUTCFullYear() !== Number(year) ||
    calendarDate.getUTCMonth() + 1 !== Number(month) ||
    calendarDate.getUTCDate() !== Number(day)
  ) {
    throw new Error("Enter a valid deadline.");
  }

  return dateValue;
}

openCreateTaskButton.addEventListener("click", () => {
  if (isSubmittingTask) {
    return;
  }
  editingTask = null;
  taskModalReturnFocus = openCreateTaskButton;
  createTaskForm.reset();
  taskModalHeading.textContent = "Create a task";
  taskModalDescription.textContent =
    "Add a task and optionally set its details.";
  submitTaskButton.textContent = "Create task";
  createTaskModal.hidden = false;
  openCreateTaskButton.setAttribute("aria-expanded", "true");
  createTaskError.hidden = true;
  createTaskError.textContent = "";
  taskTitleInput.focus();
  if (!subjectsLoaded) {
    loadSubjects();
  }
});

async function openEditTaskModal(editButton) {
  const taskRow = editButton.closest(".task-row");
  const taskId = taskRow?.dataset.taskId;
  if (!taskId) {
    showTaskFeedback("This task has no ID and cannot be edited.");
    return;
  }

  editButton.disabled = true;
  try {
    await loadSubjects();
    const subjectId = taskRow.dataset.subjectId || "";
    if (
      subjectId &&
      !Array.from(taskSubjectSelect.options).some(
        (option) => option.value === subjectId,
      )
    ) {
      taskSubjectSelect.add(
        new Option(taskRow.dataset.subjectName || "Current subject", subjectId),
      );
    }

    editingTask = {
      id: taskId,
      title: taskRow.dataset.taskTitle || "",
      description: taskRow.dataset.taskDescription || "",
      deadLine: taskRow.dataset.deadLine || "",
      subject: subjectId,
    };
    taskModalReturnFocus = editButton;
    taskTitleInput.value = editingTask.title;
    taskDescriptionInput.value = editingTask.description;
    taskDeadlineInput.value = editingTask.deadLine;
    taskSubjectSelect.value = subjectId;
    taskModalHeading.textContent = "Edit task";
    taskModalDescription.textContent = "Update the task details.";
    submitTaskButton.textContent = "Save changes";
    createTaskError.hidden = true;
    createTaskError.textContent = "";
    createTaskModal.hidden = false;
    openCreateTaskButton.setAttribute("aria-expanded", "true");
    taskTitleInput.focus();
  } finally {
    editButton.disabled = false;
  }
}

taskFormDismissButtons.forEach((button) => {
  button.addEventListener("click", closeCreateTaskModal);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !createTaskModal.hidden) {
    closeCreateTaskModal();
  }
});

createTaskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = taskTitleInput.value.trim();
  if (!title) {
    createTaskError.textContent = "Task title is required.";
    createTaskError.hidden = false;
    taskTitleInput.focus();
    return;
  }

  const description = taskDescriptionInput.value.trim();
  const deadlineValue = taskDeadlineInput.value.trim();
  const subject = taskSubjectSelect.value;
  const body = {};

  if (editingTask) {
    if (title !== editingTask.title) {
      body.title = title;
    }
    if (description !== editingTask.description) {
      body.description = description;
    }
    if (deadlineValue !== editingTask.deadLine) {
      try {
        body.deadLine = deadlineValue
          ? validateDateOnly(deadlineValue)
          : null;
      } catch (error) {
        createTaskError.textContent = error.message;
        createTaskError.hidden = false;
        return;
      }
    }
    if (subject !== editingTask.subject) {
      body.subject = subject || null;
    }
    if (Object.keys(body).length === 0) {
      createTaskError.textContent = "Change at least one task field to save.";
      createTaskError.hidden = false;
      return;
    }
  } else {
    body.title = title;
    if (description) {
      body.description = description;
    }
    if (deadlineValue) {
      try {
        body.deadLine = validateDateOnly(deadlineValue);
      } catch (error) {
        createTaskError.textContent = error.message;
        createTaskError.hidden = false;
        return;
      }
    }
    if (subject) {
      body.subject = subject;
    }
  }

  const isEditing = Boolean(editingTask);
  submitTaskButton.disabled = true;
  submitTaskButton.textContent = isEditing ? "Saving..." : "Creating...";
  isSubmittingTask = true;
  taskFormDismissButtons.forEach((button) => {
    button.disabled = true;
  });
  createTaskError.hidden = true;
  createTaskError.textContent = "";

  try {
    const result = isEditing
      ? await apiRequest(
          `${API_BASE_URL}/api/v1/tasks/update-task/${encodeURIComponent(editingTask.id)}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          },
        )
      : await apiRequest(
          `${API_BASE_URL}/api/v1/tasks/create-task`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          },
        );
    if (result === undefined) {
      return;
    }

    createTaskForm.reset();
    createTaskModal.hidden = true;
    openCreateTaskButton.setAttribute("aria-expanded", "false");
    editingTask = null;
    taskModalReturnFocus = openCreateTaskButton;
    openCreateTaskButton.focus();
    await refreshTaskData();
  } catch (error) {
    createTaskError.textContent =
      error.message || `Unable to ${isEditing ? "update" : "create"} task.`;
    createTaskError.hidden = false;
  } finally {
    isSubmittingTask = false;
    submitTaskButton.disabled = false;
    submitTaskButton.textContent = editingTask ? "Save changes" : "Create task";
    taskFormDismissButtons.forEach((button) => {
      button.disabled = false;
    });
  }
});

async function deleteTask(deleteButton) {
  const taskRow = deleteButton.closest(".task-row");
  const taskId = taskRow.dataset.taskId;
  const taskTitle = taskRow.querySelector(".task-title").textContent;
  if (!taskId) {
    showTaskFeedback("This task has no ID and cannot be deleted.");
    return;
  }
  if (!window.confirm(`Delete "${taskTitle}"?`)) {
    return;
  }

  deleteButton.disabled = true;
  try {
    const result = await apiRequest(
      `${API_BASE_URL}/api/v1/tasks/delete-task/${encodeURIComponent(taskId)}`,
      { method: "DELETE" },
    );
    if (result === undefined) {
      return;
    }

    await refreshTaskData();
  } catch (error) {
    showTaskFeedback(error.message || "Unable to delete task.");
  } finally {
    deleteButton.disabled = false;
  }
}

taskList.addEventListener("click", (event) => {
  const editButton = event.target.closest('[data-task-action="edit"]');
  if (editButton) {
    openEditTaskModal(editButton).catch((error) => {
      showTaskFeedback(error.message || "Unable to open the task editor.");
      console.error("Unable to open task editor:", error);
    });
    return;
  }

  const deleteButton = event.target.closest('[data-task-action="delete"]');
  if (deleteButton) {
    deleteTask(deleteButton);
  }
});

taskList.addEventListener("change", async (event) => {
  const completion = event.target.closest(".task-complete");
  if (!completion) {
    return;
  }

  if (!completion.checked) {
    completion.checked = true;
    showTaskFeedback("Uncompleting tasks is not available yet.");
    return;
  }

  const taskId = completion.closest(".task-row").dataset.taskId;
  if (!taskId) {
    completion.checked = false;
    showTaskFeedback("This task has no ID and cannot be completed.");
    return;
  }

  completion.disabled = true;
  try {
    const result = await apiRequest(
      `${API_BASE_URL}/api/v1/tasks/${encodeURIComponent(taskId)}/complete`,
      { method: "PATCH" },
    );
    if (result === undefined) {
      return;
    }

    await refreshTaskData();
  } catch (error) {
    completion.checked = false;
    showTaskFeedback(error.message || "Unable to complete task.");
  } finally {
    completion.disabled = false;
  }
});

Promise.all([refreshTaskData(), loadSubjects()]);