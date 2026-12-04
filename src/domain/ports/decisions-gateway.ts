export interface TextInput {
  type: 'text';
  text: string;
}

export interface ImageInput {
  type: 'image';
  base64: string;
  mimeType: 'image/jpeg' | 'image/png';
}

export type DecisionInput = TextInput | ImageInput;

export interface Question {
  instructions: string;
  options: Record<string, string>;
}

export interface Answer {
  choice: string;
  probabilities: Record<string, number>;
}

export interface DecisionsGateway {
  decide(input: DecisionInput[], questions: Record<string, Question>, cancelSignal?: AbortSignal): Promise<Record<string, Answer>>;
}
