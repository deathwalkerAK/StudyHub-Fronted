const MAX_SUBJECTS_DISPLAYED = 3;

// Render up to three subjects with their API-provided task counts and progress.
export const renderSubjectProgress = (subjectsProgress) => {
  const subjectContainer = document.querySelector(".subject-list");

  if (subjectsProgress.length === 0) {
    showSubjectProgressMessage("No subject progress yet.");
    return;
  }

  const visibleSubjects = subjectsProgress.slice(0, MAX_SUBJECTS_DISPLAYED);
  const rows = visibleSubjects.map((subjectData) => {
    const progressValue = subjectData.progress;

    return `
      <div class="subject-row">
        <div class="subject-row-heading">
          <span class="subject-name">
            <span class="subject-icon subject-icon--default">
              <i class="ri-book-open-line" aria-hidden="true"></i>
            </span>
            <span class="subject-name-label"></span>
          </span>
          <span class="progress-value">${progressValue}%</span>
        </div>
        <p class="subject-task-counts">Total: ${subjectData.totalTask} | Completed: ${subjectData.completed} | Pending: ${subjectData.pending}</p>
        <span
          class="progress-track"
          role="progressbar"
          aria-label="Subject progress"
          aria-valuenow="${progressValue}"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <span class="progress-fill" style="width: ${progressValue}%"></span>
        </span>
      </div>
    `;
  });

  subjectContainer.innerHTML = rows.join("");

  visibleSubjects.forEach((subjectData, index) => {
    const subjectName =
      typeof subjectData.subjectName === "string"
        ? subjectData.subjectName.trim() || "Unassigned"
        : "Unassigned";
    const row = subjectContainer.children[index];

    row.querySelector(".subject-name-label").textContent = subjectName;
    row
      .querySelector(".progress-track")
      .setAttribute("aria-label", `${subjectName} progress`);
  });
};

// Replace the subject list with a loading, empty, or error message.
export const showSubjectProgressMessage = (message) => {
  const subjectContainer = document.querySelector(".subject-list");
  if (!subjectContainer) {
    return;
  }

  subjectContainer.replaceChildren();
  const status = document.createElement("p");
  status.className = "subject-status";
  status.textContent = message;
  subjectContainer.append(status);
};
