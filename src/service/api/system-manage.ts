import { request } from '../request';

const PREFIX = '/systemManage';

// ---------------- user ----------------

/** get user page list */
export function fetchGetUserPage(params: Api.SystemManage.UserSearchParams) {
  return request<Api.SystemManage.UserList>({ url: `${PREFIX}/users`, params });
}

export function fetchCreateUser(data: Api.SystemManage.UserEdit) {
  return request<number>({ url: `${PREFIX}/users`, method: 'post', data });
}

export function fetchUpdateUser(id: number, data: Api.SystemManage.UserEdit) {
  return request({ url: `${PREFIX}/users/${id}`, method: 'put', data });
}

export function fetchDeleteUsers(ids: number[]) {
  return request({ url: `${PREFIX}/users`, method: 'delete', params: { ids: ids.join(',') } });
}

export function fetchResetUserPassword(id: number, password: string) {
  return request({ url: `${PREFIX}/users/${id}/password`, method: 'put', data: { password } });
}

// ---------------- role ----------------

export function fetchGetRolePage(params: Api.SystemManage.RoleSearchParams) {
  return request<Api.SystemManage.RoleList>({ url: `${PREFIX}/roles`, params });
}

/** get all enabled roles */
export function fetchGetAllRoles() {
  return request<Api.SystemManage.Role[]>({ url: `${PREFIX}/roles/all` });
}

export function fetchCreateRole(data: Api.SystemManage.RoleEdit) {
  return request<number>({ url: `${PREFIX}/roles`, method: 'post', data });
}

export function fetchUpdateRole(id: number, data: Api.SystemManage.RoleEdit) {
  return request({ url: `${PREFIX}/roles/${id}`, method: 'put', data });
}

export function fetchDeleteRoles(ids: number[]) {
  return request({ url: `${PREFIX}/roles`, method: 'delete', params: { ids: ids.join(',') } });
}

export function fetchGetRoleMenuIds(id: number) {
  return request<number[]>({ url: `${PREFIX}/roles/${id}/menus` });
}

export function fetchUpdateRoleMenus(id: number, menuIds: number[]) {
  return request({ url: `${PREFIX}/roles/${id}/menus`, method: 'put', data: { menuIds } });
}

// ---------------- menu ----------------

/** get full menu tree (including buttons) */
export function fetchGetMenuTree() {
  return request<Api.SystemManage.Menu[]>({ url: `${PREFIX}/menus/tree` });
}

export function fetchCreateMenu(data: Api.SystemManage.MenuEdit) {
  return request<number>({ url: `${PREFIX}/menus`, method: 'post', data });
}

export function fetchUpdateMenu(id: number, data: Api.SystemManage.MenuEdit) {
  return request({ url: `${PREFIX}/menus/${id}`, method: 'put', data });
}

export function fetchDeleteMenu(id: number) {
  return request({ url: `${PREFIX}/menus/${id}`, method: 'delete' });
}
