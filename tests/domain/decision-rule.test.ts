import { describe, expect, it } from 'vitest';
import type { Answer } from '../../src/domain/ports/decisions-gateway';
import { LeaksAndSpoilersRule } from '../../src/domain/rules/decision-rule';
import { buildPostQuestions, readPostAnswers } from '../../src/domain/services/post-questions';
import { createFalconTitle } from '../helpers';

function answer(choice: string, probability: number): Answer {
  return { choice, probabilities: { [choice]: probability } };
}

function answersFor(titleChoice: string, contentTypeChoice: string, plotRevealChoice: string): Record<string, Answer> {
  return {
    which_title: answer(titleChoice, 0.95),
    content_type: answer(contentTypeChoice, 0.9),
    plot_reveal: answer(plotRevealChoice, 0.86),
  };
}

describe('LeaksAndSpoilersRule', () => {
  const titles = [createFalconTitle()];
  const rule = new LeaksAndSpoilersRule();

  it('hides leaked footage of a protected title', () => {
    const verdict = rule.decide('post1', readPostAnswers(answersFor('title_falcon', 'leaked_footage', 'no_plot_reveal')), titles);
    expect(verdict.shouldHide()).toBe(true);
    expect(verdict.data.reason).toBe('leaked_footage');
    expect(verdict.describe()).toBe('Leaked footage · Project Falcon · 90% sure');
  });

  it('hides download links', () => {
    const verdict = rule.decide('post2', readPostAnswers(answersFor('title_falcon', 'piracy_link', 'no_plot_reveal')), titles);
    expect(verdict.data.reason).toBe('piracy_link');
  });

  it('hides a post the AI says reveals the plot, even when it calls it discussion', () => {
    const verdict = rule.decide('post3', readPostAnswers(answersFor('title_falcon', 'discussion', 'reveals_plot')), titles);
    expect(verdict.data.reason).toBe('spoiler');
  });

  it('shows hype about the title', () => {
    const verdict = rule.decide('post4', readPostAnswers(answersFor('title_falcon', 'discussion', 'no_plot_reveal')), titles);
    expect(verdict.shouldHide()).toBe(false);
  });

  it('shows leaks of other films', () => {
    const verdict = rule.decide('post5', readPostAnswers(answersFor('none', 'leaked_footage', 'no_plot_reveal')), titles);
    expect(verdict.shouldHide()).toBe(false);
  });

  it('refuses a title the user does not protect', () => {
    expect(() => rule.decide('post6', readPostAnswers(answersFor('title_unknown', 'spoiler', 'reveals_plot')), titles)).toThrow('not protected');
  });
});

describe('buildPostQuestions', () => {
  it('offers every protected title plus none', () => {
    const questions = buildPostQuestions([createFalconTitle()]);
    expect(Object.keys(questions['which_title']?.options ?? {})).toEqual(['title_falcon', 'none']);
  });

  it('asks the plot question as a yes or no choice', () => {
    const questions = buildPostQuestions([createFalconTitle()]);
    expect(Object.keys(questions['plot_reveal']?.options ?? {})).toEqual(['reveals_plot', 'no_plot_reveal']);
  });
});

describe('readPostAnswers', () => {
  it('rejects an answer with a missing question', () => {
    expect(() => readPostAnswers({ plot_reveal: answer('no_plot_reveal', 0.8) })).toThrow('which_title');
  });

  it('rejects a choice without a probability', () => {
    const answers = answersFor('title_falcon', 'spoiler', 'reveals_plot');
    answers['content_type'] = { choice: 'spoiler', probabilities: {} };
    expect(() => readPostAnswers(answers)).toThrow('content_type');
  });
});
