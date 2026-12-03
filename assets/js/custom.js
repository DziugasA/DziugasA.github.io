
"use strict";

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
