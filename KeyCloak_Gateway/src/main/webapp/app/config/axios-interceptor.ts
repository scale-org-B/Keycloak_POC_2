import axios, { type AxiosError } from 'axios';
import { getAuthorizationHeader, isTokenExpired } from 'app/shared/util/token-utils';

const TIMEOUT = 1 * 60 * 1000;
axios.defaults.timeout = TIMEOUT;
axios.defaults.baseURL = SERVER_API_URL;

const setupAxiosInterceptors = onUnauthenticated => {
  const onRequestSuccess = config => {
    // Add JWT token to requests if available and not expired
    const authHeader = getAuthorizationHeader();
    if (authHeader && !isTokenExpired()) {
      config.headers.Authorization = authHeader;
    }
    return config;
  };
  const onResponseSuccess = response => response;
  const onResponseError = (err: AxiosError) => {
    const status = err.status || (err.response ? err.response.status : 0);
    if (status === 401) {
      onUnauthenticated();
    }
    return Promise.reject(err);
  };
  axios.interceptors.request.use(onRequestSuccess);
  axios.interceptors.response.use(onResponseSuccess, onResponseError);
};

export default setupAxiosInterceptors;
