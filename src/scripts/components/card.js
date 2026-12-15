export function createCardElement(cardData, { userId, onLike, onDelete, onImageClick, onInfoClick }) {
  const template = document.querySelector('#card-template');
  const cardElement = template.content.firstElementChild.cloneNode(true);
  const image = cardElement.querySelector('.card__image');
  const title = cardElement.querySelector('.card__title');
  const likeButton = cardElement.querySelector('.card__like-button');
  const deleteButton = cardElement.querySelector('.card__delete-button');
  const infoButton = cardElement.querySelector('.card__info-button');
  const likes = Array.isArray(cardData.likes) ? cardData.likes : [];
  const isLiked = likes.some((like) => like._id === userId);
  const isOwner = Boolean(userId && cardData.owner?._id === userId);

  image.src = cardData.link;
  image.alt = cardData.name ? `Фотография: ${cardData.name}` : 'Фотография места';
  image.addEventListener('error', () => {
    image.classList.add('card__image_is-broken');
    image.alt = 'Изображение не загрузилось';
  }, { once: true });

  title.textContent = cardData.name || 'Без названия';
  likeButton.querySelector('.card__like-count').textContent = String(likes.length);
  likeButton.setAttribute('aria-pressed', String(isLiked));
  likeButton.setAttribute('aria-label', isLiked ? 'Убрать лайк' : 'Поставить лайк');
  likeButton.classList.toggle('card__like-button_is-active', isLiked);

  if (!isOwner) {
    deleteButton.remove();
  } else {
    deleteButton.addEventListener('click', () => onDelete(cardData, cardElement));
  }

  likeButton.addEventListener('click', () => onLike(cardData, cardElement));
  image.addEventListener('click', () => onImageClick(cardData));
  infoButton.addEventListener('click', () => onInfoClick(cardData));

  return cardElement;
}
