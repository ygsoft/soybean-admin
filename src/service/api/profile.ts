import { request } from '../request';

const PREFIX = '/user/profile';

export function fetchGetProfile() {
  return request<Api.Profile.Profile>({ url: PREFIX });
}

export function fetchUpdateProfile(data: Api.Profile.ProfileEdit) {
  return request({ url: PREFIX, method: 'put', data });
}

/** avatar: base64 data URL, empty to remove */
export function fetchUpdateAvatar(avatar: string | null) {
  return request({ url: `${PREFIX}/avatar`, method: 'put', data: { avatar } });
}

/** other devices are logged out, returns new token for current device */
export function fetchChangePassword(oldPassword: string, newPassword: string) {
  return request<Api.Auth.LoginToken>({ url: `${PREFIX}/password`, method: 'put', data: { oldPassword, newPassword } });
}
