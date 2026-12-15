function getErrorElement(input, settings) {
  return input.closest(settings.fieldSelector)?.querySelector(settings.errorSelector);
}

function showInputError(input, settings) {
  const errorElement = getErrorElement(input, settings);
  input.classList.add(settings.inputErrorClass);
  input.setAttribute('aria-invalid', 'true');
  if (errorElement) {
    errorElement.textContent = input.validationMessage;
    errorElement.classList.add(settings.errorVisibleClass);
  }
}

function hideInputError(input, settings) {
  const errorElement = getErrorElement(input, settings);
  input.classList.remove(settings.inputErrorClass);
  input.setAttribute('aria-invalid', 'false');
  if (errorElement) {
    errorElement.textContent = '';
    errorElement.classList.remove(settings.errorVisibleClass);
  }
}

function checkInputValidity(input, settings) {
  input.setCustomValidity('');
  if (input.validity.patternMismatch) {
    input.setCustomValidity(input.dataset.errorMessage || 'Проверьте формат поля.');
  }

  return input.validity.valid;
}

function toggleButtonState(form, settings) {
  const inputs = [...form.querySelectorAll(settings.inputSelector)];
  const button = form.querySelector(settings.submitButtonSelector);
  const unchanged = form.dataset.requireChange === 'true'
    && inputs.every((input) => input.value === input.defaultValue);
  if (!button) return;
  button.disabled = form.dataset.loading === 'true'
    || inputs.some((input) => !checkInputValidity(input, settings)) || unchanged;
  button.classList.toggle(settings.inactiveButtonClass, button.disabled);
}

export function setValidationInputValues(form, values, settings) {
  form.querySelectorAll(settings.inputSelector).forEach((input) => {
    input.value = values[input.name] ?? '';
    input.defaultValue = input.value;
  });
  clearValidation(form, settings);
}

export function clearValidation(form, settings) {
  form.querySelectorAll(settings.inputSelector).forEach((input) => {
    input.setCustomValidity('');
    hideInputError(input, settings);
  });
  toggleButtonState(form, settings);
}

export function setSubmitLoading(form, loading, settings) {
  form.dataset.loading = String(loading);
  toggleButtonState(form, settings);
}

export function enableValidation(settings) {
  document.querySelectorAll(settings.formSelector).forEach((form) => {
    form.querySelectorAll(settings.inputSelector).forEach((input) => {
      input.addEventListener('input', () => {
        if (checkInputValidity(input, settings)) hideInputError(input, settings);
        else showInputError(input, settings);
        toggleButtonState(form, settings);
      });
    });
    form.addEventListener('submit', (event) => {
      toggleButtonState(form, settings);
      if (form.querySelector(settings.submitButtonSelector).disabled) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    form.addEventListener('reset', () => {
      window.setTimeout(() => clearValidation(form, settings), 0);
    });
    toggleButtonState(form, settings);
  });
}
