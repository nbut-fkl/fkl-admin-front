import axios from 'axios';
import { message } from 'ant-design-vue';
import { useUserStore } from '@/stores/users';
import router from '@/router';
import { useRoute } from 'vue-router';

const baseURL = import.meta.env.VITE_APP_BASE_API || '/api/v1'
const request = axios.create({
  baseURL: baseURL, // 根据环境配置
  timeout: 10000, // 超时时间
  withCredentials: true, // 允许携带 cookie
});

const directList = [
  '/users/login',
  '/users/register',
  '/users/captcha',
  '/common/smsRegisterCode',
  '/common-config/get'
]

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    const token = useUserStore().token
    if (token && !directList.includes(config.url ? config.url : '')) {
      config.headers['satoken'] = token;
    }

    return config;
  },
  (error) => {
    // 请求错误预处理

    return Promise.reject(error);
  }
);

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    const res = response.data;

    // 成功：code === 200
    if (res.code === 200) {
      return res.data;
    }

    // 自定义错误码处理
    const errorMessage = res.message || '未知错误';

    // token 过期
    if (res.code === 401) {
      message.error('登录失败！');
      localStorage.removeItem('token');
      router.push({
        path: '/login',
      })
      return Promise.reject(new Error(errorMessage));
    }

    // 其他错误提示
    message.error(errorMessage);
    return Promise.reject(new Error(errorMessage));
  },
  (error) => {
    // 网络错误处理
    const errorMsg = error.message.includes('timeout')
      ? '请求超时，请检查网络'
      : '服务器连接失败';

    message.error(errorMsg);
    return Promise.reject(new Error(errorMsg));
  }
);

export default request;