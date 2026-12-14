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

/** unlock a user locked by too many wrong passwords */
export function fetchUnlockUser(id: number) {
  return request({ url: `${PREFIX}/users/${id}/unlock`, method: 'put' });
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

// ---------------- dept ----------------

export function fetchGetDeptTree(params?: Api.SystemManage.DeptSearchParams) {
  return request<Api.SystemManage.Dept[]>({ url: `${PREFIX}/depts`, params });
}

/** enabled dept tree, for selects and the dept tree in user manage */
export function fetchGetDeptOptions() {
  return request<Api.SystemManage.Dept[]>({ url: `${PREFIX}/depts/options` });
}

export function fetchCreateDept(data: Api.SystemManage.DeptEdit) {
  return request<number>({ url: `${PREFIX}/depts`, method: 'post', data });
}

export function fetchUpdateDept(id: number, data: Api.SystemManage.DeptEdit) {
  return request({ url: `${PREFIX}/depts/${id}`, method: 'put', data });
}

export function fetchDeleteDept(id: number) {
  return request({ url: `${PREFIX}/depts/${id}`, method: 'delete' });
}

// ---------------- post ----------------

export function fetchGetPostPage(params: Api.SystemManage.PostSearchParams) {
  return request<Api.SystemManage.PostList>({ url: `${PREFIX}/posts`, params });
}

/** get all enabled posts */
export function fetchGetAllPosts() {
  return request<Api.SystemManage.Post[]>({ url: `${PREFIX}/posts/all` });
}

export function fetchCreatePost(data: Api.SystemManage.PostEdit) {
  return request<number>({ url: `${PREFIX}/posts`, method: 'post', data });
}

export function fetchUpdatePost(id: number, data: Api.SystemManage.PostEdit) {
  return request({ url: `${PREFIX}/posts/${id}`, method: 'put', data });
}

export function fetchDeletePosts(ids: number[]) {
  return request({ url: `${PREFIX}/posts`, method: 'delete', params: { ids: ids.join(',') } });
}

// ---------------- role data scope ----------------

export function fetchGetRoleDataScope(id: number) {
  return request<Api.SystemManage.RoleDataScope>({ url: `${PREFIX}/roles/${id}/dataScope` });
}

/** takes effect immediately */
export function fetchUpdateRoleDataScope(id: number, data: Api.SystemManage.RoleDataScope) {
  return request({ url: `${PREFIX}/roles/${id}/dataScope`, method: 'put', data });
}
