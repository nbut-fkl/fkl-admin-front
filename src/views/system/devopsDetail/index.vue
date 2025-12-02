<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { detailPipeline } from "@/api/devopsPipeline";
import { listPipelieLog, backPipeline } from "@/api/devopsLog";
import dayjs from "dayjs";
import { message, Modal } from "ant-design-vue";
import { saveAs } from "file-saver";

const route = useRoute();
const router = useRouter();
const detailData: any = ref({});
const activeTab: any = ref("recent");
const tabList: any = ref(new Set());
const templateDataMap: any = ref(new Map());
const maxOrder = ref(0);
const pipelineId: any = ref(0);
const getDetailData = async (pipelineId: any, pipelineLogId = null) => {
  detailData.value = await detailPipeline(pipelineId, pipelineLogId);
  templateDataMap.value = detailData.value.templateData.reduce(
    (acc: any, item: any) => {
      const key = item.order; // 分组的依据字段
      if (maxOrder.value < key) {
        maxOrder.value = key;
      }
      if (!acc[key]) {
        acc[key] = []; // 初始化该分组
      }
      for (let i = 0; i < detailData.value.logDetail.length; i++) {
        if (detailData.value.logDetail[i].uuid === item.uuid) {
          item.logDetail = detailData.value.logDetail[i];
        }
      }
      acc[key].push(item); // 将当前项加入对应分组
      return acc;
    },
    {}
  );
};

const formatTime = (val: any) => {
  if (!val) return "-";
  return dayjs(val).format("YYYY-MM-DD HH:mm:ss");
};

const toDevopsTemplate = (templateId: any) => {
  router.push("/tools/devopsTemplate?id=" + templateId);
};

const activeChange = () => {
  if (activeTab.value === "recent") {
    getDetailData(pipelineId.value);
  } else if (activeTab.value === "history") {
    historyQuery.value.pipelineId = pipelineId.value;
    getHistoryList();
  } else {
    getDetailData(pipelineId.value, activeTab.value);
  }
};

// -------------------------------------------history--------------------------------------------------
const historyTotal = ref(0);
const historyList = ref([]);
const historyLoading = ref(false);
const historyQuery = ref({
  historyPageSize: 10,
  historyPageNum: 1,
  pipelineId: pipelineId.value,
});

// 表格列定义
const historyColumns = ref([
  {
    title: "ID",
    dataIndex: "id",
    key: "id",
    width: 80,
  },
  {
    title: "运行状态",
    dataIndex: "status",
    key: "status",
    width: 120,
  },
  {
    title: "运行分支",
    dataIndex: "branch",
    key: "branch",
    width: 120,
  },
  {
    title: "运行用户",
    dataIndex: "runUser",
    key: "runUser",
    width: 150,
  },
  {
    title: "开始时间",
    dataIndex: "startTime",
    key: "startTime",
    width: 180,
  },
  {
    title: "持续时间",
    dataIndex: "durationTime",
    key: "durationTime",
    width: 120,
  },
  {
    title: "运行备注",
    dataIndex: "remark",
    key: "remark",
    width: 200,
    ellipsis: true,
  },
  {
    title: "运行详情",
    dataIndex: "detail",
    key: "detail",
    width: 200,
    ellipsis: true,
  },
  {
    title: "操作",
    key: "action",
    width: 100,
    fixed: "right",
  },
]);

const getHistoryList = async () => {
  historyLoading.value = true;
  try {
    const data = await listPipelieLog(historyQuery.value);
    historyTotal.value = data.total;
    historyList.value = data.dataList;
  } catch (error) {
    console.error("获取历史记录失败:", error);
  } finally {
    historyLoading.value = false;
  }
};

// 分页处理
const handleHistoryPageChange = (page: number, pageSize: number) => {
  historyQuery.value.historyPageNum = page;
  historyQuery.value.historyPageSize = pageSize;
  getHistoryList();
};

const handleHistorySizeChange = (current: number, size: number) => {
  historyQuery.value.historyPageNum = 1;
  historyQuery.value.historyPageSize = size;
  getHistoryList();
};

// 查看日志详情
const viewLogDetail = (record: any) => {
  tabList.value.add(record.id);
  activeTab.value = record.id;
  getDetailData(pipelineId.value, record.id);
};

const backFile: any = ref({});
const backFlag = ref(false);
const backData = ref({
  script: "",
  catalog: "",
  fileName: "",
  pipelineLogId: null,
});
const backLoad = ref(false);
const showBackPipeline = async (record: any) => {
  if (!record.backFile) {
    message.error("无回滚文件");
    return;
  }
  backFile.value = JSON.parse(record.backFile);
  backData.value.pipelineLogId = record.id;
  backFlag.value = true;
};
const backPipelineHandle = async () => {
  if (!backData.value.catalog) {
    message.error("请输入文件拷贝目录");
    return;
  }
  if (!backData.value.script) {
    message.error("请输入回滚脚本");
    return;
  }
  backLoad.value = true;
  await backPipeline(backData.value);
  backLoad.value = false;
  message.success("回滚完成");
  backFlag.value = false
};

onMounted(() => {
  pipelineId.value = route.query.id;
  getDetailData(pipelineId.value);
});
</script>

<template>
  <div>
    <div class="tab-container">
      <a-tabs @change="activeChange" v-model:activeKey="activeTab">
        <a-tab-pane key="recent" tab="最近运行" />
        <a-tab-pane key="history" tab="运行历史" />
        <a-tab-pane v-for="tab in tabList" :key="tab" :tab="'#' + tab" />
      </a-tabs>
    </div>

    <div
      v-if="activeTab != 'history'"
      style="max-height: 75vh; overflow-y: auto"
      class="tab-content"
    >
      <a-card
        type="inner"
        title="阶段运行详情"
        :bordered="true"
        style="margin-bottom: 12px"
      >
        <div v-if="!detailData.backAction" style="display: flex">
          <div v-for="order in maxOrder + 1" style="margin-right: 50px">
            <div v-for="item in templateDataMap[order - 1]">
              <div style="color: #999">{{ item.name }}</div>
              <div
                v-if="item.logDetail"
                :style="[
                  'padding: 10px;max-width: 400px',
                  item.logDetail.status == 0
                    ? 'border-left: 3px solid blue'
                    : item.logDetail.status == 1
                    ? 'border-left: 3px solid green'
                    : 'border-left: 3px solid red',
                ]"
              >
                <div style="margin-top: 5px">
                  耗时：{{ item.logDetail.duration / 1000 }}秒
                </div>
                <div style="margin-top: 5px">
                  日志：{{ item.logDetail.log }}
                </div>
                <div style="margin-top: 5px">
                  状态：{{
                    item.logDetail.status == 0
                      ? "运行中"
                      : item.logDetail.status == 1
                      ? "运行成功"
                      : "运行失败"
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-else>
          <div v-for="item in detailData.logDetail">
              <div style="color: #999">回滚部署</div>
              <div
                :style="[
                  'padding: 10px;max-width: 400px',
                  item.status == 0
                    ? 'border-left: 3px solid blue'
                    : item.status == 1
                    ? 'border-left: 3px solid green'
                    : 'border-left: 3px solid red',
                ]"
              >
                <div style="margin-top: 5px">
                  耗时：{{ item.duration / 1000 }}秒
                </div>
                <div style="margin-top: 5px">
                  日志：{{ item.log }}
                </div>
                <div style="margin-top: 5px">
                  状态：{{
                    item.status == 0
                      ? "运行中"
                      : item.status == 1
                      ? "运行成功"
                      : "运行失败"
                  }}
                </div>
              </div>
            </div>
        </div>
      </a-card>
      <a-card :bordered="false">
        <a-descriptions title="流水线信息" bordered :column="2" size="small">
          <a-descriptions-item label="ID">{{
            detailData.id ?? "-"
          }}</a-descriptions-item>
          <a-descriptions-item label="模板"
            ><a-button
              @click="toDevopsTemplate(detailData.templateId)"
              style="margin-left: -20px"
              type="link"
              >{{ detailData.templateName }}</a-button
            ></a-descriptions-item
          >
          <a-descriptions-item label="名称">{{
            detailData.name ?? "-"
          }}</a-descriptions-item>
          <a-descriptions-item label="备注">{{
            detailData.remark ?? "-"
          }}</a-descriptions-item>
          <a-descriptions-item label="创建时间">{{
            formatTime(detailData.createTime)
          }}</a-descriptions-item>
          <a-descriptions-item label="修改时间">{{
            formatTime(detailData.updateTime)
          }}</a-descriptions-item>
          <a-descriptions-item label="创建人">
            <a-space>
              <a-avatar :src="detailData.createAvatarUrl" size="small">{{
                detailData.createNickName?.[0]
              }}</a-avatar>
              <span>{{ detailData.createNickName ?? "-" }}</span>
            </a-space>
          </a-descriptions-item>
          <a-descriptions-item label="修改人">
            <a-space>
              <a-avatar :src="detailData.updateAvatarUrl" size="small">{{
                detailData.updateNickName?.[0]
              }}</a-avatar>
              <span>{{ detailData.updateNickName ?? "-" }}</span>
            </a-space>
          </a-descriptions-item>
          <a-descriptions-item label="最后运行人">
            <a-space>
              <a-avatar :src="detailData.lastRunAvatarUrl" size="small">{{
                detailData.lastRunNickName?.[0]
              }}</a-avatar>
              <span>{{ detailData.lastRunNickName ?? "-" }}</span>
            </a-space>
          </a-descriptions-item>
          <a-descriptions-item label="最后运行时间">{{
            formatTime(detailData.lastRunTime)
          }}</a-descriptions-item>
          <a-descriptions-item label="运行次数">{{
            detailData.runNumber ?? 0
          }}</a-descriptions-item>
          <a-descriptions-item label="最后结果">
            <a-tag v-if="detailData.runResult === true" color="success"
              >成功</a-tag
            >
            <a-tag v-else-if="detailData.runResult === false" color="error"
              >失败</a-tag
            >
            <a-tag v-else>未知</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="运行状态">
            <a-badge
              :status="
                detailData.status === 0
                  ? 'processing'
                  : detailData.status === 1
                  ? 'success'
                  : detailData.status === 2
                  ? 'error'
                  : detailData.status === 3
                  ? 'default'
                  : 'warning'
              "
              :text="
                detailData.status === 0
                  ? '运行中'
                  : detailData.status === 1
                  ? '运行成功'
                  : detailData.status === 2
                  ? '运行失败'
                  : detailData.status === 3
                  ? '取消'
                  : '等待中'
              "
            />
          </a-descriptions-item>
          <a-descriptions-item label="运行分支">{{
            detailData.branch ?? "-"
          }}</a-descriptions-item>
          <a-descriptions-item label="持续时间(ms)">{{
            detailData.durationTime ?? "-"
          }}</a-descriptions-item>
          <a-descriptions-item label="开始时间">{{
            formatTime(detailData.startTime)
          }}</a-descriptions-item>
          <a-descriptions-item label="运行备注">{{
            detailData.logRemark ?? "-"
          }}</a-descriptions-item>
          <a-descriptions-item label="备份文件">{{
            detailData.backFile ?? "-"
          }}</a-descriptions-item>
        </a-descriptions>
      </a-card>
    </div>

    <div v-else-if="activeTab === 'history'" class="tab-content">
      <a-card title="运行历史记录" :bordered="true">
        <a-table
          :columns="historyColumns"
          :data-source="historyList"
          :pagination="false"
          :loading="historyLoading"
          row-key="id"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <a-tag
                :color="
                  record.status === 0
                    ? 'processing'
                    : record.status === 1
                    ? 'success'
                    : record.status === 2
                    ? 'error'
                    : record.status === 3
                    ? 'default'
                    : 'warning'
                "
              >
                {{
                  record.status === 0
                    ? "运行中"
                    : record.status === 1
                    ? "运行成功"
                    : record.status === 2
                    ? "运行失败"
                    : record.status === 3
                    ? "取消"
                    : "等待中"
                }}
              </a-tag>
            </template>
            <template v-else-if="column.key === 'runUser'">
              <a-space>
                <a-avatar :src="record.avatarUrl" size="small">
                  {{ record.nickName?.[0] || "-" }}
                </a-avatar>
                <span>{{ record.nickName || "-" }}</span>
              </a-space>
            </template>
            <template v-else-if="column.key === 'startTime'">
              {{ formatTime(record.startTime) }}
            </template>
            <template v-else-if="column.key === 'durationTime'">
              {{ record.durationTime ? `${record.durationTime}ms` : "-" }}
            </template>

            <template v-else-if="column.key === 'detail'">
              <div class="stage-info">
                <div
                  style="width: 80px"
                  v-for="(step, index) in record.runDetail"
                  :key="index"
                >
                  <a-tooltip placement="top">
                    <template #title>
                      <span>{{ step.name }}</span>
                    </template>
                    <div
                      style="
                        width: 60px;
                        overflow-x: hidden;
                        text-overflow: ellipsis;
                        text-wrap: noWrap;
                      "
                    >
                      {{ step.name }}
                    </div>
                  </a-tooltip>
                  <div
                    style="
                      width: 100%;
                      border-top: 1px solid #ccc;
                      position: relative;
                      margin-top: 10px;
                      display: flex;
                    "
                  >
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <div
                      style="
                        width: 7px;
                        height: 7px;
                        background-color: red;
                        border-radius: 100px;
                        position: absolute;
                        top: -4px;
                        left: -5px;
                      "
                    ></div>
                    <a-tooltip v-if="step.status == 0" placement="top">
                      <template #title>
                        <span>运行中</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: blue;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 1" placement="top">
                      <template #title>
                        <span>运行成功</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: green;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 2" placement="top">
                      <template #title>
                        <span>运行失败</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: red;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 3" placement="top">
                      <template #title>
                        <span>取消</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: #999;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 4" placement="top">
                      <template #title>
                        <span>等待中</span>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: orange;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 5" placement="top">
                      <template #title>
                        <div>
                          <span>分支冲突</span>
                          <div
                            @click="handleMergeConflict(record)"
                            style="
                              color: red;
                              margin-top: 10px;
                              cursor: pointer;
                            "
                          >
                            解决合并冲突
                          </div>
                        </div>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: orange;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                    <a-tooltip v-if="step.status == 6" placement="top">
                      <template #title>
                        <div>
                          <span>人工认证</span>
                        </div>
                      </template>
                      <div
                        style="
                          width: 7px;
                          height: 7px;
                          background-color: orange;
                          border-radius: 100px;
                          position: absolute;
                          top: -4px;
                          left: -5px;
                        "
                      ></div>
                    </a-tooltip>
                  </div>
                </div>
              </div>
            </template>

            <template v-else-if="column.key === 'action'">
              <a-button type="link" size="small" @click="viewLogDetail(record)">
                查看
              </a-button>
              <a-button
                type="link"
                size="small"
                v-if="record.backFile"
                @click="showBackPipeline(record)"
              >
                回滚
              </a-button>
            </template>
          </template>
        </a-table>

        <div class="pagination-wrapper">
          <a-pagination
            v-model:current="historyQuery.historyPageNum"
            v-model:page-size="historyQuery.historyPageSize"
            :total="historyTotal"
            :show-size-changer="true"
            :show-quick-jumper="true"
            :show-total="
              (total:any, range:any) =>
                `共 ${total} 条记录，当前第 ${range[0]}-${range[1]} 条`
            "
            @change="handleHistoryPageChange"
            @show-size-change="handleHistorySizeChange"
          />
        </div>
      </a-card>
    </div>

    <a-modal
      okText="确定"
      cancelText="取消"
      v-model:open="backFlag"
      title="部署回滚"
      @ok="backPipelineHandle"
      style="width: 1000px"
      :confirmLoading="backLoad"
    >
      <a-form :model="backData">
        <div style="display: flex; justify-content: end; margin-bottom: 15px">
          <a-button
            @click="saveAs(backFile.fileUrl, backFile.originalName)"
            type="link"
            >下载部署文件</a-button
          >
        </div>
        <a-form-item label="拷贝目录">
          <a-input
            v-model:value="backData.catalog"
            placeholder="请输入拷贝目录"
          />
        </a-form-item>
        <a-form-item label="拷贝文件名称">
          <a-input
            v-model:value="backData.fileName"
            placeholder="请输入拷贝文件名称"
          />
        </a-form-item>
        <a-form-item label="回滚命令">
          <a-textarea
            v-model:value="backData.script"
            :rows="15"
            placeholder="请输入回滚命令"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.devops-detail-layout {
  background-color: #fff;
  padding: 20px;
  border-radius: 4px;
}

.tab-container {
  background-color: #fff;
}

.tab-content {
  min-height: 200px;
}

.pagination-wrapper {
  margin-top: 16px;
  text-align: right;
}

.stage-info {
  font-size: 12px;
  display: flex;
}
</style>
