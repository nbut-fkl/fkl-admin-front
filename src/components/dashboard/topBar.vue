<script setup lang="ts">
import {
  MenuUnfoldOutlined,
  MenuFoldOutlined
} from '@ant-design/icons-vue';
import {useCommonStore} from '@/stores/common'

const commonStore = useCommonStore()

const collapsedHandle = ()=>{
  commonStore.setCollapsed(!commonStore.collapsed)
}
</script>

<template>
    <div style="padding: 0px 10px;">
        <menu-unfold-outlined
          v-if="commonStore.collapsed"
          class="trigger"
          @click="collapsedHandle"
        />
        <menu-fold-outlined v-else class="trigger" @click="collapsedHandle" />
    </div>
</template>
