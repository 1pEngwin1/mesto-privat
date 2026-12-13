const PROFILE_NAME_PATTERN = /^[A-Za-zА-Яа-яЁё -]+$/u;
const PROFILE_NAME_CHARACTER = /^[A-Za-zА-Яа-яЁё -]$/u;

function getInputs(form, settings) {
  return [...form.querySelectorAll(settings.inputSelector)];
}

function getFormSnapshot(form, settings) {
  return JSON.stringify(getInputs(form, settings).map((input) => [input.name, input.value.trim()]));
}

function getErrorElement(input, settings) {
  return input.closest(settings.fieldSelector)?.querySelector(settings.errorSelector) || null;
}

function getInputError(input) {
  const value = input.value.trim();
  if (input.required && !value) return 'Заполните это поле.';

  const minLength = Number(input.getAttribute('minlength')) || 0;
  if (value && minLength && value.length < minLength) {
    return 'Введите не менее ' + minLength + ' символов.';
  }

  const maxLength = Number(input.getAttribute('maxlength')) || 0;
  if (value && maxLength && value.length > maxLength) {
    return 'Введите не более ' + maxLength + ' символов.';
  }

  if (value && ['profile-name', 'card-name'].includes(input.dataset.validation) && !PROFILE_NAME_PATTERN.test(value)) {
    return 'Используйте только латинские или кириллические буквы, дефис и пробел.';
  }

  if (value && input.type === 'url') {
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) {
        return 'Введите корректную ссылку, начинающуюся с http:// или https://.';
      }
    } catch {
      return 'Введите корректную ссылку, начинающуюся с http:// или https://.';
    }
  }

  if (input.validity.typeMismatch || input.validity.patternMismatch) {
    return input.validationMessage || 'Проверьте правильность заполнения поля.';
  }

  return '';
}

function showInputError(input, message, settings) {
  input.classList.add(settings.inputErrorClass);
  input.setAttribute('aria-invalid', 'true');
  const errorElement = getErrorElement(input, settings);
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.classList.add(settings.errorVisibleClass);
  }
}

function hideInputError(input, settings) {
  input.classList.remove(settings.inputErrorClass);
  input.setAttribute('aria-invalid', 'false');
  const errorElement = getErrorElement(input, settings);
  if (errorElement) {
    errorElement.textContent = '';
    errorElement.classList.remove(settings.errorVisibleClass);
  }
}

function checkInputValidity(input, settings, showError) {
  const message = getInputError(input);
  input.setCustomValidity(message);
  if (message && showError) {
    showInputError(input, message, settings);
  } else {
    hideInputError(input, settings);
  }
  return !message;
}

function hasInvalidInput(form, settings, showAllErrors = false) {
  return getInputs(form, settings).some((input) => !checkInputValidity(
    input,
    settings,
    showAllErrors || input.dataset.touched === 'true',
  ));
}

function hasFormChanged(form, settings) {
  if (form.dataset.requireChange !== 'true') return true;
  return form.dataset.initialValues !== getFormSnapshot(form, settings);
}

function toggleButtonState(form, settings, showAllErrors = false) {
  const inputsAreValid = !hasInvalidInput(form, settings, showAllErrors);
  const isUnchanged = !hasFormChanged(form, settings);
  const button = form.querySelector(settings.submitButtonSelector);
  const isDisabled = !inputsAreValid || isUnchanged;

  if (button) {
    button.disabled = isDisabled;
    button.classList.toggle(settings.inactiveButtonClass, isDisabled);
  }

  return !isDisabled;
}

function isNameInput(input) {
  return ['profile-name', 'card-name'].includes(input.dataset.validation);
}

function blockInvalidNameInsertion(input, event) {
  if (!isNameInput(input)) return;
  if (!event.inputType?.startsWith('insert') || !event.data) return;
  if ([...event.data].some((character) => !PROFILE_NAME_CHARACTER.test(character))) event.preventDefault();
}

function blockInvalidNamePaste(input, event) {
  if (!isNameInput(input)) return;
  const pastedText = event.clipboardData?.getData('text');
  if (pastedText && [...pastedText].some((character) => !PROFILE_NAME_CHARACTER.test(character))) {
    event.preventDefault();
  }
}

export function clearValidation(form, settings) {
  if (!form) return;
  getInputs(form, settings).forEach((input) => {
    input.dataset.touched = 'false';
    input.setCustomValidity('');
    hideInputError(input, settings);
  });
  form.dataset.initialValues = getFormSnapshot(form, settings);
  toggleButtonState(form, settings);
}

export function enableValidation(settings) {
  document.querySelectorAll(settings.formSelector).forEach((form) => {
    form.dataset.initialValues = getFormSnapshot(form, settings);

    getInputs(form, settings).forEach((input) => {
      input.dataset.touched = 'false';
      input.addEventListener('beforeinput', (event) => blockInvalidNameInsertion(input, event));
      input.addEventListener('paste', (event) => blockInvalidNamePaste(input, event));
      input.addEventListener('input', () => {
        input.dataset.touched = 'true';
        toggleButtonState(form, settings);
      });
      input.addEventListener('blur', () => {
        input.dataset.touched = 'true';
        toggleButtonState(form, settings);
      });
    });

    form.addEventListener('submit', (event) => {
      if (!toggleButtonState(form, settings, true)) event.preventDefault();
    });

    toggleButtonState(form, settings);
  });
}
