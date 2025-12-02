<template>
  <div class="login-container">
    <div class="login-left">
      <div class="logo-box">
        <svg class="logo-svg" viewBox="0 0 48 48" width="48" height="48">
          <circle cx="24" cy="24" r="22" fill="#fff" opacity="0.15" />
          <rect x="12" y="12" width="24" height="24" rx="8" fill="#409EFF" />
          <text
            x="24"
            y="32"
            text-anchor="middle"
            font-size="16"
            fill="#fff"
            font-family="Arial"
          >
            F
          </text>
        </svg>
        <span class="logo-text">fkl-admin</span>
      </div>
      <div class="system-title">fkl-admin</div>
      <div class="system-desc">欢迎使用 fkl-admin 后台管理系统</div>
      <div class="slogan">高效 · 安全 · 智能的企业管理平台</div>
      <div class="left-footer">© 2024 FKL Team</div>
    </div>
    <div class="login-right">
      <div class="login-card">
        <div class="login-title">登录</div>
        <a-tabs v-model:activeKey="loginType" class="login-tabs">
          <a-tab-pane key="account" tab="账号登录" />
          <a-tab-pane key="phone" tab="手机号登录" />
        </a-tabs>
        <a-form :model="form" @submit.prevent="onLogin" layout="vertical">
          <template v-if="loginType === 'account'">
            <a-form-item>
              <a-input
                v-model:value="form.username"
                placeholder="用户名"
                autocomplete="username"
              />
            </a-form-item>
            <a-form-item>
              <a-input-password
                v-model:value="form.password"
                placeholder="密码"
                autocomplete="current-password"
              />
            </a-form-item>
            <a-form-item>
              <div style="display: flex; align-items: center">
                <a-input
                  v-model:value="form.captcha"
                  placeholder="验证码"
                  style="width: 100px"
                />
                <img
                  class="captcha-img"
                  :src="'data:image/png;base64,' + captchaImg"
                  @click="refreshCaptcha"
                  alt="验证码"
                  style="margin-left: 10px"
                />
              </div>
            </a-form-item>
            <a-form-item>
              <a-checkbox v-model:checked="rememberMe">记住密码</a-checkbox>
            </a-form-item>
          </template>
          <template v-else>
            <a-form-item>
              <a-input v-model:value="form.phone" placeholder="手机号" />
            </a-form-item>
            <a-form-item>
              <div style="display: flex; align-items: center">
                <a-input
                  v-model:value="form.smsCode"
                  placeholder="短信验证码"
                />
                <a-button
                  style="margin-left: 20px"
                  size="small"
                  @click="sendSmsCode"
                  :disabled="countdown > 0"
                >
                  {{ countdown > 0 ? `${countdown}秒后重试` : "发送验证码" }}
                </a-button>
              </div>
            </a-form-item>
          </template>
          <a-form-item>
            <a-button
              type="primary"
              html-type="submit"
              class="login-btn"
              block
              :loading="loading"
              >登录</a-button
            >
          </a-form-item>
        </a-form>
        <div class="other-login">
          <div class="other-title">其他登录方式</div>
          <div class="other-btns">
            <a-button @click="onWxLogin">微信登录</a-button>
            <a-button @click="onDingLogin">钉钉登录</a-button>
          </div>
        </div>
        <div v-if="commonConfig.registerEnabled" class="to-register">
          还没有账号？<span class="link" @click="goRegister">立即注册</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getCaptcha, loginHandle } from "../../api/users";
import { onMounted } from "vue";
import { message } from "ant-design-vue";
import { sendSmsCode as sendSmsCodeApi } from "../../api/common";
import { throttle } from "lodash";
import { useUserStore } from "@/stores/users";
import AMapLoader from "@amap/amap-jsapi-loader";

declare global {
  interface Window {
    _AMapSecurityConfig: any;
  }
}
const router = useRouter();
const loginType = ref<"account" | "phone">("account");
const form = ref({
  username: "",
  password: "",
  captcha: "",
  phone: "",
  smsCode: "",
});
const commonConfig = ref<any>({});
const captchaUUID = ref("");
const captchaImg = ref("");
const smsUUID = ref("");
const userStorer = useUserStore();
const rememberMe = ref(false);
const redirect = ref("");
const refreshCaptcha = async () => {
  const data = await getCaptcha(captchaUUID.value);
  captchaUUID.value = data.uuid;
  captchaImg.value = data.imageData;
};

const countdown = ref(0);
let timer: any = null;
const loading = ref(false);

const _sendSmsCode = async () => {
  if (countdown.value > 0) return;
  const phoneReg = /^1[3-9]\d{9}$/;
  if (!form.value.phone) {
    message.error("请输入手机号");
    return;
  }
  if (!phoneReg.test(form.value.phone)) {
    message.error("请输入正确的手机号");
    return;
  }
  try {
    const data = await sendSmsCodeApi({
      phone: form.value.phone,
      smsUUID: smsUUID.value,
    });
    smsUUID.value = data;
    message.success("发送成功");
    // 启动倒计时
    countdown.value = 60;
    timer = setInterval(() => {
      countdown.value--;
      if (countdown.value <= 0) {
        clearInterval(timer);
        timer = null;
      }
    }, 1000);
  } catch (e) {
    // 失败时允许重新点击
  }
};

// 用 throttle 包裹，1秒内只能点一次
const sendSmsCode = throttle(_sendSmsCode, 1000, { trailing: false });
const onLogin = async () => {
  loading.value = true;
  try {
    if (loginType.value === "account") {
      // 账号登录校验
      if (!form.value.username) {
        message.error("请输入用户名");
        refreshCaptcha();
        return;
      }
      if (form.value.username.length < 3 || form.value.username.length > 20) {
        message.error("用户名长度需在3-20位之间");
        refreshCaptcha();
        return;
      }
      if (!form.value.password) {
        message.error("请输入密码");
        refreshCaptcha();
        return;
      }
      if (form.value.password.length < 6 || form.value.password.length > 20) {
        message.error("密码长度需在6-20位之间");
        refreshCaptcha();
        return;
      }
      if (!form.value.captcha) {
        message.error("请输入验证码");
        refreshCaptcha();
        return;
      }
    } else {
      // 手机号登录校验
      const phoneReg = /^1[3-9]\d{9}$/;
      if (!form.value.phone) {
        message.error("请输入手机号");
        return;
      }
      if (!phoneReg.test(form.value.phone)) {
        message.error("请输入正确的手机号");
        return;
      }
      if (!form.value.smsCode) {
        message.error("请输入短信验证码");
        return;
      }
    }
    if (!currentLocation.value) {
      message.error("暂未获得当前位置信息 禁止登录");
      return;
    }
    const data: any = await loginHandle({
      ...form.value,
      captchaUUID: captchaUUID.value,
      smsUUID: smsUUID.value,
      loginType: loginType.value,
      location: currentLocation.value,
      position:currentPosition.value
    });

    userStorer.setToken(data.token);
    userStorer.setUserId(data.userId);
    message.success("登录成功");
    // 记住密码逻辑
    if (rememberMe.value && loginType.value === "account") {
      localStorage.setItem(
        "fkl-remember",
        JSON.stringify({
          username: form.value.username,
          password: form.value.password,
        })
      );
    } else {
      localStorage.removeItem("fkl-remember");
    }
    if (redirect.value) {
      router.push(redirect.value);
    } else {
      router.push("/"); // 跳转至首页
    }
  } catch (error) {
    refreshCaptcha();
  } finally {
    loading.value = false;
  }
};

const currentLocation: any = ref([]);
const currentPosition = ref('')
const getLocationJs = async () => {
  try {
    window._AMapSecurityConfig = {
      securityJsCode: "9e1bf91454c1875bc421482bacea678c",
    };
    // 初始化地图
    const AMap = await AMapLoader.load({
      key: "72bfaa85e6c8f4dec8f74ba0e6325326",
      version: "2.0",
      plugins: ["AMap.Geolocation", "AMap.Geocoder"], // 加载定位和地址解析插件
    });

    // 使用高德地图内置的Geolocation插件来获取当前定位
    const geolocation = new AMap.Geolocation({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
      convert: true,
      showButton: true,
      buttonPosition: "LB",
      showMarker: true,
      showCircle: true,
      panToLocation: true,
      zoomToAccuracy: true,
    });

    // 获取位置信息
    geolocation.getCurrentPosition(async (status: string, result: any) => {
      if (status === "complete") {
        // 获取经纬度成功
        const latitude = result.position.lat; // 纬度
        const longitude = result.position.lng; // 经度
        currentLocation.value = longitude + "," + latitude;

        // 使用高德地图 Geocoder 进行逆地理编码获取地址信息
        const geocoder = new AMap.Geocoder({
          city: "全国", // 指定行政区划
        });

        const lnglat = new AMap.LngLat(longitude, latitude);
        geocoder.getAddress(lnglat, (status: string, result: any) => {
          if (status === "complete" && result.regeocode) {
            // 获取地址信息成功
            const address = result.regeocode.formattedAddress; // 完整地址
            currentPosition.value = address; // 设置当前位置信息
            console.log(address)
          } else {
            console.error("获取地址信息失败:", result);
            message.error("获取地址信息失败");
          }
        });
      } else {
        console.error("获取位置失败:", result.message);
        message.error("获取地理位置失败: " + result.message);
      }
    });
  } catch (e) {
    console.error("地图加载失败:", e);
  }
};

const onWxLogin = () => {
  message.info("功能开发中");
};
const onDingLogin = () => {
  message.info("功能开发中");
  // const dingdingLoginUrl = 'https://oapi.dingtalk.com/connect/qrconnect?appid=dingmzs9kwrjc41k0ajx&response_type=code&scope=snsapi_login&state=state&redirect_uri=http://fkl.viphk.nnhk.cc'
  // location.href = dingdingLoginUrl
};
const goRegister = () => {
  router.push("/register");
};
const getConfig = async () => {
  commonConfig.value = {
    registerEnabled: true,
  };
};

watch(loginType, () => {
  form.value = {
    username: "",
    password: "",
    captcha: "",
    phone: "",
    smsCode: "",
  };
});

onMounted(() => {
  // 只在账号登录时自动填充记住的用户名和密码
  if (loginType.value === "account") {
    const saved = localStorage.getItem("fkl-remember");
    if (saved) {
      try {
        const { username, password } = JSON.parse(saved);
        form.value.username = username || "";
        form.value.password = password || "";
        rememberMe.value = true;
      } catch {}
    }
  }
  getLocationJs();
  getConfig();
  refreshCaptcha();

  redirect.value = useRoute().query.redirect as string;
});
</script>

<style scoped>
.login-container {
  display: flex;
  min-height: 100vh;
  background: #f5f7fa;
}
.login-left {
  flex: 1.2;
  background: linear-gradient(135deg, #409eff 60%, #ecf5ff 100%);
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
  background: rgba(255, 255, 255, 0.08);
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
.login-right {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}
.login-card {
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 2px 16px rgba(64, 158, 255, 0.08);
  padding: 40px 36px 30px 36px;
  min-width: 340px;
  max-width: 380px;
}
.login-title {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 24px;
  text-align: center;
}
.login-tabs {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}
.login-tabs span {
  padding: 6px 24px;
  cursor: pointer;
  font-size: 15px;
  color: #888;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}
.login-tabs .active {
  color: #409eff;
  border-bottom: 2px solid #409eff;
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
.login-btn {
  width: 100%;
  margin-top: 8px;
  font-size: 16px;
}
.other-login {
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
.to-register {
  margin-top: 18px;
  text-align: center;
  color: #888;
  font-size: 13px;
}
.link {
  color: #409eff;
  cursor: pointer;
  margin-left: 4px;
}
</style>
