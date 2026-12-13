export { toTranslatedOptions } from './demo';

export const jobStatusRecord: Record<Api.Job.JobStatus, App.I18n.I18nKey> = {
  '1': 'page.job.statusRunning',
  '2': 'page.job.statusPaused'
};

export const jobMisfireRecord: Record<Api.Job.MisfirePolicy, App.I18n.I18nKey> = {
  '1': 'page.job.misfireFireNow',
  '2': 'page.job.misfireDoNothing'
};

export const jobLogStatusRecord: Record<Api.Job.JobLogStatus, App.I18n.I18nKey> = {
  '1': 'page.job.logSuccess',
  '2': 'page.job.logFailed',
  '3': 'page.job.logRunning'
};

export const jobTriggerTypeRecord: Record<Api.Job.TriggerType, App.I18n.I18nKey> = {
  '1': 'page.job.triggerScheduled',
  '2': 'page.job.triggerManual'
};
