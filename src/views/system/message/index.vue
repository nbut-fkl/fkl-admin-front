<script setup lang="ts">
import { ref } from 'vue';
import { onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Letter from '@/components/message/letter.vue'
import Todo from '@/components/message/todo.vue'
import Notice from '@/components/message/notice.vue'

const route = useRoute()

const activeType:any = ref('') // notice:系统通知  letter：用户私信  todo：代办事项
const typeList = [
  { label: '系统通知', value: 'notice' },
  { label: '用户私信', value: 'letter' },
  { label: '代办事项', value: 'todo' }
]

onMounted(()=>{
  if(route.query.type){
    activeType.value = route.query.type
  }else{
    activeType.value = 'notice'
  }
})

</script>

<template>
  <div style="display: flex; height: 100%;">
    <!-- 左侧菜单 -->
    <div style="width: 160px; border-right: 1px solid #eee; padding: 24px 0; background: #fafbfc;">
      <div v-for="item in typeList" :key="item.value"
           @click="activeType = item.value"
           :style="{
             padding: '12px 24px',
             cursor: 'pointer',
             background: activeType === item.value ? '#e6f7ff' : 'transparent',
             color: activeType === item.value ? '#1890ff' : '#333',
             fontWeight: activeType === item.value ? 'bold' : 'normal'
           }">
        {{ item.label }}
      </div>
    </div>
    <div style="flex: 1; padding: 24px;">
      <template v-if="activeType === 'notice'">
        <Notice></Notice>
      </template>
      <template v-else-if="activeType === 'letter'">
        <Letter></Letter>
      </template>
      <template v-else-if="activeType === 'todo'">
        <Todo></Todo>
      </template>
    </div>
  </div>
</template>
