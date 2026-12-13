declare namespace Api {
  /**
   * namespace Job
   *
   * backend api module: "systemManage/jobs" (rongsoft)
   */
  namespace Job {
    /** "1" running, "2" paused */
    type JobStatus = '1' | '2';
    /** "1" fire once now, "2" do nothing */
    type MisfirePolicy = '1' | '2';
    /** "1" success, "2" failed, "3" running */
    type JobLogStatus = '1' | '2' | '3';
    /** "1" scheduled, "2" manual */
    type TriggerType = '1' | '2';

    type Job = {
      id: number;
      jobName: string;
      handlerName: string;
      jobParams: string | null;
      cronExpression: string;
      misfirePolicy: MisfirePolicy;
      concurrent: boolean;
      status: JobStatus;
      alertEmails: string | null;
      remark: string | null;
      createBy: string;
      createTime: string;
      updateBy: string;
      updateTime: string;
      nextFireTime: string | null;
    };

    type JobSearchParams = Common.CommonSearchParams & {
      jobName: string | null;
      handlerName: string | null;
      status: JobStatus | null;
    };

    type JobList = Common.PaginatingQueryRecord<Job>;

    type JobEdit = {
      jobName: string;
      handlerName: string | null;
      jobParams: string;
      cronExpression: string;
      misfirePolicy: MisfirePolicy;
      concurrent: boolean;
      status: JobStatus;
      alertEmails: string;
      remark: string;
    };

    type Handler = {
      name: string;
      desc: string;
    };

    type CronCheck = {
      valid: boolean;
      message: string | null;
      nextTimes: string[];
    };

    type JobLog = {
      id: number;
      jobId: number;
      jobName: string;
      handlerName: string;
      jobParams: string | null;
      triggerType: TriggerType;
      status: JobLogStatus;
      resultMsg: string | null;
      errorMsg: string | null;
      startTime: string;
      endTime: string | null;
      durationMs: number | null;
      serverName: string | null;
    };

    type JobLogSearchParams = Common.CommonSearchParams & {
      jobId: number | null;
      status: JobLogStatus | null;
      /** yyyy-MM-dd */
      startDate: string | null;
      /** yyyy-MM-dd */
      endDate: string | null;
    };

    type JobLogList = Common.PaginatingQueryRecord<JobLog>;
  }
}
