import AxiosClient from '../api/AxiosClient';
import { API_ENDPOINTS } from '../api/endpoints';

const AuthApiClient = {
  signup: async (userData) => {
    const response = await AxiosClient.post(API_ENDPOINTS.AUTH.SIGNUP, userData);
    return response.data;
  },
  register: async (userData) => {
    const response = await AxiosClient.post(API_ENDPOINTS.AUTH.SIGNUP, userData);
    return response.data;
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
};

export default AuthApiClient;
