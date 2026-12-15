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
  if (input.validity.valid) hideInputError(input, settings);
  else showInputError(input, settings);
}

function hasInvalidInput(form, settings) {
  return [...form.querySelectorAll(settings.inputSelector)].some((input) => !input.validity.valid);
}

function disableSubmitButton(form, settings) {
  const button = form.querySelector(settings.submitButtonSelector);
  button.disabled = true;
  button.classList.add(settings.inactiveButtonClass);
}

function enableSubmitButton(form, settings) {
  const button = form.querySelector(settings.submitButtonSelector);
  button.disabled = false;
  button.classList.remove(settings.inactiveButtonClass);
}

function toggleButtonState(form, settings) {
  const inputs = [...form.querySelectorAll(settings.inputSelector)];
  const unchanged = form.dataset.requireChange === 'true'
    && inputs.every((input) => input.value === input.defaultValue);
  if (form.dataset.loading === 'true' || hasInvalidInput(form, settings) || unchanged) {
    disableSubmitButton(form, settings);
  } else {
    enableSubmitButton(form, settings);
  }
}

export function clearValidation(form, settings) {
  form.querySelectorAll(settings.inputSelector).forEach((input) => {
    input.setCustomValidity('');
    hideInputError(input, settings);
  });
  disableSubmitButton(form, settings);
}

function setSubmitLoading(form, loading, settings) {
  form.dataset.loading = String(loading);
  toggleButtonState(form, settings);
}

function setEventListeners(form, settings) {
  form.querySelectorAll(settings.inputSelector).forEach((input) => {
    input.addEventListener('input', () => {
      checkInputValidity(input, settings);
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
}

export function enableValidation(settings) {
  document.querySelectorAll(settings.formSelector).forEach((form) => setEventListeners(form, settings));
  return { setSubmitLoading: (form, loading) => setSubmitLoading(form, loading, settings) };
}
