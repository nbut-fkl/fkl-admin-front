<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { getApprovalList,getApprovalDetail,approvalHandle } from '@/api/leave'

const dataList = ref([])
const total = ref(0)
const queryData = ref({
  pageNum: 1,
  pageSize: 10,
  status: 0 // 默认待审核
})
const detailData:any = ref({})
const detailVisible = ref(false)

const statusMap = [
  { text: '待审核', color: 'processing' },
  { text: '审核通过', color: 'success' },
  { text: '审核拒绝', color: 'error' },
  { text: '已结束', color: 'default' }
]

const statusOptions = [
  { label: '待审核', value: 0 },
  { label: '审核通过', value: 1 },
  { label: '审核拒绝', value: 2 },
  { label: '已结束', value: 3 }
]

const columns = [
  {
    title: '用户',
    dataIndex: 'leaveNickName',
    key: 'user',
    slots: { customRender: 'user' },
    width:200
  },
  {
    title: '请假原因',
    dataIndex: 'leaveReason',
    key: 'reason'
  },
  {
    title: '请假时间',
    key: 'time',
    slots: { customRender: 'time' },
    width:400
  },
  {
    title: '审核状态',
    dataIndex: 'status',
    key: 'status',
    slots: { customRender: 'status' },
    width:100
  },
  {
    title: '操作',
    key: 'action',
    slots: { customRender: 'action' },
    width:250
  }
]

const loading = ref(false)

const handleList = async () => {
  loading.value = true
  const params = { ...queryData.value }
  // status 必传，默认0
  const data = await getApprovalList(params)
  dataList.value = data.dataList
  total.value = data.total
  loading.value = false
}

const handleApprove = async (record: any, isPass: boolean) => {
  await approvalHandle(record.id, isPass)
  message.success(isPass ? '审核通过' : '审核拒绝')
  handleList()
}
const handleDetail = async (record: any) => {
  detailData.value = await getApprovalDetail(record.id)
  detailData.value.leaveApproval.attachment = JSON.parse(detailData.value.leaveApproval.attachment)
  detailVisible.value = true
}
const handleDetailClose = () => {
  detailVisible.value = false
}
const handleDelete = (record: any) => {
  // TODO: 调用删除接口
  message.success('删除成功')
}

const onStatusChange = (val: number) => {
  queryData.value.status = val
  queryData.value.pageNum = 1
  handleList()
}

const onPageChange = (page: number, pageSize: number) => {
  queryData.value.pageNum = page
  queryData.value.pageSize = pageSize
  handleList()
}

onMounted(() => {
  handleList()
})
</script>

<template>
  <div style="margin-bottom: 16px; display: flex; align-items: center;">
    <span style="margin-right: 8px;">审核状态：</span>
    <a-select
      style="width: 160px"
      :options="statusOptions"
      v-model:value="queryData.status"
      @change="onStatusChange"
    />
  </div>
  <a-table
    :columns="columns"
    :data-source="dataList"
    :loading="loading"
    :pagination="{
      current: queryData.pageNum,
      pageSize: queryData.pageSize,
      total: total,
      showTotal: total => `共 ${total} 条`,
      showSizeChanger: true,
      pageSizeOptions: ['10', '20', '50', '100'],
      onChange: onPageChange,
      onShowSizeChange: onPageChange
    }"
    row-key="id"
  >
    <template #user="{ record }">
      <div style="display:flex;align-items:center;">
        <a-avatar :src="record.leaveAvatar" style="margin-right:8px" />
        <span>{{ record.leaveNickName }}</span>
      </div>
    </template>
    <template #time="{ record }">
      <span>{{ record.leaveStartTime }} - {{ record.leaveEndTime }}（{{ record.leaveDuration }}小时）</span>
    </template>
    <template #status="{ record }">
      <a-tag :color="statusMap[record.status].color">{{ statusMap[record.status].text }}</a-tag>
    </template>
    <template #action="{ record }">
      <template v-if="record.status === 0">
        <a-button type="primary" size="small" @click="() => handleApprove(record, true)">审核通过</a-button>
        <a-button danger size="small" style="margin-left:8px" @click="() => handleApprove(record, false)">审核拒绝</a-button>
      </template>
      <a-button size="small" style="margin-left:8px" @click="() => handleDetail(record)">详情</a-button>
      <template v-if="[1,2,3].includes(record.status)">
        <a-popconfirm title="确定删除吗？" @confirm="() => handleDelete(record)">
          <a-button danger size="small" style="margin-left:8px">删除</a-button>
        </a-popconfirm>
      </template>
    </template>
  </a-table>

  <!-- 审批详情弹窗 -->
  <a-modal
    v-model:visible="detailVisible"
    title="审批详情"
    width="800px"
    @cancel="handleDetailClose"
    :footer="null"
  >
    <div v-if="detailData.leaveApproval">
      <div class="section-title">我的审批信息</div>
      <p>审批状态：{{ statusMap[detailData.leaveApproval.status]?.text }}</p>
      <p>原因：{{ detailData.leaveApproval.reason }}</p>
      <p>附件：
        <template v-if="detailData.leaveApproval.attachment && detailData.leaveApproval.attachment.length">
          <span v-for="file in detailData.leaveApproval.attachment" :key="file.fileUrl" style="margin-right: 12px;">
            <a :href="file.fileUrl" target="_blank">{{ file.fileName }}</a>
          </span>
        </template>
        <template v-else>无</template>
      </p>
      <p>创建时间：{{ detailData.leaveApproval.createTime }}</p>
      <a-divider />
    </div>
    <div v-if="detailData.leaveApplication">
      <div class="section-title">请假申请信息</div>
      <p>请假时间：{{ detailData.leaveApplication.startTime }} - {{ detailData.leaveApplication.endTime }}</p>
      <p>请假时长：{{ detailData.leaveApplication.totalHours }} 小时</p>
      <p>请假原因：{{ detailData.leaveApplication.reason }}</p>
      <p>附件：
        <template v-if="detailData.leaveApplication.attachment && detailData.leaveApplication.attachment.length">
          <span v-for="file in detailData.leaveApplication.attachment" :key="file.fileUrl" style="margin-right: 12px;">
            <a :href="file.fileUrl" target="_blank">{{ file.fileName }}</a>
          </span>
        </template>
        <template v-else>无</template>
      </p>
      <a-divider />
    </div>
    <div v-if="detailData.diagramUrl">
      <div class="section-title">流程图</div>
      <a-image
        :src="detailData.diagramUrl"
        :preview="true"
        style="max-width:100%;"
      />
      <a-divider />
    </div>
    <div v-if="detailData.leaveLogList && detailData.leaveLogList.length">
      <div class="section-title">审批日志</div>
      <a-timeline>
        <a-timeline-item v-for="log in detailData.leaveLogList" :key="log.id">
          <div>
            <span>{{ log.nickName }}（{{ log.status === 1 ? '通过' : log.status === 2 ? '拒绝' : '未审核' }}）</span>
            <span>：{{ log.reason }}</span>
            <span>（{{ log.createTime }}）</span>
            <div v-if="log.attachment && log.attachment.length">
              附件：
              <span v-for="file in log.attachment" :key="file.url">
                <a :href="file.url" target="_blank">{{ file.name || file.url }}</a>
              </span>
            </div>
          </div>
        </a-timeline-item>
      </a-timeline>
    </div>
  </a-modal>
</template>

<style scoped>
.section-title {
  font-size: 20px;
  font-weight: bold;
  margin: 18px 0 10px 0;
  color: #333;
  letter-spacing: 1px;
}
</style>
