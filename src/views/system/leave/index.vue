<script setup lang="ts">
import { ref } from 'vue';
import LeaveApply from '@/components/leave/leaveApply.vue';
import LeaveApproval from '@/components/leave/leaveApproval.vue';

const activeTab = ref("1");
</script>

<template>
  <a-tabs :destroyInactiveTabPane="true" v-model:activeKey="activeTab">
    <a-tab-pane key="1" tab="请假申请">
      <LeaveApply />
    </a-tab-pane>
    <a-tab-pane key="2" tab="我的审批">
      <LeaveApproval />
    </a-tab-pane>
  </a-tabs>
</template>