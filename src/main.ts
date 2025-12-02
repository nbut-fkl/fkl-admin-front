import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import Antd from 'ant-design-vue';

import './assets/common.css';
import 'ant-design-vue/dist/reset.css';
import zhCN from 'ant-design-vue/es/locale/zh_CN'; // 引入中文包
import { ConfigProvider } from 'ant-design-vue';

import { registerIcons } from './utils/icon';

const pinia = createPinia()

const app = createApp(App)
app.use(pinia)
app.use(Antd);
app.use(ConfigProvider, {
    locale: zhCN,
  });

app.use(router)
registerIcons(app)

app.mount('#app')
