import { getErrorMessage } from '../shared/errors';
import type { ExtensionRequest, ExtensionResponse } from '../shared/messages';

export async function sendRequest<ResponseValue>(request: ExtensionRequest): Promise<ResponseValue> {
  const response = (await chrome.runtime.sendMessage(request)) as ExtensionResponse | undefined;
  if (!response) {
    throw new Error('No reply from the extension.');
  }
  if (!response.success) {
    throw new Error(response.error ?? 'Something went wrong.');
  }
  return response.value as ResponseValue;
}

export function listenForRequests(handleRequest: (request: ExtensionRequest) => Promise<unknown>): void {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const request = message as ExtensionRequest;
    handleRequest(request)
      .then((value) => {
        const response: ExtensionResponse = { success: true, value };
        sendResponse(response);
      })
      .catch((error: unknown) => {
        const response: ExtensionResponse = { success: false, error: getErrorMessage(error) };
        sendResponse(response);
      });
    return true;
  });
}
