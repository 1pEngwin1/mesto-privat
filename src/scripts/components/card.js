const cardTemplate = document.querySelector('#card-template');

export function updateCardLikeState(cardElement, cardData, userId) {
  const button = cardElement.querySelector('.card__like-button');
  const count = button.querySelector('.card__like-count');
  const isLiked = cardData.likes.some((like) => like._id === userId);

  count.textContent = String(cardData.likes.length);
  button.setAttribute('aria-pressed', String(isLiked));
  button.setAttribute('aria-label', isLiked ? 'Убрать лайк' : 'Поставить лайк');
  button.classList.toggle('card__like-button_is-active', isLiked);
}

export function createCardElement(cardData, { userId, onLike, onDelete, onImageClick, onInfoClick }) {
  const cardElement = cardTemplate.content.firstElementChild.cloneNode(true);
  const image = cardElement.querySelector('.card__image');
  const title = cardElement.querySelector('.card__title');
  const likeButton = cardElement.querySelector('.card__like-button');
  const deleteButton = cardElement.querySelector('.card__delete-button');
  const infoButton = cardElement.querySelector('.card__info-button');
  let currentCard = cardData;

  image.alt = cardData.name;
  image.addEventListener('error', () => {
    image.classList.add('card__image_is-broken');
    image.alt = 'Изображение не загрузилось';
  }, { once: true });
  image.src = cardData.link;

  title.textContent = cardData.name;
  updateCardLikeState(cardElement, cardData, userId);

  if (cardData.owner._id !== userId) {
    deleteButton.remove();
  } else {
    deleteButton.addEventListener('click', () => onDelete(currentCard, cardElement));
  }

  likeButton.addEventListener('click', async () => {
    const updatedCard = await onLike(currentCard, cardElement);
    if (updatedCard) {
      currentCard = updatedCard;
      updateCardLikeState(cardElement, currentCard, userId);
    }
  });
  image.addEventListener('click', () => onImageClick(currentCard));
  infoButton.addEventListener('click', () => onInfoClick(currentCard));

  return cardElement;
}
