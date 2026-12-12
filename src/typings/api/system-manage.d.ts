declare namespace Api {
  /**
   * namespace SystemManage
   *
   * backend api module: "systemManage" (rongsoft)
   */
  namespace SystemManage {
    type CommonSearchParams = Common.CommonSearchParams;
    type EnableStatus = Common.EnableStatus;

    /** user gender: "1" male, "2" female */
    type UserGender = '1' | '2';

    type User = Common.CommonRecord<{
      userName: string;
      nickName: string | null;
      userGender: UserGender | null;
      userPhone: string | null;
      userEmail: string | null;
      roleIds: number[];
      roleCodes: string[];
    }>;

    type UserSearchParams = CommonSearchParams & {
      userName?: string | null;
      nickName?: string | null;
      userPhone?: string | null;
      status?: EnableStatus | null;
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
    };

    type Role = Common.CommonRecord<{
      roleName: string;
      roleCode: string;
      roleDesc: string | null;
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
