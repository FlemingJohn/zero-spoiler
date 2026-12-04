import { sendRequest } from '../../infra/messenger';
import type { SaveResult } from '../../shared/messages';
import { getErrorMessage } from '../../shared/errors';
import { findElement } from '../../ui/dom';
import type { PopupApp } from '../popup-app';

export class WelcomeScreen {
  app: PopupApp;
  keyInput: HTMLInputElement;
  keyMessage: HTMLElement;
  startButton: HTMLButtonElement;

  constructor(app: PopupApp) {
    this.app = app;
    this.keyInput = findElement<HTMLInputElement>(document, '#api-key-input');
    this.keyMessage = findElement(document, '#api-key-message');
    this.startButton = findElement<HTMLButtonElement>(document, '#start-button');

    this.startButton.addEventListener('click', () => void this.saveKey());
    this.keyInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        void this.saveKey();
      }
    });
  }

  async saveKey(): Promise<void> {
    const apiKey = this.keyInput.value.trim();
    if (apiKey === '') {
      this.showMessage('Paste your key first.', true);
      return;
    }

    this.startButton.disabled = true;
    this.startButton.textContent = 'Checking key…';
    try {
      const result = await sendRequest<SaveResult>({ type: 'SAVE_API_KEY', apiKey });
      if (result.success) {
        this.keyInput.value = '';
        this.showMessage('Stored only in this browser.', false);
        await this.app.openHome();
      } else {
        this.showMessage(result.errors.join(' '), true);
      }
    } catch (error) {
      this.showMessage(getErrorMessage(error), true);
    } finally {
      this.startButton.disabled = false;
      this.startButton.textContent = 'Start';
    }
  }

  showMessage(text: string, isError: boolean): void {
    this.keyMessage.textContent = text;
    this.keyMessage.className = isError ? 'field-error' : 'field-hint';
  }
}
