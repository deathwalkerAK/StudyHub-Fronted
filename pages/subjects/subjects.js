import {initializeSidebar} from "../sidebar/sidebar.js";
import { apiRequest } from "../auth.js";
import { API_BASE_URL } from "../../api-config.js";

const createSubjectPanel = document.querySelector("#create-subject");
const createSubjectButton = document.querySelector("#add-subject-btn");
const subjectNameInput = document.querySelector("#subject-name");
const subjectSection = document.querySelector("#subject-section");
const editSubjectModal = document.querySelector("#edit-subject-modal");
const editSubjectForm = document.querySelector("#edit-subject-form");
const editSubjectNameInput = document.querySelector("#edit-subject-name");
const editSubjectError = document.querySelector("#edit-subject-error");
const subjectToast = document.querySelector("#subject-toast");
let subjectCardBeingEdited = null;
let editSubjectTrigger = null;
let isUpdatingSubject = false;
let subjectToastTimer;

function showSubjectToast(message) {
  subjectToast.textContent = message;
  subjectToast.hidden = false;
  window.clearTimeout(subjectToastTimer);
  subjectToastTimer = window.setTimeout(() => {
    subjectToast.hidden = true;
  }, 4000);
}

function closeCreateSubject() {
  createSubjectPanel.hidden = true;
  createSubjectButton.setAttribute("aria-expanded", "false");
}

createSubjectButton.addEventListener("click", () => {
  createSubjectPanel.hidden = false;
  createSubjectButton.setAttribute("aria-expanded", "true");
  subjectNameInput.focus();
});

document
  .querySelector("#close-create-subject")
  .addEventListener("click", closeCreateSubject);
document
  .querySelector("#cancel-create-subject")
  .addEventListener("click", closeCreateSubject);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !createSubjectPanel.hidden) {
    closeCreateSubject();
    createSubjectButton.focus();
  }

  if (event.key === "Escape" && !editSubjectModal.hidden) {
    closeEditSubjectModal();
  }
});

async function loadSidebar(params) {
    const response = await fetch("../sidebar/sidebar.html");
    if(!response.ok){
        throw new Error("Failed to load sidebar")
    }
    const sidebar = await response.text();
    const nav = document.querySelector("#sidebar");

    nav.innerHTML = sidebar;
    initializeSidebar();
}
loadSidebar();

async function loadSubjets(){
    try{
        const result = await apiRequest(`${API_BASE_URL}/api/v1/dashboard`);
        if (result === undefined) {
            return;
        }

        const subjects = result.data.subjectProgress;
        console.log(subjects);
        const subjectSec = document.querySelector("#subject-section");
        subjectSec.querySelectorAll(".subject").forEach((subjectCard) => {
            subjectCard.remove();
        });

        if(subjects.length !== 0){
            subjects.forEach((subject) => {
                const subjectDiv = document.createElement("div");
                subjectDiv.classList.add("subject");
                subjectDiv.dataset.subjectId = subject.subjectId ?? "";
                subjectDiv.innerHTML =  `
                  <button class="subject-menu-toggle" type="button" aria-label="Subject options" aria-expanded="false">
                    <i class="ri-more-2-fill" aria-hidden="true"></i>
                  </button>
                  <div class="subject-menu" hidden>
                    <button type="button" data-subject-action="edit">Edit subject name</button>
                    <button class="delete-subject-action" type="button" data-subject-action="delete">Delete subject</button>
                  </div>
                  <div class="icon">
                    <i class="ri-book-ai-line"></i>
                  </div>
                  <div class="subject-name">${
                    subject.subjectId ? subject.subjectName : "Random topics"
                  }</div>
                  <p class="subject-action-status" role="status" hidden></p>
                  <div class="subject-stats">
                    <div id="total-task">${subject.totalTask}</div>
                    <div id="sub-completed">${subject.completed}</div>
                    <div id="sub-pending">${subject.pending}</div>
                    
                  </div>
                  <div class="progress">
                    <span class="progress-fill" style="width: ${subject.progress}%;"></span>
                  </div>
                  <div class="view-all">
                    <a href="../task.html">View all</a>
                  </div>
                `;
                subjectSec.appendChild(subjectDiv);
            });
        }
        
    }catch(err){
        console.log(err);
    }
}

function closeSubjectMenus() {
  subjectSection.querySelectorAll(".subject-menu").forEach((menu) => {
    menu.hidden = true;
    menu.previousElementSibling.setAttribute("aria-expanded", "false");
  });
}

function closeEditSubjectModal() {
  if (isUpdatingSubject) {
    return;
  }

  editSubjectModal.hidden = true;
  subjectCardBeingEdited = null;
  if (editSubjectTrigger) {
    editSubjectTrigger.focus();
    editSubjectTrigger = null;
  }
}

subjectSection.addEventListener("click", (event) => {
  const menuToggle = event.target.closest(".subject-menu-toggle");
  if (menuToggle) {
    const menu = menuToggle.nextElementSibling;
    const shouldOpen = menu.hidden;
    closeSubjectMenus();
    menu.hidden = !shouldOpen;
    menuToggle.setAttribute("aria-expanded", String(shouldOpen));
    return;
  }

  const actionButton = event.target.closest("[data-subject-action]");
  if (!actionButton) {
    return;
  }

  const subjectCard = actionButton.closest(".subject");
  const menu = subjectCard.querySelector(".subject-menu");
  menu.hidden = true;
  menu.previousElementSibling.setAttribute("aria-expanded", "false");

  if (actionButton.dataset.subjectAction === "edit") {
    subjectCardBeingEdited = subjectCard;
    editSubjectTrigger = subjectCard.querySelector(".subject-menu-toggle");
    editSubjectNameInput.value = subjectCard.querySelector(".subject-name").textContent.trim();
    editSubjectError.hidden = true;
    editSubjectError.textContent = "";
    editSubjectModal.hidden = false;
    editSubjectNameInput.focus();
  } else if (actionButton.dataset.subjectAction === "delete") {
    deleteSubject(subjectCard, actionButton);
  }
});

async function deleteSubject(subjectCard, deleteButton) {
  const subjectId = subjectCard.dataset.subjectId;
  const status = subjectCard.querySelector(".subject-action-status");
  if (!subjectId) {
    status.textContent = "This subject has no ID and cannot be deleted.";
    status.hidden = false;
    return;
  }

  const subjectName = subjectCard.querySelector(".subject-name").textContent.trim();
  if (!window.confirm(`Delete "${subjectName}"?`)) {
    return;
  }

  deleteButton.disabled = true;
  status.textContent = "Deleting subject...";
  status.hidden = false;

  try {
    const result = await apiRequest(
      `${API_BASE_URL}/api/v1/subjects/delete-subject/${encodeURIComponent(subjectId)}`,
      { method: "DELETE" },
    );

    if (result === undefined) {
      status.hidden = true;
      return;
    }

    subjectCard.remove();
  } catch (error) {
    if (error.status === 500) {
      status.hidden = true;
      showSubjectToast(
        "Can't delete this subject because multiple tasks share a title with unassigned-subject tasks. You can edit the subject instead.",
      );
    } else {
      status.textContent = error.message || "Unable to delete subject.";
      status.hidden = false;
    }
  } finally {
    deleteButton.disabled = false;
  }
}

document.addEventListener("click", (event) => {
  if (!event.target.closest(".subject-menu, .subject-menu-toggle")) {
    closeSubjectMenus();
  }
});

document.querySelector("#close-edit-subject").addEventListener("click", closeEditSubjectModal);
document.querySelector("#cancel-edit-subject").addEventListener("click", closeEditSubjectModal);

editSubjectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const updatedName = editSubjectNameInput.value.trim();
  if (!subjectCardBeingEdited) {
    return;
  }

  if (!updatedName) {
    editSubjectError.textContent = "Enter a subject name.";
    editSubjectError.hidden = false;
    return;
  }

  const subjectId = subjectCardBeingEdited.dataset.subjectId;
  if (!subjectId) {
    editSubjectError.textContent = "This subject has no ID and cannot be updated.";
    editSubjectError.hidden = false;
    return;
  }

  const subjectCard = subjectCardBeingEdited;
  const saveButton = editSubjectForm.querySelector('button[type="submit"]');
  isUpdatingSubject = true;
  saveButton.disabled = true;
  saveButton.textContent = "Saving...";
  editSubjectError.hidden = true;
  editSubjectError.textContent = "";

  try {
    const result = await apiRequest(
      `${API_BASE_URL}/api/v1/subjects/update-subject/${encodeURIComponent(subjectId)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ subjectName: updatedName }),
      },
    );

    if (result === undefined) {
      return;
    }

    subjectCard.querySelector(".subject-name").textContent = updatedName;
    isUpdatingSubject = false;
    closeEditSubjectModal();
  } catch (error) {
    if (error.status === 409) {
      showSubjectToast("Subject already exists.");
    } else {
      editSubjectError.textContent = error.message || "Unable to update subject.";
      editSubjectError.hidden = false;
    }
  } finally {
    isUpdatingSubject = false;
    saveButton.disabled = false;
    saveButton.textContent = "Save changes";
  }
});

const createBtn = document.querySelector("#create-subject-form");
createBtn.addEventListener("submit",async (e)=>{
    e.preventDefault()
    const subject = document.querySelector("#subject-name").value;
    try{
        const result = await apiRequest(
          `${API_BASE_URL}/api/v1/subjects/create-subject`,
          {
            method: "POST",
            headers: {
              // The headers must be inside this object
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              subjectName: subject,
            }),
          },
        );

        if (result === undefined) {
          return;
        }
        await loadSubjets();
        console.log(result)
    }catch(err){
        if (err.status === 409) {
          showSubjectToast("Subject already exists.");
        } else {
          console.error(err);
        }
    }
    
  })

loadSubjets();