declare namespace Api {
  /** backend api module: "systemManage/monitor" (rongsoft); -1 means unavailable */
  namespace Monitor {
    type Disk = { path: string; total: number; used: number };
    type Server = {
      hostName: string;
      ip: string;
      osName: string;
      osArch: string;
      cpuCores: number;
      cpuUsage: number;
      systemLoad: number;
      memTotal: number;
      memUsed: number;
      disks: Disk[];
    };
    type Gc = { name: string; count: number; timeMs: number };
    type Jvm = {
      name: string;
      version: string;
      vendor: string;
      startTime: string;
      uptimeMs: number;
      processCpuUsage: number;
      heapUsed: number;
      heapCommitted: number;
      heapMax: number;
      nonHeapUsed: number;
      nonHeapCommitted: number;
      threadCount: number;
      peakThreadCount: number;
      daemonThreadCount: number;
      gcs: Gc[];
      inputArgs: string;
    };
    type Pool = {
      name: string;
      type: string;
      active: number;
      idle: number;
      total: number;
      max: number;
      waiting: number;
    };
    type Redis = { enabled: boolean; error: string | null; info: Record<string, string>; dbSize: number };
    type Info = { server: Server; jvm: Jvm; pools: Pool[]; redis: Redis };
  }
}
