import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/home/index.vue'
import LoginView from '../views/login/index.vue'
import registerView from '../views/register/index.vue'
import { message } from 'ant-design-vue';


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/home/index',
    },
    {
      path: '/home',
      name: 'home',
      component: HomeView,
      redirect: '/home/index',
      children: [
        {
          path: 'index',
          name: 'index',
          component: () => import('../views/system/homeIndex/index.vue'),
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
    },
    {
      path: '/register',
      name: 'register',
      component: registerView,
    },
  ],
})


const directList = ['/login', '/register', '/404']

router.beforeEach((to, from, next) => {
  const isAuthenticated = !!localStorage.getItem('token');
  if (!directList.includes(to.path) && !isAuthenticated) {
    message.error('登录失败！');
    next({
      path: '/login',
      query: { redirect: to.fullPath }
    });
  } else {
    next();
  }
});



export default router