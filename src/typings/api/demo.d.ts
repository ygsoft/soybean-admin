declare namespace Api {
  /**
   * namespace Demo
   *
   * backend api module: "demo" (rongsoft)
   */
  namespace Demo {
    /** product category, dict: product_category */
    type ProductCategory = string;

    /** product status, dict: product_status */
    type ProductStatus = string;

    type Product = {
      id: number;
      productName: string;
      category: ProductCategory;
      price: number;
      stock: number;
      status: ProductStatus;
      remark: string | null;
      deptId: number | null;
      deptName: string | null;
      createBy: string;
      createTime: string;
      updateBy: string;
      updateTime: string;
    };

    type ProductSearchParams = Common.CommonSearchParams & {
      productName: string | null;
      category: ProductCategory | null;
      status: ProductStatus | null;
      minPrice: number | null;
      maxPrice: number | null;
      remark: string | null;
      /** yyyy-MM-dd */
      createTimeStart: string | null;
      /** yyyy-MM-dd */
      createTimeEnd: string | null;
    };

    type ProductList = Common.PaginatingQueryRecord<Product>;

    type ProductEdit = {
      productName: string;
      category: ProductCategory | null;
      price: number | null;
      stock: number | null;
      status: ProductStatus;
      remark: string;
    };
  }
}
