import { CancelledError } from '../shared/errors';

interface QueuedJob {
  task: (cancelSignal: AbortSignal) => Promise<unknown>;
  priority: number;
  cancelSignal: AbortSignal;
  onDone: (value: unknown) => void;
  onFail: (error: unknown) => void;
}

export class RequestQueue {
  maxRunningJobs: number;
  waitingJobs: QueuedJob[] = [];
  runningJobCount = 0;

  constructor(maxRunningJobs: number) {
    this.maxRunningJobs = maxRunningJobs;
  }

  addJob<Result>(task: (cancelSignal: AbortSignal) => Promise<Result>, priority: number, cancelSignal: AbortSignal): Promise<Result> {
    if (cancelSignal.aborted) {
      return Promise.reject(new CancelledError());
    }

    return new Promise<Result>((resolve, reject) => {
      const job: QueuedJob = {
        task,
        priority,
        cancelSignal,
        onDone: (value) => resolve(value as Result),
        onFail: reject,
      };

      cancelSignal.addEventListener('abort', () => this.removeWaitingJob(job), { once: true });

      this.waitingJobs.push(job);
      this.waitingJobs.sort((first, second) => first.priority - second.priority);
      this.startNextJobs();
    });
  }

  removeWaitingJob(job: QueuedJob): void {
    const position = this.waitingJobs.indexOf(job);
    if (position >= 0) {
      this.waitingJobs.splice(position, 1);
      job.onFail(new CancelledError());
    }
  }

  startNextJobs(): void {
    while (this.runningJobCount < this.maxRunningJobs && this.waitingJobs.length > 0) {
      const job = this.waitingJobs.shift();
      if (!job) {
        return;
      }
      this.runningJobCount = this.runningJobCount + 1;
      job
        .task(job.cancelSignal)
        .then(job.onDone, job.onFail)
        .finally(() => {
          this.runningJobCount = this.runningJobCount - 1;
          this.startNextJobs();
        });
    }
  }
}
