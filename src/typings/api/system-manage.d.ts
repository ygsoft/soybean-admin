declare namespace Api {
  /**
   * namespace SystemManage
   *
   * backend api module: "systemManage" (rongsoft)
   */
  namespace SystemManage {
    type CommonSearchParams = Common.CommonSearchParams;
    type EnableStatus = Common.EnableStatus;

    /** user gender, dict: user_gender */
    type UserGender = string;

    type User = Common.CommonRecord<{
      userName: string;
      nickName: string | null;
      userGender: UserGender | null;
      userPhone: string | null;
      userEmail: string | null;
      roleIds: number[];
      roleCodes: string[];
      deptId: number | null;
      deptName: string | null;
      postIds: number[];
      /** locked by too many wrong passwords */
      locked: boolean;
    }>;

    type UserSearchParams = CommonSearchParams & {
      userName?: string | null;
      nickName?: string | null;
      userPhone?: string | null;
      status?: EnableStatus | null;
      /** includes sub departments */
      deptId?: number | null;
    };

    type UserList = Common.PaginatingQueryRecord<User>;

    type UserEdit = {
      userName: string;
      /** only used when creating */
      password?: string;
      nickName: string;
      userGender: UserGender | null;
      userPhone: string;
      userEmail: string;
      status: EnableStatus;
      roleIds: number[];
      deptId: number | null;
      postIds: number[];
    };

    type Dept = Common.CommonRecord<{
      parentId: number;
      ancestors: string;
      deptName: string;
      orderNum: number;
      leader: string | null;
      phone: string | null;
      email: string | null;
      children?: Dept[];
    }>;

    type DeptSearchParams = {
      deptName?: string | null;
      status?: EnableStatus | null;
    };

    type DeptEdit = {
      /** 0 means root */
      parentId: number;
      deptName: string;
      orderNum: number;
      leader: string;
      phone: string;
      email: string;
      status: EnableStatus;
    };

    type Post = Common.CommonRecord<{
      postCode: string;
      postName: string;
      orderNum: number;
      remark: string | null;
    }>;

    type PostSearchParams = CommonSearchParams & {
      postCode?: string | null;
      postName?: string | null;
      status?: EnableStatus | null;
    };

    type PostList = Common.PaginatingQueryRecord<Post>;

    type PostEdit = {
      postCode: string;
      postName: string;
      orderNum: number;
      status: EnableStatus;
      remark: string;
    };

    /** dict data_scope: "1" all, "2" custom depts, "3" own dept, "4" own dept and children, "5" self only */
    type DataScopeType = '1' | '2' | '3' | '4' | '5';

    type RoleDataScope = {
      dataScope: DataScopeType;
      /** only when dataScope is "2", sub departments are not included automatically */
      deptIds: number[];
    };

    type Role = Common.CommonRecord<{
      roleName: string;
      roleCode: string;
      roleDesc: string | null;
      dataScope: DataScopeType | null;
    }>;

    type RoleSearchParams = CommonSearchParams & {
      roleName?: string | null;
      roleCode?: string | null;
      status?: EnableStatus | null;
    };

    type RoleList = Common.PaginatingQueryRecord<Role>;

    type RoleEdit = {
      roleName: string;
      roleCode: string;
      roleDesc: string;
      status: EnableStatus;
    };

    /** menu type: "1" directory, "2" menu, "3" button */
    type MenuType = '1' | '2' | '3';

    /** icon type: "1" iconify, "2" local */
    type IconType = '1' | '2';

    type MenuEdit = {
      parentId: number;
      menuType: MenuType;
      menuName: string;
      routeName: string | null;
      routePath: string | null;
      component: string | null;
      buttonCode: string | null;
      i18nKey: string | null;
      icon: string | null;
      iconType: IconType;
      orderNum: number | null;
      keepAlive: boolean;
      constant: boolean;
      hideInMenu: boolean;
      activeMenu: string | null;
      multiTab: boolean;
      fixedIndexInTab: number | null;
      href: string | null;
      queryParams: string | null;
      props: boolean;
      status: EnableStatus;
    };

    type Menu = Common.CommonRecord<MenuEdit & { children?: Menu[] }>;
  }
}
