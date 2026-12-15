import '../styles.css';
import avatarImage from '../images/avatar-cousteau.jpg';
import { api, isApiConfigured } from './components/api.js';
import { createCardElement } from './components/card.js';
import { closeModal, initModalListeners, openModal } from './components/modal.js';
import {
  clearValidation,
  enableValidation,
  setSubmitLoading,
  setValidationInputValues,
} from './components/validation.js';

const byId = (id) => document.getElementById(id);
const refs = {
  cardsList: byId('cards-list'),
  statRowTemplate: byId('stat-row-template'),
  statChipTemplate: byId('stat-chip-template'),
  emptyState: byId('empty-state'),
  demoBanner: byId('demo-banner'),
  avatar: byId('profile-avatar'),
  profileName: byId('profile-name'),
  profileAbout: byId('profile-about'),
  statsPopup: byId('stats-popup'),
  statsTrigger: byId('stats-trigger'),
  statsList: byId('stats-list'),
  popularCards: byId('popular-cards-list'),
  cardInfoPopup: byId('card-info-popup'),
  cardInfoList: byId('card-info-list'),
  cardLikers: byId('card-likers-list'),
  imagePopup: byId('image-popup'),
  popupImage: byId('popup-image'),
  popupImageCaption: byId('popup-image-caption'),
  deletePopup: byId('delete-popup'),
  deleteConfirmButton: byId('delete-confirm-button'),
  profilePopup: byId('profile-popup'),
  avatarPopup: byId('avatar-popup'),
  cardPopup: byId('card-popup'),
  profileForm: byId('profile-form'),
  avatarForm: byId('avatar-form'),
  cardForm: byId('card-form'),
  profileEditButton: byId('profile-edit-button'),
  avatarEditButton: byId('avatar-edit-button'),
  addCardButton: byId('add-card-button'),
  toast: byId('toast'),
};
const validationSettings = {
  formSelector: '.form',
  inputSelector: '.form__input',
  submitButtonSelector: 'button[type="submit"]',
  fieldSelector: '.form__field',
  errorSelector: '.form__error',
  inputErrorClass: 'form__input_type_error',
  errorVisibleClass: 'form__error_visible',
  inactiveButtonClass: 'form__submit_disabled',
};
enableValidation(validationSettings);
initModalListeners();

let currentUser = null;
let pendingDelete = null;
let toastTimer = null;

function showToast(message) {
  refs.toast.textContent = message;
  refs.toast.classList.add('toast_is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => refs.toast.classList.remove('toast_is-visible'), 4200);
}

function updateProfileView(user) {
  currentUser = user;
  refs.profileName.textContent = user.name || 'Имя пользователя';
  refs.profileAbout.textContent = user.about || '';
  refs.avatar.src = user.avatar || avatarImage;
  refs.avatar.alt = `Аватар: ${user.name || 'пользователь'}`;
}

function updateEmptyState() {
  refs.emptyState.hidden = refs.cardsList.childElementCount > 0;
}

function makeCard(card) {
  return createCardElement(card, {
    userId: currentUser?._id,
    onLike: handleLike,
    onDelete: openDeleteConfirmation,
    onImageClick: openImagePreview,
    onInfoClick: openCardInfo,
  });
}

function renderCards(cards) {
  refs.cardsList.replaceChildren(...cards.map(makeCard));
  updateEmptyState();
}

function appendStatRow(label, value) {
  const row = refs.statRowTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector('.stat-row__label').textContent = label;
  row.querySelector('.stat-row__value').textContent = String(value);
  return row;
}

function appendChip(list, text) {
  const chip = refs.statChipTemplate.content.firstElementChild.cloneNode(true);
  chip.textContent = text;
  list.append(chip);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Не указана';
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function renderStatistics(cards) {
  const owners = new Set();
  const likers = new Map();
  let totalLikes = 0;
  cards.forEach((card) => {
    if (card.owner?._id) owners.add(card.owner._id);
    const likes = card.likes;
    totalLikes += likes.length;
    likes.forEach((person) => {
      const entry = likers.get(person._id) || { name: person.name, count: 0 };
      entry.count += 1;
      likers.set(person._id, entry);
    });
  });
  const champion = [...likers.values()].sort((a, b) => b.count - a.count)[0];
  refs.statsList.replaceChildren(
    appendStatRow('Всего пользователей:', owners.size),
    appendStatRow('Всего лайков:', totalLikes),
    appendStatRow('Максимально лайков от одного:', champion?.count || 0),
    appendStatRow('Чемпион лайков:', champion?.name || 'Пока нет'),
  );
  refs.popularCards.replaceChildren();
  const popular = [...cards].sort((a, b) => b.likes.length - a.likes.length).slice(0, 3);
  if (!popular.length) appendChip(refs.popularCards, 'Карточек пока нет');
  popular.forEach((card) => appendChip(refs.popularCards, card.name || 'Без названия'));
}

async function handleStatsClick() {
  try {
    const cards = await api.getCards();
    renderStatistics(cards);
    openModal(refs.statsPopup);
  } catch (error) {
    showToast(`Не удалось загрузить статистику: ${error.message}`);
  }
}

function openCardInfo(card) {
  const likes = card.likes;
  const rows = [
    ['Описание:', card.name || 'Без названия'],
    ['Дата создания:', formatDate(card.createdAt)],
    ['Владелец:', card.owner?.name || 'Неизвестен'],
    ['Количество лайков:', likes.length],
  ];
  refs.cardInfoList.replaceChildren(...rows.map(([label, value]) => appendStatRow(label, value)));
  refs.cardLikers.replaceChildren();
  if (!likes.length) appendChip(refs.cardLikers, 'Пока никто');
  likes.forEach((person) => appendChip(refs.cardLikers, person.name || 'Пользователь'));
  openModal(refs.cardInfoPopup);
}

function openImagePreview(card) {
  refs.popupImage.src = card.link;
  refs.popupImage.alt = card.name || 'Фотография места';
  refs.popupImageCaption.textContent = card.name || '';
  openModal(refs.imagePopup);
}

async function handleLike(card, element) {
  const button = element.querySelector('.card__like-button');
  const wasLiked = card.likes.some((person) => person._id === currentUser?._id);
  button.disabled = true;
  try {
    const updatedCard = await api.changeLikeCardStatus(card._id, wasLiked);
    return updatedCard;
  } catch (error) {
    showToast(`Не удалось обновить лайк: ${error.message}`);
  } finally {
    button.disabled = false;
  }
}

function openDeleteConfirmation(card, element) {
  pendingDelete = { card, element };
  openModal(refs.deletePopup);
}

async function runWithButtonState(button, loadingText, action) {
  const originalText = button.textContent;
  button.textContent = loadingText;
  if (button.form) setSubmitLoading(button.form, true, validationSettings);
  else button.disabled = true;
  try {
    await action();
  } catch (error) {
    showToast(error.message || 'Не удалось выполнить действие. Попробуй ещё раз.');
  } finally {
    button.textContent = originalText;
    if (button.form) setSubmitLoading(button.form, false, validationSettings);
    else button.disabled = false;
  }
}

function attachForm(form, loadingText, action) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    void runWithButtonState(button, loadingText, () => action(new FormData(form), form));
  });
}

function finishForm(form, popup, message) {
  form.reset();
  clearValidation(form, validationSettings);
  closeModal(popup);
  showToast(message);
}

attachForm(refs.profileForm, 'Сохранение...', async (formData, form) => {
  const updatedUser = await api.updateProfile({
    name: String(formData.get('name')).trim(),
    about: String(formData.get('about')).trim(),
  });
  updateProfileView(updatedUser);
  setValidationInputValues(form, updatedUser, validationSettings);
  closeModal(refs.profilePopup);
  showToast('Профиль обновлён.');
});

attachForm(refs.avatarForm, 'Сохранение...', async (formData, form) => {
  const updatedUser = await api.updateAvatar(String(formData.get('avatar')).trim());
  updateProfileView(updatedUser);
  finishForm(form, refs.avatarPopup, 'Аватар обновлён.');
});

attachForm(refs.cardForm, 'Создание...', async (formData, form) => {
  const card = await api.addCard({
    name: String(formData.get('name')).trim(),
    link: String(formData.get('link')).trim(),
  });
  refs.cardsList.prepend(makeCard(card));
  updateEmptyState();
  finishForm(form, refs.cardPopup, 'Карточка создана.');
});

refs.deleteConfirmButton.addEventListener('click', () => {
  if (!pendingDelete) return;
  const { card, element } = pendingDelete;
  void runWithButtonState(refs.deleteConfirmButton, 'Удаление...', async () => {
    await api.deleteCard(card._id);
    element.remove();
    pendingDelete = null;
    updateEmptyState();
    closeModal(refs.deletePopup);
    showToast('Карточка удалена.');
  });
});

refs.statsTrigger.addEventListener('click', () => { void handleStatsClick(); });
refs.profileEditButton.addEventListener('click', () => {
  const form = refs.profileForm;
  setValidationInputValues(form, currentUser || {}, validationSettings);
  openModal(refs.profilePopup);
});
refs.avatarEditButton.addEventListener('click', () => {
  const form = refs.avatarForm;
  form.reset();
  clearValidation(form, validationSettings);
  openModal(refs.avatarPopup);
});
refs.addCardButton.addEventListener('click', () => {
  const form = refs.cardForm;
  form.reset();
  clearValidation(form, validationSettings);
  openModal(refs.cardPopup);
});

async function initialize() {
  if (!isApiConfigured) {
    refs.demoBanner.hidden = false;
    updateEmptyState();
    return;
  }
  try {
    const user = await api.getUserInfo();
    updateProfileView(user);
    renderCards(await api.getCards());
  } catch (error) {
    updateEmptyState();
    showToast(`Не удалось загрузить данные API: ${error.message}`);
  }
}

void initialize();
