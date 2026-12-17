declare namespace Api {
  /** backend api module: "systemManage/cache" (rongsoft) */
  namespace Cache {
    type Info = {
      name: string;
      title: string;
      description: string;
      /** true: in-memory of each server; false: shared in Redis */
      local: boolean;
      /** can delete one entry */
      deletable: boolean;
      /** included in "clear all" */
      inClearAll: boolean;
      /** at most 10000 */
      size: number;
    };

    type Entry = {
      key: string;
      value: string | null;
      /** seconds left, -1 = no expiry */
      ttl: number;
      /** same as database, null = not applicable */
      consistent: boolean | null;
    };

    type EntrySearchParams = Common.CommonSearchParams & {
      keyword: string | null;
    };

    type EntryList = Common.PaginatingQueryRecord<Entry>;

    type RedisKey = {
      key: string;
      type: string;
      /** seconds left, -1 = no expiry, -2 = gone */
      ttl: number;
      readOnly: boolean;
    };

    type RedisValue = {
      key: string;
      type: string;
      ttl: number;
      value: string | null;
      readOnly: boolean;
      /** sensitive, value not shown */
      hidden: boolean;
      truncated: boolean;
    };
  }
}
