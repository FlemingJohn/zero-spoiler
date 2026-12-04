export const CONTENT_TYPES = ['leaked_footage', 'piracy_link', 'spoiler', 'official_promo', 'discussion', 'unrelated'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];
export const NOT_ABOUT_ANY_TITLE = 'none';
export const REVEALS_PLOT = 'reveals_plot';
export const NO_PLOT_REVEAL = 'no_plot_reveal';

export interface ChosenOption {
  choice: string;
  probability: number;
}

export interface AiAnswersData {
  title: ChosenOption;
  contentType: ChosenOption;
  plotReveal: ChosenOption;
}

export class AiAnswers {
  data: AiAnswersData;

  constructor(data: AiAnswersData) {
    this.data = data;
  }

  isAboutProtectedTitle(): boolean {
    return this.data.title.choice !== NOT_ABOUT_ANY_TITLE;
  }

  chosenTitleId(): string {
    return this.data.title.choice;
  }

  isLeak(): boolean {
    const contentType = this.data.contentType.choice;
    return contentType === 'leaked_footage' || contentType === 'piracy_link';
  }

  isSpoiler(): boolean {
    return this.data.contentType.choice === 'spoiler' || this.data.plotReveal.choice === REVEALS_PLOT;
  }
}
