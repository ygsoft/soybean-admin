declare namespace Api {
  /**
   * namespace Dict
   *
   * backend api module: "dict" / "systemManage/dicts" (rongsoft)
   */
  namespace Dict {
    /** tag color of dict item */
    type TagType = 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';

    /** dict item for display (only enabled items) */
    type DictItem = {
      value: string;
      labelZh: string;
      labelEn: string | null;
      tagType: TagType | null;
      defaultFlag: boolean;
    };

    type DictType = Common.CommonRecord<{
      dictCode: string;
      dictName: string;
      builtin: boolean;
      remark: string | null;
    }>;

    type DictTypeSearchParams = Common.CommonSearchParams & {
      keyword: string | null;
      status: Common.EnableStatus | null;
    };

    type DictTypeList = Common.PaginatingQueryRecord<DictType>;

    type DictTypeEdit = {
      dictCode: string;
      dictName: string;
      status: Common.EnableStatus;
      remark: string;
    };

    type DictData = Common.CommonRecord<{
      dictCode: string;
      dictValue: string;
      labelZh: string;
      labelEn: string | null;
      tagType: TagType;
      orderNum: number;
      defaultFlag: boolean;
      remark: string | null;
    }>;

    type DictDataSearchParams = Common.CommonSearchParams & {
      dictCode: string;
      keyword: string | null;
      status: Common.EnableStatus | null;
    };

    type DictDataList = Common.PaginatingQueryRecord<DictData>;

    type DictDataEdit = {
      dictCode: string;
      dictValue: string;
      labelZh: string;
      labelEn: string;
      tagType: TagType;
      orderNum: number;
      status: Common.EnableStatus;
      defaultFlag: boolean;
      remark: string;
    };
  }
}
