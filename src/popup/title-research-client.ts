import type { TitleProfileData } from '../domain/entities/title-profile';
import {
  RESEARCH_PORT_NAME,
  type ResearchStep,
  type ResearchUpdateMessage,
  type StartResearchMessage,
} from '../shared/messages';

export function runTitleResearch(pageTitle: string, onProgress: (step: ResearchStep) => void): Promise<TitleProfileData> {
  return new Promise((resolve, reject) => {
    const port = chrome.runtime.connect({ name: RESEARCH_PORT_NAME });

    port.onMessage.addListener((message: ResearchUpdateMessage) => {
      if (message.type === 'PROGRESS') {
        onProgress(message.step);
      } else if (message.type === 'RESULT') {
        port.disconnect();
        resolve(message.profile);
      } else if (message.type === 'ERROR') {
        port.disconnect();
        reject(new Error(message.message));
      }
    });

    port.onDisconnect.addListener(() => {
      reject(new Error('The research stopped. Try again.'));
    });

    const startMessage: StartResearchMessage = { type: 'START_RESEARCH', pageTitle };
    port.postMessage(startMessage);
  });
}
