<script setup lang="ts">
import Enum from "@/components/dashboard/menus.vue";
import TopBar from "@/components/dashboard/topBar.vue";
import Logo from "@/components/system/logo.vue";
import { useCommonStore } from "@/stores/common";
import { onMounted } from "vue";
import { useUserStore } from "@/stores/users";
import { onBeforeUnmount } from "vue";
import { ref } from "vue";
import { watch } from "vue";
import { h } from 'vue';
import { notification,Button  } from 'ant-design-vue';
import {confirmNotice} from '@/api/message'

const commonStore = useCommonStore();
const userStore = useUserStore();
const mySocket:any = ref(null)
const cacheViews = ref(['菜单管理','用户管理','角色管理'])
const initWebsocket = () => {
  mySocket.value = new WebSocket(
    "ws://127.0.0.1:8000/api/v1/websocket/notice/" + userStore.token
  );
  mySocket.value.onmessage = (e: any) => {
    const response = JSON.parse(e.data);
    const data = JSON.parse(response.data);
    if(response.type == 1){
      data.noticeId = response.noticeId
      commonStore.pushNoticeMessage(data)
    }
  };
  mySocket.value.onopen = (e: any) => {
    console.log("连接成功");
  };
  mySocket.value.onerror = (e: any) => {
    console.log(e);
  };
  mySocket.value.onclose = (e: any) => {
    console.log("断开连接");
  };
};

// 弹出通知
const showNotification = (message:any) => {
  notification.open({
    message: '系统通知',
    description: message.title,
    duration: 0, // 永不自动关闭
    btn:()=>{
      h(
        Button,
        {
          type: 'primary',
          size: 'small',
          onClick: async () => {
            await confirmNotice([message.noticeId])
            notification.close(message.noticeId)
          },
        },
        { default: () => '确定' },
      )
    },
    key: message.noticeId,
    placement:'bottomRight',
    onClose: () => {
      commonStore.removeNoticeMessage(message)
    }
  })
}

watch(
  () => commonStore.noticeMessageList,
  (newList) => {
    if (newList.length > 0) {
      showNotification(newList[0])
    }
  },
  { immediate: true, deep: true }
)

onMounted(()=>{
  initWebsocket()
})

onBeforeUnmount(()=>{
  if(mySocket.value){
    mySocket.value.close()
  }
})
</script>

<template>
  <a-layout style="height: 100vh; overflow: hidden">
    <a-layout-sider
      v-if="!commonStore.contentFullScreen"
      v-model:collapsed="commonStore.collapsed"
      :trigger="null"
      collapsible
    >
      <Logo></Logo>
      <Enum></Enum>
    </a-layout-sider>
    <a-layout>
      <a-layout-header
        v-if="!commonStore.contentFullScreen"
        style="background: #fff; padding: 0"
      >
        <TopBar></TopBar>
      </a-layout-header>
      <a-layout-content
        :style="{
          margin: '12px 8px',
          padding: '12px',
          background: '#fff',
          minHeight: '280px',
          borderRadius: '10px',
        }"
      >
      <KeepAlive>
        <RouterView></RouterView>
      </KeepAlive>
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<style scoped>
#components-layout-demo-custom-trigger .trigger {
  font-size: 18px;
  line-height: 64px;
  padding: 0 24px;
  cursor: pointer;
  transition: color 0.3s;
}

#components-layout-demo-custom-trigger .trigger:hover {
  color: #1890ff;
}

#components-layout-demo-custom-trigger .logo {
  height: 32px;
  background: rgba(255, 255, 255, 0.3);
  margin: 16px;
}

.site-layout .site-layout-background {
  background: #fff;
}
</style>
