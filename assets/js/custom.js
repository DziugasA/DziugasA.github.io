
"use strict";

const competencySkills = [
  { name: "FPGA projektavimas", status: "Planuojama", xp: 40, icon: "bi-cpu" },
  { name: "SPICE grandinių modeliavimas", status: "Mokomasi", xp: 30, icon: "bi-diagram-3" },
  { name: "C programavimas", status: "Mokomasi", xp: 40, icon: "bi-code-slash" },
  { name: "KiCad PCB projektavimas", status: "Mokomasi", xp: 40, icon: "bi-grid" },
  { name: "MATLAB 3D vizualizacija", status: "Atlikta", xp: 40, icon: "bi-graph-up" },
  { name: "PCB projektavimas", status: "Atlikta", xp: 50, icon: "bi-cpu" },
  { name: "Dronų surinkimas ir testavimas", status: "Atlikta", xp: 40, icon: "bi-airplane" },
  { name: "3D spausdinimas", status: "Atlikta", xp: 30, icon: "bi-printer" },
];

const skillLists = new Map(
  Array.from(document.querySelectorAll("[data-skill-list]"))
    .map((list) => [list.dataset.skillList, list]),
);
const skillStatuses = ["Planuojama", "Mokomasi", "Atlikta"];
const skillStatusStorageKey = "dziugasA.competencyStatuses.v1";
const totalXpOutput = document.querySelector("[data-total-xp]");
const totalSkillCountOutput = document.querySelector("[data-total-skill-count]");
const completedCountOutput = document.querySelector("[data-completed-count]");
const completedPercentOutput = document.querySelector("[data-completed-percent]");
const currentLevelOutput = document.querySelector("[data-current-level]");
const currentRankOutput = document.querySelector("[data-current-rank]");
const levelProgressLabel = document.querySelector("[data-level-progress-label]");
const levelProgressValue = document.querySelector("[data-level-progress-value]");
const levelProgressTrack = document.querySelector("[data-level-progress-track]");
const levelProgressFill = document.querySelector("[data-level-progress-fill]");
const levelRows = Array.from(document.querySelectorAll("[data-level]"));
const levelDefinitions = [
  { level: 1, minXp: 0, nextLevelXp: 50, rank: "Pradedantysis" },
  { level: 2, minXp: 50, nextLevelXp: 150, rank: "Praktikantas" },
  { level: 3, minXp: 150, nextLevelXp: 300, rank: "Specialistas" },
  { level: 4, minXp: 300, nextLevelXp: null, rank: "Profesionalas" },
];

if (
  skillStatuses.some((status) => !(skillLists.get(status) instanceof HTMLElement)) ||
  !(totalXpOutput instanceof HTMLElement) ||
  !(totalSkillCountOutput instanceof HTMLElement) ||
  !(currentLevelOutput instanceof HTMLElement) ||
  !(currentRankOutput instanceof HTMLElement) ||
  !(levelProgressLabel instanceof HTMLElement) ||
  !(levelProgressValue instanceof HTMLElement) ||
  !(levelProgressTrack instanceof HTMLElement) ||
  !(levelProgressFill instanceof HTMLElement) ||
  levelRows.length !== levelDefinitions.length
) {
  console.error("Competency skill lists or progress outputs were not found.");
} else {
  function restoreSkillStatuses() {
    let serializedStatuses;
    try {
      serializedStatuses = window.localStorage.getItem(skillStatusStorageKey);
    } catch (error) {
      console.error("Could not read competency statuses from local storage.", error);
      return;
    }

    if (serializedStatuses === null) {
      return;
    }

    let storedStatuses;
    try {
      storedStatuses = JSON.parse(serializedStatuses);
    } catch (error) {
      console.error("Saved competency statuses contain invalid JSON.", error);
      return;
    }

    if (!Array.isArray(storedStatuses)) {
      console.error("Saved competency statuses must be an array.");
      return;
    }

    const statusByName = new Map();
    for (const entry of storedStatuses) {
      if (typeof entry?.name !== "string" || !skillStatuses.includes(entry.status)) {
        console.error("Saved competency status entry is invalid.", entry);
        return;
      }
      statusByName.set(entry.name, entry.status);
    }

    competencySkills.forEach((skill) => {
      if (statusByName.has(skill.name)) {
        skill.status = statusByName.get(skill.name);
      }
    });
  }

  function saveSkillStatuses() {
    const storedStatuses = competencySkills.map(({ name, status }) => ({ name, status }));
    try {
      window.localStorage.setItem(skillStatusStorageKey, JSON.stringify(storedStatuses));
    } catch (error) {
      console.error("Could not save competency statuses to local storage.", error);
    }
  }

  function updateCompetencyStats() {
    const completedSkills = competencySkills.filter((skill) => skill.status === "Atlikta");
    const earnedXp = completedSkills.reduce((total, skill) => total + skill.xp, 0);
    totalXpOutput.textContent = `${earnedXp} XP`;
    totalSkillCountOutput.textContent = String(competencySkills.length);

    let currentLevel = levelDefinitions[0];
    levelDefinitions.forEach((definition) => {
      if (earnedXp >= definition.minXp) {
        currentLevel = definition;
      }
    });

    const levelProgress = currentLevel.nextLevelXp === null
      ? 100
      : Math.floor(((earnedXp - currentLevel.minXp) / (currentLevel.nextLevelXp - currentLevel.minXp)) * 100);
    currentLevelOutput.textContent = String(currentLevel.level);
    currentRankOutput.textContent = currentLevel.rank;
    levelProgressLabel.textContent = currentLevel.nextLevelXp === null
      ? "Maksimalus lygis pasiektas"
      : "Progresas iki kito lygio";
    levelProgressValue.textContent = `${levelProgress}%`;
    levelProgressTrack.setAttribute("aria-valuenow", String(levelProgress));
    levelProgressFill.style.width = `${levelProgress}%`;
    levelProgressFill.textContent = `${levelProgress}%`;

    levelRows.forEach((row) => {
      row.classList.toggle("current-level", Number(row.dataset.level) === currentLevel.level);
    });

    if (completedCountOutput instanceof HTMLElement) {
      completedCountOutput.textContent = String(completedSkills.length);
    }
    if (completedPercentOutput instanceof HTMLElement) {
      completedPercentOutput.textContent = `${Math.round((completedSkills.length / competencySkills.length) * 100)}%`;
    }
  }

  function handleSkillStatusChange(skill, card, statusSelect) {
    if (!skillStatuses.includes(statusSelect.value)) {
      statusSelect.value = skill.status;
      console.error(`Invalid skill status for "${skill.name}".`);
      return;
    }

    skill.status = statusSelect.value;
    skillLists.get(skill.status).append(card);
    saveSkillStatuses();
    updateCompetencyStats();
  }

  function createCompetencyCard(skill) {
    const card = document.createElement("article");
    card.className = "competency-card";

    const icon = document.createElement("i");
    icon.className = `bi ${skill.icon} competency-card-icon`;
    icon.setAttribute("aria-hidden", "true");

    const details = document.createElement("div");
    const title = document.createElement("h4");
    title.textContent = skill.name;

    const statusSelect = document.createElement("select");
    statusSelect.className = "competency-status competency-status-select";
    statusSelect.setAttribute("aria-label", `Būsena: ${skill.name}`);
    skillStatuses.forEach((skillStatus) => {
      const option = document.createElement("option");
      option.value = skillStatus;
      option.textContent = skillStatus;
      option.selected = skillStatus === skill.status;
      statusSelect.append(option);
    });

    const xp = document.createElement("span");
    xp.className = "competency-xp";
    xp.textContent = `XP: ${skill.xp}`;

    statusSelect.addEventListener("change", () => handleSkillStatusChange(skill, card, statusSelect));

    details.append(title, statusSelect, xp);
    card.append(icon, details);

    return card;
  }

  function renderCompetencyCards() {
    competencySkills.forEach((skill) => {
      skillLists.get(skill.status).append(createCompetencyCard(skill));
    });
    updateCompetencyStats();
  }

  restoreSkillStatuses();
  renderCompetencyCards();
}

const contactForm = document.querySelector("#contact .php-email-form");
const results = document.querySelector("#contact-form-results");
const submitButton = contactForm?.querySelector('button[type="submit"]');
const clearButton = contactForm?.querySelector("#contact-clear");
const phoneInput = contactForm?.querySelector("#contact-phone");

if (
  !(contactForm instanceof HTMLFormElement) ||
  !(results instanceof HTMLElement) ||
  !(submitButton instanceof HTMLButtonElement) ||
  !(clearButton instanceof HTMLButtonElement) ||
  !(phoneInput instanceof HTMLInputElement)
) {
  console.error("Contact form, form buttons, phone input, or results element was not found.");
} else {
  const validationFields = Array.from(contactForm.querySelectorAll("[data-validate]"));
  const touchedFields = new Set();

  const getNationalPhoneDigits = (value) => {
    let digits = value.replace(/\D/g, "");
    if (value.startsWith("+370")) {
      digits = digits.slice(3);
    }
    if (digits.startsWith("370")) {
      digits = digits.slice(3);
    }
    return digits.slice(0, 8);
  };

  const formatPhoneInput = () => {
    const originalValue = phoneInput.value;
    const selectionStart = phoneInput.selectionStart === null ? originalValue.length : phoneInput.selectionStart;
    const digitsBeforeCursor = getNationalPhoneDigits(originalValue.slice(0, selectionStart));
    const nationalDigits = getNationalPhoneDigits(originalValue);
    const firstGroup = nationalDigits.slice(0, 3);
    const secondGroup = nationalDigits.slice(3);

    phoneInput.value = nationalDigits
      ? `+370 ${firstGroup}${secondGroup ? ` ${secondGroup}` : ""}`
      : "";

    const cursorPosition = nationalDigits
      ? 5 + Math.min(digitsBeforeCursor.length, nationalDigits.length) + (digitsBeforeCursor.length > 3 ? 1 : 0)
      : 0;
    phoneInput.setSelectionRange(cursorPosition, cursorPosition);
  };

  const getValidationError = (field) => {
    const value = field.value.trim();

    if (!value) {
      return "Šį lauką būtina užpildyti.";
    }

    if (field.dataset.validate === "name" && !/^\p{L}+$/u.test(value)) {
      return "Naudokite tik raides.";
    }

    if (field.dataset.validate === "email" && field.validity.typeMismatch) {
      return "Įveskite galiojantį el. pašto adresą.";
    }

    if (field.dataset.validate === "phone" && !/^6\d{7}$/.test(getNationalPhoneDigits(value))) {
      return "Įveskite 8 skaitmenų mobiliojo telefono numerį (6xx xxxxx).";
    }

    if (field.dataset.validate === "rating") {
      const rating = Number(value);
      if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
        return "Įveskite sveiką skaičių nuo 1 iki 10.";
      }
    }

    return "";
  };

  const updateField = (field) => {
    const error = getValidationError(field);
    const showError = touchedFields.has(field) && Boolean(error);
    field.classList.toggle("is-invalid", showError);
    field.setAttribute("aria-invalid", String(showError));

    if (field.nextElementSibling instanceof HTMLElement && field.nextElementSibling.classList.contains("field-error")) {
      field.nextElementSibling.textContent = touchedFields.has(field) ? error : "";
    }
  };

  const updateSubmitButton = () => {
    submitButton.disabled = !validationFields.every((field) => !getValidationError(field));
  };

  clearButton.addEventListener("click", () => {
    contactForm.reset();
    touchedFields.clear();
    validationFields.forEach((field) => {
      field.classList.remove("is-invalid");
      field.setAttribute("aria-invalid", "false");
      if (field.nextElementSibling instanceof HTMLElement && field.nextElementSibling.classList.contains("field-error")) {
        field.nextElementSibling.textContent = "";
      }
    });
    results.replaceChildren();
    results.hidden = true;
    updateSubmitButton();
  });

  phoneInput.addEventListener("input", formatPhoneInput);
  formatPhoneInput();
  validationFields.forEach((field) => field.setAttribute("aria-invalid", "false"));

  const handleFieldChange = (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement) || !validationFields.includes(field)) {
      return;
    }

    touchedFields.add(field);
    updateField(field);
    updateSubmitButton();
  };

  contactForm.addEventListener("input", handleFieldChange);
  contactForm.addEventListener("change", handleFieldChange);
  contactForm.addEventListener("focusout", handleFieldChange);
  updateSubmitButton();

  const fieldLabels = {
    name: "Vardas",
    surname: "Pavardė",
    email: "El. paštas",
    phone: "Tel. numeris",
    address: "Adresas",
    rating_clarity: "Informacijos aiškumas",
    rating_design: "Svetainės dizainas",
    rating_navigation: "Naršymo patogumas",
    rating_average: "Įvertinimų vidurkis",
    subject: "Tema",
    message: "Papildoma žinutė",
  };

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();

    validationFields.forEach((field) => {
      touchedFields.add(field);
      updateField(field);
    });
    updateSubmitButton();

    if (validationFields.some((field) => getValidationError(field))) {
      return;
    }

    const formValues = Object.fromEntries(new FormData(contactForm).entries());
    const ratingFields = ["rating_clarity", "rating_design", "rating_navigation"];
    const ratings = ratingFields.map((field) => Number(formValues[field]));

    if (ratings.some((rating) => !Number.isInteger(rating) || rating < 1 || rating > 10)) {
      contactForm.reportValidity();
      return;
    }

    const average = ratings.reduce((total, rating) => total + rating, 0) / ratings.length;
    const averageText = average.toFixed(2);
    const fullName = `${formValues.name} ${formValues.surname}`.trim();
    formValues.rating_average = Number(averageText);

    console.log(formValues);

    const heading = document.createElement("h3");
    heading.textContent = "Pateikti duomenys";

    const summary = document.createElement("pre");
    summary.textContent = [
      `${fullName}: ${averageText}`,
      "",
      ...Object.entries(formValues).map(([field, value]) => `${fieldLabels[field] || field}: ${value || "—"}`),
    ].join("\n");

    results.replaceChildren(heading, summary);
    results.hidden = false;
  }, true);
}
