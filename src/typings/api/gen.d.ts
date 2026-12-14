declare namespace Api {
  /** backend api module: "tool/gen" (rongsoft, code generator) */
  namespace Gen {
    type HtmlType = 'input' | 'textarea' | 'number' | 'select' | 'radio' | 'date' | 'datetime' | 'switch';
    type QueryType = 'EQ' | 'LIKE' | 'BETWEEN';

    type Table = {
      id: number;
      tableName: string;
      tableComment: string | null;
      className: string;
      moduleName: string;
      businessName: string;
      functionName: string;
      parentMenuId: number | null;
      menuIcon: string | null;
      dataScope: boolean;
      enableExport: boolean;
      remark: string | null;
      createTime: string;
      updateTime: string;
    };

    type Column = {
      id: number;
      tableId: number;
      columnName: string;
      columnComment: string;
      columnType: string;
      javaType: string;
      javaField: string;
      pk: boolean;
      required: boolean;
      list: boolean;
      query: boolean;
      queryType: QueryType;
      form: boolean;
      htmlType: HtmlType;
      dictCode: string | null;
      maxLength: number;
      numPrecision: number | null;
      numScale: number | null;
      sortNo: number;
    };

    type Detail = {
      table: Table;
      columns: Column[];
      hasBase: boolean;
      hasDept: boolean;
    };

    type SearchParams = Common.CommonSearchParams & { keyword: string | null };
    type TableList = Common.PaginatingQueryRecord<Table>;
    type DbTable = { tableName: string; tableComment: string | null };
    type DictOption = { code: string; name: string };
    type PreviewFile = { path: string; content: string; lang: string };
  }
}
