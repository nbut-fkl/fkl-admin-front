<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getNoticeList, confirmNotice, removeNotice } from '@/api/message.ts'
import { message, Modal } from 'ant-design-vue'
import { keys } from 'lodash'

const queryData = ref({
  pageNum: 1,
  pageSize: 20
})
const dataList = ref<any[]>([])
const total = ref(0)
const loading = ref(false)
const selectedRowKeys:any = ref<number[]>([])

const fetchList = async () => {
  loading.value = true
  const data = await getNoticeList(queryData.value)
  dataList.value = data.dataList
  total.value = data.total
  loading.value = false
}

const handleConfirm = async (ids: number[]) => {
  await confirmNotice(ids)
  message.success('确认成功')
  fetchList()
  selectedRowKeys.value = []
}

const handleDelete = async (ids: number[]) => {
  Modal.confirm({
    title: '确定要删除吗？',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      await removeNotice(ids)
      message.success('删除成功')
      fetchList()
      selectedRowKeys.value = []
    }
  })
}

onMounted(fetchList)

const columns = [
  { title: '通知标题', dataIndex: 'title', key: 'title' },
  { title: '通知时间', dataIndex: 'createTime', key: 'createTime' },
  { title: '状态', dataIndex: 'status', key: 'status' },
  { title: '操作', key: 'action' }
]
</script>

<template>
  <div>
    <a-space style="margin-bottom: 16px;">
      <a-button
        type="primary"
        :disabled="!selectedRowKeys.length"
        @click="handleConfirm(selectedRowKeys)"
      >批量确认</a-button>
      <a-button
        danger
        :disabled="!selectedRowKeys.length"
        @click="handleDelete(selectedRowKeys)"
      >批量删除</a-button>
    </a-space>
    <a-table
      rowKey="id"
      :columns="columns"
      :dataSource="dataList"
      :loading="loading"
      :pagination="{
        current: queryData.pageNum,
        pageSize: queryData.pageSize,
        total: total,
        showTotal: (total:any) => `共 ${total} 条`,
        onChange: (page:any, pageSize:any) => {
          queryData.pageNum = page
          queryData.pageSize = pageSize
          fetchList()
        }
      }"
      :row-selection="{
        selectedRowKeys: selectedRowKeys,
        onChange: (keys:any) => { 
          selectedRowKeys = keys
         }
      }"
    >
      <!-- 状态列自定义 -->
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <a-tag :color="record.status === 0 ? 'processing' : 'default'">
            {{ record.status === 0 ? '未读' : '已读' }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button
            v-if="record.status === 0"
            type="primary"
            size="small"
            @click="handleConfirm([record.id])"
            style="margin-right: 8px;"
          >确认</a-button>
          <a-button
            danger
            size="small"
            @click="handleDelete([record.id])"
          >删除</a-button>
        </template>
      </template>
    </a-table>
  </div>
</template>

<style scoped>

</style>
