import { $t } from '@/locales';

/** record -> naive select options (label translated at call time, call it inside computed for i18n switch) */
export function toTranslatedOptions<T extends string>(record: Record<T, App.I18n.I18nKey>) {
  return (Object.keys(record) as T[]).map(value => ({ value, label: $t(record[value]) }));
}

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
