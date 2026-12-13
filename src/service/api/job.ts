import { request } from '../request';

const PREFIX = '/systemManage/jobs';

/** get job page list */
export function fetchGetJobPage(params: Api.Job.JobSearchParams) {
  return request<Api.Job.JobList>({ url: PREFIX, params });
}

/** get registered job handlers */
export function fetchGetJobHandlers() {
  return request<Api.Job.Handler[]>({ url: `${PREFIX}/handlers` });
}

/** check cron expression and get next 5 fire times */
export function fetchCheckCron(cron: string) {
  return request<Api.Job.CronCheck>({ url: `${PREFIX}/cron/next`, params: { cron } });
}

export function fetchCreateJob(data: Api.Job.JobEdit) {
  return request<number>({ url: PREFIX, method: 'post', data });
}

export function fetchUpdateJob(id: number, data: Api.Job.JobEdit) {
  return request({ url: `${PREFIX}/${id}`, method: 'put', data });
}

/** pause / resume */
export function fetchUpdateJobStatus(id: number, status: Api.Job.JobStatus) {
  return request({ url: `${PREFIX}/${id}/status`, method: 'put', data: { status } });
}

export function fetchDeleteJobs(ids: number[]) {
  return request({ url: PREFIX, method: 'delete', params: { ids: ids.join(',') } });
}

/** run once now */
export function fetchRunJob(id: number) {
  return request({ url: `${PREFIX}/${id}/run`, method: 'post' });
}

export function fetchGetJobLogPage(params: Api.Job.JobLogSearchParams) {
  return request<Api.Job.JobLogList>({ url: `${PREFIX}/logs`, params });
}

/** clear all logs of a job */
export function fetchClearJobLogs(jobId: number) {
  return request<number>({ url: `${PREFIX}/logs`, method: 'delete', params: { jobId } });
}
