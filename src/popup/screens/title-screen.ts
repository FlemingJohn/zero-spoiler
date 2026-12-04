import type { ReferenceImage, ReferenceImageRole } from '../../domain/entities/reference-image';
import { TitleProfile, type TitleProfileData } from '../../domain/entities/title-profile';
import { sendRequest } from '../../infra/messenger';
import { MAX_PROMO_IMAGES, MAX_REFERENCE_STILLS, REFERENCE_IMAGE_MAX_PIXELS } from '../../shared/constants';
import { getErrorMessage } from '../../shared/errors';
import { createId } from '../../shared/hash';
import { resizeImageToJpeg } from '../../shared/image';
import type { ResearchStep, SaveResult, TitleSearchResult } from '../../shared/messages';
import { createElement, findElement } from '../../ui/dom';
import { createIcon } from '../../ui/icon';
import type { PopupApp } from '../popup-app';
import { runTitleResearch } from '../title-research-client';

const STEP_ORDER: ResearchStep[] = ['reading', 'writing', 'checking', 'done'];

export class TitleScreen {
  app: PopupApp;
  profile: TitleProfile = TitleProfile.createEmpty();
  isEditingExistingTitle = false;
  referenceStills: ReferenceImage[] = [];
  promoImages: ReferenceImage[] = [];

  heading: HTMLElement;
  removeButton: HTMLButtonElement;
  saveButton: HTMLButtonElement;
  searchPart: HTMLElement;
  searchInput: HTMLInputElement;
  searchButton: HTMLButtonElement;
  searchResults: HTMLElement;
  progressList: HTMLElement;
  researchError: HTMLElement;
  form: HTMLElement;
  nameInput: HTMLInputElement;
  otherNamesInput: HTMLTextAreaElement;
  castInput: HTMLTextAreaElement;
  userSpoilersInput: HTMLTextAreaElement;
  leakWordsInput: HTMLTextAreaElement;
  spoilerWordsInput: HTMLTextAreaElement;
  aiSpoilerInfo: HTMLElement;
  formErrors: HTMLElement;

  constructor(app: PopupApp) {
    this.app = app;
    this.heading = findElement(document, '#title-screen-heading');
    this.removeButton = findElement<HTMLButtonElement>(document, '#remove-title-button');
    this.saveButton = findElement<HTMLButtonElement>(document, '#save-title-button');
    this.searchPart = findElement(document, '#search-part');
    this.searchInput = findElement<HTMLInputElement>(document, '#search-input');
    this.searchButton = findElement<HTMLButtonElement>(document, '#search-button');
    this.searchResults = findElement(document, '#search-results');
    this.progressList = findElement(document, '#research-progress');
    this.researchError = findElement(document, '#research-error');
    this.form = findElement(document, '#title-form');
    this.nameInput = findElement<HTMLInputElement>(document, '#name-input');
    this.otherNamesInput = findElement<HTMLTextAreaElement>(document, '#other-names-input');
    this.castInput = findElement<HTMLTextAreaElement>(document, '#cast-input');
    this.userSpoilersInput = findElement<HTMLTextAreaElement>(document, '#user-spoilers-input');
    this.leakWordsInput = findElement<HTMLTextAreaElement>(document, '#leak-words-input');
    this.spoilerWordsInput = findElement<HTMLTextAreaElement>(document, '#spoiler-words-input');
    this.aiSpoilerInfo = findElement(document, '#ai-spoiler-info');
    this.formErrors = findElement(document, '#title-errors');

    findElement(document, '#back-button').addEventListener('click', () => void this.app.openHome());
    findElement(document, '#fill-by-hand-button').addEventListener('click', () => this.showForm(TitleProfile.createEmpty()));
    this.searchButton.addEventListener('click', () => void this.searchTitles());
    this.searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        void this.searchTitles();
      }
    });
    this.saveButton.addEventListener('click', () => void this.saveTitle());
    this.removeButton.addEventListener('click', () => void this.removeTitle());
  }

  async open(titleId: string | null): Promise<void> {
    this.resetScreen();
    if (titleId === null) {
      this.isEditingExistingTitle = false;
      this.heading.textContent = 'New title';
      this.removeButton.hidden = true;
      this.searchPart.hidden = false;
      this.searchInput.focus();
      return;
    }

    const profileData = await sendRequest<TitleProfileData | null>({ type: 'GET_TITLE', titleId });
    if (!profileData) {
      await this.app.openHome();
      return;
    }
    this.isEditingExistingTitle = true;
    this.heading.textContent = profileData.name;
    this.removeButton.hidden = false;
    this.searchPart.hidden = true;
    this.showForm(new TitleProfile(profileData));
  }

  resetScreen(): void {
    this.searchInput.value = '';
    this.searchResults.hidden = true;
    this.searchResults.replaceChildren();
    this.progressList.hidden = true;
    this.researchError.hidden = true;
    this.form.hidden = true;
    this.formErrors.hidden = true;
    this.saveButton.disabled = true;
    this.searchButton.disabled = false;
  }

  async searchTitles(): Promise<void> {
    const query = this.searchInput.value.trim();
    if (query.length < 2) {
      return;
    }
    this.researchError.hidden = true;
    this.searchButton.disabled = true;
    try {
      const results = await sendRequest<TitleSearchResult[]>({ type: 'SEARCH_TITLES', query });
      this.showSearchResults(results);
    } catch (error) {
      this.showResearchError(getErrorMessage(error));
    } finally {
      this.searchButton.disabled = false;
    }
  }

  showSearchResults(results: TitleSearchResult[]): void {
    if (results.length === 0) {
      this.showResearchError('Nothing found on Wikipedia. Try another spelling, or fill in by hand.');
      return;
    }
    const rows: HTMLElement[] = [];
    for (const result of results) {
      const button = createElement('button', { className: 'list-row-button', onClick: () => void this.researchTitle(result.pageTitle) }, [
        createIcon('clapper', 20),
        createElement('span', { className: 'list-row-text' }, [
          createElement('b', { text: result.pageTitle }),
          createElement('span', { className: 'list-row-detail', text: result.description }),
        ]),
        createIcon('chevron-right', 18, 'color-secondary'),
      ]);
      rows.push(createElement('li', {}, [button]));
    }
    this.searchResults.replaceChildren(...rows);
    this.searchResults.hidden = false;
  }

  async researchTitle(pageTitle: string): Promise<void> {
    this.searchResults.hidden = true;
    this.researchError.hidden = true;
    this.progressList.hidden = false;
    this.searchButton.disabled = true;
    this.showProgress('reading');

    try {
      const profileData = await runTitleResearch(pageTitle, (step) => this.showProgress(step));
      this.progressList.hidden = true;
      this.heading.textContent = profileData.name;
      this.showForm(new TitleProfile(profileData));
    } catch (error) {
      this.progressList.hidden = true;
      this.showResearchError(getErrorMessage(error));
    } finally {
      this.searchButton.disabled = false;
    }
  }

  showProgress(currentStep: ResearchStep): void {
    const currentIndex = STEP_ORDER.indexOf(currentStep);
    this.progressList.querySelectorAll<HTMLElement>('li').forEach((stepItem) => {
      const stepIndex = STEP_ORDER.indexOf(stepItem.dataset.step as ResearchStep);
      if (stepIndex < currentIndex) {
        stepItem.dataset.status = 'done';
      } else if (stepIndex === currentIndex) {
        stepItem.dataset.status = 'active';
      } else {
        stepItem.dataset.status = 'waiting';
      }
    });
  }

  showResearchError(message: string): void {
    this.researchError.textContent = message;
    this.researchError.hidden = false;
  }

  showForm(profile: TitleProfile): void {
    this.profile = profile;
    const data = profile.data;

    this.nameInput.value = data.name;
    this.otherNamesInput.value = [...data.otherNames, ...data.hashtags].join(', ');
    this.castInput.value = data.cast.join('\n');
    this.userSpoilersInput.value = data.userSpoilers.join('\n');
    this.leakWordsInput.value = data.leakPhrases.join(', ');
    this.spoilerWordsInput.value = data.spoilerPhrases.join(', ');
    this.aiSpoilerInfo.textContent = describeAiSpoilers(data.aiSpoilers.length);
    this.referenceStills = [...data.referenceStills];
    this.promoImages = [...data.promoImages];
    this.renderImages();

    this.form.hidden = false;
    this.form.classList.add('fade-in');
    this.saveButton.disabled = false;
  }

  readForm(): TitleProfile {
    const otherNames: string[] = [];
    const hashtags: string[] = [];
    for (const item of splitList(this.otherNamesInput.value, ',')) {
      if (item.startsWith('#')) {
        hashtags.push(item);
      } else {
        otherNames.push(item);
      }
    }

    return this.profile.copyWith({
      name: this.nameInput.value.trim(),
      otherNames,
      hashtags,
      cast: splitList(this.castInput.value, '\n'),
      userSpoilers: splitList(this.userSpoilersInput.value, '\n'),
      leakPhrases: splitList(this.leakWordsInput.value, ','),
      spoilerPhrases: splitList(this.spoilerWordsInput.value, ','),
      referenceStills: this.referenceStills,
      promoImages: this.promoImages,
    });
  }

  async saveTitle(): Promise<void> {
    const profile = this.readForm();
    this.saveButton.disabled = true;
    try {
      const result = await sendRequest<SaveResult>({ type: 'SAVE_TITLE', profile: profile.toData() });
      if (!result.success) {
        this.formErrors.textContent = result.errors.join(' ');
        this.formErrors.hidden = false;
        return;
      }
      this.app.showToast('Title saved');
      await this.app.openHome();
    } catch (error) {
      this.formErrors.textContent = getErrorMessage(error);
      this.formErrors.hidden = false;
    } finally {
      this.saveButton.disabled = false;
    }
  }

  async removeTitle(): Promise<void> {
    if (!this.isEditingExistingTitle) {
      return;
    }
    await sendRequest({ type: 'REMOVE_TITLE', titleId: this.profile.id });
    this.app.showToast('Title removed');
    await this.app.openHome();
  }

  renderImages(): void {
    this.renderImageList('still', this.referenceStills, MAX_REFERENCE_STILLS, findElement(document, '#stills-list'));
    this.renderImageList('promo', this.promoImages, MAX_PROMO_IMAGES, findElement(document, '#promos-list'));
  }

  renderImageList(role: ReferenceImageRole, images: ReferenceImage[], maxImages: number, container: HTMLElement): void {
    const items: HTMLElement[] = [];
    for (const image of images) {
      const preview = createElement('img', { attributes: { src: 'data:image/jpeg;base64,' + image.base64, alt: image.label } });
      const removeButton = createElement('button', {
        className: 'thumbnail-remove',
        attributes: { 'aria-label': 'Remove ' + image.label },
        onClick: () => this.removeImage(role, image.id),
      }, [createIcon('trash', 16)]);
      items.push(createElement('div', { className: 'thumbnail' }, [preview, removeButton]));
    }

    if (images.length < maxImages) {
      const fileInput = createElement('input', { attributes: { type: 'file', accept: 'image/*' } });
      fileInput.addEventListener('change', () => {
        const file = fileInput.files ? fileInput.files[0] : undefined;
        if (file) {
          void this.addImage(role, file);
        }
      });
      items.push(createElement('label', { className: 'thumbnail thumbnail-add' }, [createIcon('plus', 18), 'Add', fileInput]));
    }
    container.replaceChildren(...items);
  }

  async addImage(role: ReferenceImageRole, file: File): Promise<void> {
    const resized = await resizeImageToJpeg(file, REFERENCE_IMAGE_MAX_PIXELS);
    const image: ReferenceImage = {
      id: createId('image'),
      role,
      base64: resized.base64,
      label: file.name.replace(/\.[^.]+$/, ''),
    };
    if (role === 'still') {
      this.referenceStills.push(image);
    } else {
      this.promoImages.push(image);
    }
    this.renderImages();
  }

  removeImage(role: ReferenceImageRole, imageId: string): void {
    if (role === 'still') {
      this.referenceStills = this.referenceStills.filter((image) => image.id !== imageId);
    } else {
      this.promoImages = this.promoImages.filter((image) => image.id !== imageId);
    }
    this.renderImages();
  }
}

function splitList(text: string, separator: string): string[] {
  const items: string[] = [];
  for (const part of text.split(separator)) {
    const item = part.trim();
    if (item !== '') {
      items.push(item);
    }
  }
  return items;
}

function describeAiSpoilers(count: number): string {
  if (count === 0) {
    return 'No secret spoilers known yet. Plot reveals are still caught.';
  }
  if (count === 1) {
    return '1 spoiler added by AI · hidden from you';
  }
  return count + ' spoilers added by AI · hidden from you';
}
