<script setup lang="ts">
import { useCommonStore } from '@/stores/common';

const commonStore = useCommonStore();

</script>

<template>
    <div class="logo-container">
      <img src="/img/system/logo.png" alt="Logo" class="logo-image">
      <span v-if="!commonStore.collapsed" class="logo-text">fkl-admin</span>
    </div>
  </template>
  
  <style scoped>
  .logo-container {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 10px; /* 图片与文字之间的间距 */
    margin-bottom: 5px;
    margin-top: 5px;
  }
  
  .logo-image {
    height: 32px; /* 可根据需要调整高度 */
    width: auto; /* 宽度自适应 */
  }
  
  .logo-text {
    font-size: 18px;
    font-weight: bold;
    color: #ffffff; /* 文字颜色可以根据主题进行调整 */
  }
  </style>


<style>

</style>