import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const toProfileFormData = (payload) => {
  if (payload instanceof FormData) return payload;
  const { avatarFile, name, bio, is_private, remove_avatar } = payload || {};
  if (avatarFile) {
    const fd = new FormData();
    fd.append('avatar', avatarFile);
    if (name !== undefined) fd.append('name', String(name));
    if (bio !== undefined) fd.append('bio', String(bio ?? ''));
    if (is_private !== undefined) fd.append('is_private', String(Boolean(is_private)));
    if (remove_avatar !== undefined) fd.append('remove_avatar', String(Boolean(remove_avatar)));
    return fd;
  }
  return {
    name,
    bio,
    is_private,
    remove_avatar,
  };
};

const AuthApiClient = {
  signup: async (userData) => {
    let body = userData;
    if (!(userData instanceof FormData) && userData?.avatarFile) {
      const fd = new FormData();
      fd.append('avatar', userData.avatarFile);
      Object.entries(userData).forEach(([key, value]) => {
        if (key === 'avatarFile' || value === undefined || value === null) return;
        fd.append(key, String(value));
      });
      body = fd;
    }
    const response = await AxiosClient.post(API_ENDPOINTS.AUTH.SIGNUP, body);
    return response.data;
  },
  register: async (userData) => {
    return AuthApiClient.signup(userData);
  },
  login: async (credentials) => {
    const response = await AxiosClient.post(API_ENDPOINTS.AUTH.LOGIN, credentials);
    return response.data;
  },
  logout: async () => {
    const response = await AxiosClient.post(API_ENDPOINTS.AUTH.LOGOUT);
    return response.data;
  },
  getMe: async () => {
    const response = await AxiosClient.get(API_ENDPOINTS.AUTH.ME);
    return response.data;
  },
  updateProfile: async (payload) => {
    const body = toProfileFormData(payload);
    const response = await AxiosClient.put(API_ENDPOINTS.AUTH.UPDATE_PROFILE, body);
    return response.data;
  },
};

export default AuthApiClient;
