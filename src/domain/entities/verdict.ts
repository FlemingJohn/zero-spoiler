export type HideReason = 'leaked_footage' | 'piracy_link' | 'spoiler';
export type VerdictAction = 'hide' | 'show' | 'failed';
export type VerdictSource = 'cache' | 'filter' | 'ai' | 'user' | 'error';

export interface VerdictData {
  postKey: string;
  action: VerdictAction;
  reason: HideReason | null;
  titleId: string | null;
  titleName: string | null;
  confidence: number | null;
  failureMessage: string | null;
  source: VerdictSource;
  decidedAt: number;
}

export interface TitleReference {
  id: string;
  name: string;
}

const REASON_LABELS: Record<HideReason, string> = {
  leaked_footage: 'Leaked footage',
  piracy_link: 'Download link',
  spoiler: 'Spoiler',
};

export class Verdict {
  data: VerdictData;

  constructor(data: VerdictData) {
    this.data = data;
  }

  static hide(postKey: string, reason: HideReason, title: TitleReference | null, confidence: number): Verdict {
    return new Verdict({
      postKey,
      action: 'hide',
      reason,
      titleId: title ? title.id : null,
      titleName: title ? title.name : null,
      confidence,
      failureMessage: null,
      source: 'ai',
      decidedAt: Date.now(),
    });
  }

  static show(postKey: string, source: VerdictSource): Verdict {
    return new Verdict({
      postKey,
      action: 'show',
      reason: null,
      titleId: null,
      titleName: null,
      confidence: null,
      failureMessage: null,
      source,
      decidedAt: Date.now(),
    });
  }

  static failed(postKey: string, failureMessage: string): Verdict {
    return new Verdict({
      postKey,
      action: 'failed',
      reason: null,
      titleId: null,
      titleName: null,
      confidence: null,
      failureMessage,
      source: 'error',
      decidedAt: Date.now(),
    });
  }

  get postKey(): string {
    return this.data.postKey;
  }

  shouldHide(): boolean {
    return this.data.action === 'hide';
  }

  hasFailed(): boolean {
    return this.data.action === 'failed';
  }

  isOlderThan(milliseconds: number): boolean {
    return Date.now() - this.data.decidedAt > milliseconds;
  }

  describe(): string {
    if (this.data.action === 'failed') {
      return this.data.failureMessage ?? '';
    }
    if (this.data.action === 'show' || this.data.reason === null) {
      return 'Checked';
    }
    const parts = [REASON_LABELS[this.data.reason]];
    if (this.data.titleName) {
      parts.push(this.data.titleName);
    }
    if (this.data.confidence !== null) {
      parts.push(Math.round(this.data.confidence * 100) + '% sure');
    }
    return parts.join(' · ');
  }

  withSource(source: VerdictSource): Verdict {
    return new Verdict({ ...this.data, source });
  }

  toData(): VerdictData {
    return { ...this.data };
  }
}

export function getReasonLabel(reason: HideReason): string {
  return REASON_LABELS[reason];
}
