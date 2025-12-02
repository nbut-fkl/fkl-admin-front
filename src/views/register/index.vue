<template>
  <div class="register-container">
    <div class="register-left">
      <div class="logo-box">
        <svg class="logo-svg" viewBox="0 0 48 48" width="48" height="48">
          <circle cx="24" cy="24" r="22" fill="#fff" opacity="0.15" />
          <rect x="12" y="12" width="24" height="24" rx="8" fill="#409EFF" />
          <text x="24" y="32" text-anchor="middle" font-size="16" fill="#fff" font-family="Arial">F</text>
        </svg>
        <span class="logo-text">fkl-admin</span>
      </div>
      <div class="system-title">fkl-admin</div>
      <div class="system-desc">欢迎注册 fkl-admin 后台管理系统</div>
      <div class="slogan">高效 · 安全 · 智能的企业管理平台</div>
      <div class="left-footer">© 2024 FKL Team</div>
    </div>
    <div class="register-right">
      <div class="register-card">
        <div class="register-title">注册</div>
        <a-tabs v-model:activeKey="registerType" class="register-tabs">
          <a-tab-pane key="account" tab="账号注册" />
          <a-tab-pane key="phone" tab="手机号注册" />
        </a-tabs>
        <a-form
          :model="form"
          @submit.prevent="onRegister"
          layout="vertical"
        >
          <template v-if="registerType === 'account'">
            <a-form-item>
              <a-input v-model:value="form.username" placeholder="用户名" autocomplete="username" />
            </a-form-item>
            <a-form-item>
              <a-input-password v-model:value="form.password" placeholder="密码" autocomplete="new-password" />
            </a-form-item>
            <a-form-item>
              <a-input-password v-model:value="form.confirmPassword" placeholder="确认密码" autocomplete="new-password" />
            </a-form-item>
            <a-form-item>
              <div style="display: flex; align-items: center;">
                <a-input v-model:value="form.captcha" placeholder="验证码" style="width: 100px;" />
                <img class="captcha-img" :src="'data:image/png;base64,' + captchaImg" @click="refreshCaptcha" alt="验证码" style="margin-left: 10px;" />
              </div>
            </a-form-item>
          </template>
          <template v-else>
            <a-form-item>
              <a-input v-model:value="form.phone" placeholder="手机号" />
            </a-form-item>
            <a-form-item>
              <div style="display: flex; align-items: center;">
                <a-input v-model:value="form.smsCode" placeholder="短信验证码" style="width: 160px;" />
                <a-button
                  style="margin-left: 20px;"
                  size="small"
                  @click="sendSmsCodeHandle"
                  :disabled="countdown > 0"
                >
                  {{ countdown > 0 ? `${countdown}秒后重试` : '发送验证码' }}
                </a-button>
              </div>
            </a-form-item>
          </template>
          <a-form-item>
            <a-button type="primary" html-type="submit" class="register-btn" block :loading="loading">注册</a-button>
          </a-form-item>
        </a-form>
        <div class="other-register">
          <div class="other-title">其他注册方式</div>
          <div class="other-btns">
            <a-button @click="onWxRegister">微信注册</a-button>
            <a-button @click="onDingRegister">钉钉注册</a-button>
          </div>
        </div>
        <div class="to-login">
          已有账号？<span class="link" @click="goLogin">去登录</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import {getCaptcha,registerHandle} from '../../api/users';
import { onMounted } from 'vue';
import { message } from 'ant-design-vue';
import {sendSmsCode} from '../../api/common'
import { throttle } from 'lodash'

const router = useRouter();
const registerType = ref<'account'|'phone'>('account');
const form = ref({
  username: '',
  password: '',
  confirmPassword: '',
  captcha: '',
  phone: '',
  smsCode: '',
});
const commonConfig = ref<any>({});
const captchaUUID = ref('')
const captchaImg = ref('')
const smsUUID = ref('')
const refreshCaptcha = async () => {
    const data = await getCaptcha(captchaUUID.value)
    captchaUUID.value = data.uuid
    captchaImg.value = data.imageData
};

const countdown = ref(0)
let timer: any = null
const loading = ref(false)

const _sendSmsCodeHandle = async () => {
  if (countdown.value > 0) return
  const phoneReg = /^1[3-9]\d{9}$/;
  if (!form.value.phone) {
    message.error('请输入手机号');
    return;
  }
  if (!phoneReg.test(form.value.phone)) {
    message.error('请输入正确的手机号');
    return;
  }
  try {
    const data = await sendSmsCode({
      phone: form.value.phone,
      smsUUID: smsUUID.value,
    })
    smsUUID.value = data
    message.success('发送成功')
    // 启动倒计时
    countdown.value = 60
    timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer)
        timer = null
      }
    }, 1000)
  } catch (e) {
    // 失败时允许重新点击
  }
}

// 用 throttle 包裹，1秒内只能点一次
const sendSmsCodeHandle = throttle(_sendSmsCodeHandle, 1000, { trailing: false })

const onRegister = async () => {
  loading.value = true
  try {
    if (registerType.value === 'account') {
      // 账号注册校验
      if (!form.value.username) {
        message.error('请输入用户名');
        refreshCaptcha()
        return;
      }
      if (form.value.username.length < 3 || form.value.username.length > 20) {
        message.error('用户名长度需在3-20位之间');
        refreshCaptcha()
        return;
      }
      if (!form.value.password) {
        message.error('请输入密码');
        refreshCaptcha()
        return;
      }
      if (form.value.password.length < 6 || form.value.password.length > 20) {
        message.error('密码长度需在6-20位之间');
        refreshCaptcha()
        return;
      }
      if (!form.value.confirmPassword) {
        message.error('请确认密码');
        refreshCaptcha()
        return;
      }
      if (form.value.password !== form.value.confirmPassword) {
        message.error('两次输入的密码不一致');
        refreshCaptcha()
        return;
      }
      if (!form.value.captcha) {
        message.error('请输入验证码');
        refreshCaptcha()
        return;
      }
    } else {
      // 手机号注册校验
      const phoneReg = /^1[3-9]\d{9}$/;
      if (!form.value.phone) {
        message.error('请输入手机号');
        return;
      }
      if (!phoneReg.test(form.value.phone)) {
        message.error('请输入正确的手机号');
        return;
      }
      if (!form.value.smsCode) {
        message.error('请输入短信验证码');
        return;
      }
    }
    await registerHandle({
      ...form.value,
      smsUUID: smsUUID.value,
      captchaUUID: captchaUUID.value,
      registerType: registerType.value
    })
    message.success('注册成功');
    router.push('/login');
  } catch (e) {
    // 失败时允许重新点击
  } finally {
    loading.value = false
  }
}
const onWxRegister = () => {
  message.info('功能开发中')
};
const onDingRegister = () => {
  message.info('功能开发中')
};
const goLogin = () => {
  router.push('/login');
};

const getConfig = async ()=>{
  // router.push('/login');
  commonConfig.value = {
    registerEnabled:true
  }
}

watch(registerType, () => {
  form.value = {
    username: '',
    password: '',
    confirmPassword: '',
    captcha: '',
    phone: '',
    smsCode: ''
  };
});

onMounted(()=>{
  getConfig()
  refreshCaptcha()
})
</script>

<style scoped>
.register-container {
  display: flex;
  min-height: 100vh;
  background: #f5f7fa;
}
.register-left {
  flex: 1.2;
  background: linear-gradient(135deg, #409EFF 60%, #ecf5ff 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #fff;
  position: relative;
}
.logo-box {
  display: flex;
  align-items: center;
  margin-bottom: 32px;
}
.logo-svg {
  margin-right: 12px;
  background: rgba(255,255,255,0.08);
  border-radius: 50%;
}
.logo-text {
  font-size: 22px;
  font-weight: bold;
  letter-spacing: 1px;
}
.system-title {
  font-size: 38px;
  font-weight: bold;
  margin-bottom: 20px;
  letter-spacing: 2px;
}
.system-desc {
  font-size: 18px;
  opacity: 0.9;
  margin-bottom: 18px;
}
.slogan {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 40px;
  color: #eaf6ff;
  letter-spacing: 1px;
}
.left-footer {
  position: absolute;
  bottom: 32px;
  left: 0;
  width: 100%;
  text-align: center;
  font-size: 13px;
  color: #eaf6ff;
  opacity: 0.8;
}
.register-right {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}
.register-card {
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 2px 16px rgba(64,158,255,0.08);
  padding: 40px 36px 30px 36px;
  min-width: 340px;
  max-width: 400px;
}
.register-title {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 24px;
  text-align: center;
}
.register-tabs {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}
.register-tabs span {
  padding: 6px 24px;
  cursor: pointer;
  font-size: 15px;
  color: #888;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}
.register-tabs .active {
  color: #409EFF;
  border-bottom: 2px solid #409EFF;
  font-weight: 600;
}
.form-group {
  margin-bottom: 18px;
}
.captcha-group {
  display: flex;
  align-items: center;
}
.captcha-img {
  height: 36px;
  margin-left: 10px;
  cursor: pointer;
  border-radius: 4px;
  border: 1px solid #eee;
}
.register-btn {
  width: 100%;
  margin-top: 8px;
  font-size: 16px;
}
.other-register {
  margin-top: 24px;
  text-align: center;
}
.other-title {
  color: #888;
  font-size: 13px;
  margin-bottom: 10px;
}
.other-btns {
  display: flex;
  justify-content: center;
  gap: 16px;
}
.to-login {
  margin-top: 18px;
  text-align: center;
  color: #888;
  font-size: 13px;
}
.link {
  color: #409EFF;
  cursor: pointer;
  margin-left: 4px;
}
</style>