import AxiosClient from "../api/AxiosClient";

const AuthApiClient = {
  login: (credentials) => AxiosClient.post("/user/auth/login", credentials),
  register: (userData) => AxiosClient.post("/user/auth/signup", userData),
};

export default AuthApiClient;