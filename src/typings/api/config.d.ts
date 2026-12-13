declare namespace Api {
  /**
   * namespace Config
   *
   * backend api module: "systemManage/configs" / "config" (rongsoft)
   */
  namespace Config {
    type ValueType = 'string' | 'number' | 'boolean' | 'json';

    type Config = {
      id: number;
      configKey: string;
      configName: string;
      /** sensitive config shows "******" */
      configValue: string | null;
      valueType: ValueType;
      builtin: boolean;
      sensitive: boolean;
      publicFlag: boolean;
      remark: string | null;
      createBy: string;
      createTime: string;
      updateBy: string;
      updateTime: string;
    };

    type ConfigSearchParams = Common.CommonSearchParams & {
      keyword: string | null;
      valueType: ValueType | null;
      builtin: boolean | null;
    };

    type ConfigList = Common.PaginatingQueryRecord<Config>;

    type ConfigEdit = {
      configKey: string;
      configName: string;
      /** for sensitive config, empty means "not changed" */
      configValue: string;
      valueType: ValueType;
      sensitive: boolean;
      publicFlag: boolean;
      remark: string;
    };
  }
}
