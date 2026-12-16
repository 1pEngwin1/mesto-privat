const cardTemplate = document.querySelector('#card-template');

export function updateCardLikeState(button, cardData, userId) {
  const count = button.querySelector('.card__like-count');
  const isLiked = cardData.likes.some((like) => like._id === userId);

  count.textContent = String(cardData.likes.length);
  button.setAttribute('aria-pressed', String(isLiked));
  button.setAttribute('aria-label', isLiked ? 'Убрать лайк' : 'Поставить лайк');
  button.classList.toggle('card__like-button_is-active', isLiked);
}

export function removeCardElement(cardElement) {
  cardElement.remove();
}

export function createCardElement(cardData, { userId, onLike, onDelete, onImageClick }) {
  const cardElement = cardTemplate.content.firstElementChild.cloneNode(true);
  const image = cardElement.querySelector('.card__image');
  const title = cardElement.querySelector('.card__title');
  const likeButton = cardElement.querySelector('.card__like-button');
  const deleteButton = cardElement.querySelector('.card__delete-button');

  image.alt = cardData.name;
  image.addEventListener('error', () => {
    image.classList.add('card__image_is-broken');
    image.alt = 'Изображение не загрузилось';
  }, { once: true });
  image.src = cardData.link;

  title.textContent = cardData.name;
  updateCardLikeState(likeButton, cardData, userId);

  if (cardData.owner._id !== userId) {
    deleteButton.remove();
  } else {
    deleteButton.addEventListener('click', () => onDelete(cardElement));
  }

  likeButton.addEventListener('click', () => onLike(likeButton));
  image.addEventListener('click', () => onImageClick());

  return cardElement;
}
