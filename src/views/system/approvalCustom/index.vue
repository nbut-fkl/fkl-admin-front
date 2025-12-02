<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { getApprovalCustomDetail } from "@/api/approvalCustom";
import {
  Tabs,
  Table,
  Button,
  Select,
  Space,
  Tag,
  message,
  Card,
  Row,
  Col,
  Input,
  Switch,
  Popconfirm,
  Modal,
  Form,
} from "ant-design-vue";
import {
  PlusOutlined,
  DeleteOutlined,
  DragOutlined,
  EditOutlined,
} from "@ant-design/icons-vue";
import _ from "lodash";
import { saveApprovalCustomConfigData } from "@/api/approvalCustom.ts";
import {
  createApprovalCustomApplication,
  listApprovalCustomApplication,
  cancelApprovalCustomApplication,
  removeApprovalCustomApplication,
} from "@/api/approvalCustomApplication";
import { useUserStore } from "@/stores/users";
listApprovalCustomApplication;
import {
  listApprovalCustomApproval,
  approvalCustomApproval,
} from "@/api/approvalCustomApproval";

const userStore = useUserStore();
const route = useRoute();
const menuPath = ref("");
const approvalCustomData: any = ref(null);
const formDataList: any = ref([]);
const createTableDataList: any = ref([]);
const approvalTableDataList: any = ref([]);

// 当前激活的tab
const activeTab = ref("application");
// 获取状态颜色的函数
const getStatusColor = (status: string) => {
  const statusMap: Record<string, string> = {
    待审核: "processing",
    审核通过: "success",
    审核拒绝: "error",
    已结束: "default",
  };
  return statusMap[status] || "default";
};
// 审核状态选项
const auditStatusOptions = [
  { label: "待审核", value: 0 },
  { label: "审核通过", value: 1 },
  { label: "审核拒绝", value: 2 },
  { label: "已结束", value: 3 },
];

// 表单类型选项
const formTypeOptions = [
  { label: "文本框", value: 1 },
  { label: "下拉框", value: 2 },
  { label: "日期", value: 3 },
  { label: "时间", value: 4 },
  { label: "日期时间", value: 5 },
  { label: "多行文本框", value: 6 },
  { label: "日期时间范围选择", value: 7 },
  { label: "文件", value: 8 },
  { label: "数字", value: 9 },
  { label: "金额", value: 10 },
];

// 表格类型选项
const tableTypeOptions = [
  { label: "文本", value: 1 },
  { label: "创建table中的操作", value: 2 },
  { label: "审批table中的操作", value: 3 },
  { label: "标签", value: 4 },
];

// 编辑相关状态
const editModalVisible = ref(false);
const editFormData: any = ref({});
const editFormType: any = ref(""); // 'form', 'createTable', 'approvalTable'
const editIndex = ref(-1);
const editForm = ref();

// 表单验证规则
const formRules = {
  field: [
    { required: true, message: "请输入字段名" },
    {
      validator: (rule: any, value: string) => {
        if (!value) return Promise.resolve();

        let currentList: any = [];
        if (editFormType.value === "form") {
          currentList = formDataList.value;
        } else if (editFormType.value === "createTable") {
          currentList = createTableDataList.value;
        } else if (editFormType.value === "approvalTable") {
          currentList = approvalTableDataList.value;
        }

        const duplicateIndex = currentList.findIndex(
          (item: any, index: number) =>
            item.field === value && index !== editIndex.value
        );

        if (duplicateIndex !== -1) {
          return Promise.reject("字段名已存在，请使用其他名称");
        }

        return Promise.resolve();
      },
    },
  ],
  label: [{ required: true, message: "请输入标签名" }],
  type: [{ required: true, message: "请选择类型" }],
};

const getApprovalCustomByPath = async () => {
  approvalCustomData.value = await getApprovalCustomDetail(
    null,
    menuPath.value
  );
  rules.value = approvalCustomData.value.configData.form.reduce(
    (acc: any, x: any) => {
      if (x.required) {
        acc[x.field] = [
          {
            required: true,
            message: "请输入 " + x.label,
            trigger: "blur", // 可选：触发时机，适用于表单
          },
        ];
      }
      return acc;
    },
    {}
  );
  applicationQuery.value.customId = approvalCustomData.value.id;
  getApplicationList();
};

// tab栏目切换
const activeChange = () => {
  if (activeTab.value == "application") {
    getApplicationList();
  } else if (activeTab.value == "my-approval") {
    getApprovalCustomApprovalList();
  } else if (activeTab.value == "approval-flow") {
    // 如果有配置数据则使用，否则使用默认示例数据
    if (approvalCustomData.value?.configData) {
      const configData = approvalCustomData.value.configData;
      formDataList.value = _.cloneDeep(configData.form);
      createTableDataList.value = _.cloneDeep(configData.createTable);
      approvalTableDataList.value = _.cloneDeep(configData.approvalTable);
    }
  }
};

const applicationList = ref([]);
const applicationTotal = ref(0);
const applicationQuery = ref({
  customId: null,
  pageSize: 10,
  pageNum: 1,
});
const getApplicationList = async () => {
  try {
    const data = await listApprovalCustomApplication(applicationQuery.value);
    applicationList.value = data.dataList || [];
    applicationTotal.value = data.total || 0;
  } catch (error) {
    message.error("获取申请列表失败");
  }
};

// 添加配置项
const addConfigItem = (type: string) => {
  const newItem = {
    field: "",
    label: "",
    isFixed: false,
    type: 1,
    required: false,
  };

  if (type === "form") {
    newItem.required = false;
    formDataList.value.push(newItem);
    message.success("已添加表单字段");
  } else if (type === "createTable") {
    createTableDataList.value.push(newItem);
    message.success("已添加表格列");
  } else if (type === "approvalTable") {
    approvalTableDataList.value.push(newItem);
    message.success("已添加表格列");
  }

  // 自动打开编辑弹窗
  setTimeout(() => {
    editConfigItem(
      type,
      (type === "form"
        ? formDataList.value
        : type === "createTable"
        ? createTableDataList.value
        : approvalTableDataList.value
      ).length - 1
    );
  }, 100);
};

// 编辑配置项
const editConfigItem = (type: string, index: number) => {
  editFormType.value = type;
  editIndex.value = index;

  if (type === "form") {
    editFormData.value = _.cloneDeep(formDataList.value[index]);
  } else if (type === "createTable") {
    editFormData.value = _.cloneDeep(createTableDataList.value[index]);
  } else if (type === "approvalTable") {
    editFormData.value = _.cloneDeep(approvalTableDataList.value[index]);
  }

  editModalVisible.value = true;
};

// 根据标签名自动生成字段名建议
const generateFieldName = (label: string) => {
  if (!label) return "";

  // 移除特殊字符，转换为小写，用下划线连接
  return label
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "")
    .replace(/[\u4e00-\u9fa5]/g, (char) => {
      // 简单的中文转拼音映射（常用字段）
      const pinyinMap: Record<string, string> = {
        申请: "apply",
        原因: "reason",
        时间: "time",
        状态: "status",
        操作: "action",
        用户: "user",
        附件: "attachment",
        审核: "approval",
        创建: "create",
        开始: "start",
        结束: "end",
        金额: "amount",
        数量: "quantity",
        描述: "description",
        备注: "remark",
        类型: "type",
        名称: "name",
        编号: "code",
        日期: "date",
        文件: "file",
      };

      for (const [chinese, pinyin] of Object.entries(pinyinMap)) {
        if (label.includes(chinese)) {
          return pinyin;
        }
      }

      return char.charCodeAt(0).toString(16);
    })
    .toLowerCase();
};

// 删除配置项
const deleteConfigItem = (type: string, index: number) => {
  if (type === "form") {
    formDataList.value.splice(index, 1);
  } else if (type === "createTable") {
    createTableDataList.value.splice(index, 1);
  } else if (type === "approvalTable") {
    approvalTableDataList.value.splice(index, 1);
  }
  message.success("删除成功");
};

// 保存编辑
const saveEdit = async () => {
  try {
    await editForm.value.validate();

    if (editFormType.value === "form") {
      formDataList.value[editIndex.value] = _.cloneDeep(editFormData.value);
    } else if (editFormType.value === "createTable") {
      createTableDataList.value[editIndex.value] = _.cloneDeep(
        editFormData.value
      );
    } else if (editFormType.value === "approvalTable") {
      approvalTableDataList.value[editIndex.value] = _.cloneDeep(
        editFormData.value
      );
    }

    editModalVisible.value = false;
    message.success("保存成功");
  } catch (error) {
    console.error("表单验证失败:", error);
  }
};

// 取消编辑
const cancelEdit = () => {
  editModalVisible.value = false;
  editFormData.value = {};
  editFormType.value = "";
  editIndex.value = -1;
};

// 上移配置项
const moveUp = (type: string, index: number) => {
  if (index === 0) return;

  if (type === "form") {
    [formDataList.value[index], formDataList.value[index - 1]] = [
      formDataList.value[index - 1],
      formDataList.value[index],
    ];
  } else if (type === "createTable") {
    [createTableDataList.value[index], createTableDataList.value[index - 1]] = [
      createTableDataList.value[index - 1],
      createTableDataList.value[index],
    ];
  } else if (type === "approvalTable") {
    [
      approvalTableDataList.value[index],
      approvalTableDataList.value[index - 1],
    ] = [
      approvalTableDataList.value[index - 1],
      approvalTableDataList.value[index],
    ];
  }
};

// 下移配置项
const moveDown = (type: string, index: number) => {
  let list: any = [];
  if (type === "form") {
    list = formDataList.value;
  } else if (type === "createTable") {
    list = createTableDataList.value;
  } else if (type === "approvalTable") {
    list = approvalTableDataList.value;
  }

  if (index === list.length - 1) return;

  [list[index], list[index + 1]] = [list[index + 1], list[index]];
};

// 保存所有配置
const saveAllConfig = async () => {
  // 数据验证
  if (formDataList.value.length === 0) {
    message.error("请至少配置一个表单字段");
    return;
  }

  if (createTableDataList.value.length === 0) {
    message.error("请至少配置一个创建表格列");
    return;
  }

  if (approvalTableDataList.value.length === 0) {
    message.error("请至少配置一个审批表格列");
    return;
  }

  const list1 = formDataList.value.map((item: any) => item.field);
  const list2 = createTableDataList.value.map((item: any) => item.field);
  const list3 = approvalTableDataList.value.map((item: any) => item.field);
  if (
    formDataList.value.filter(
      (item: any, index: any) => list1.indexOf(item.field) !== index
    ).length
  ) {
    message.error(`创建申请的弹出框表单配置-存在重复的字段名`);
    return;
  }

  if (
    createTableDataList.value.filter(
      (item: any, index: any) => list2.indexOf(item.field) !== index
    ).length
  ) {
    message.error(`审批申请中表格配置-存在重复的字段名`);
    return;
  }

  if (
    approvalTableDataList.value.filter(
      (item: any, index: any) => list3.indexOf(item.field) !== index
    ).length
  ) {
    message.error(`我的审批中表格配置-存在重复的字段名`);
    return;
  }

  const data = {
    id: approvalCustomData.value.id,
    configData: {
      form: formDataList.value,
      createTable: createTableDataList.value,
      approvalTable: approvalTableDataList.value,
    },
  };
  await saveApprovalCustomConfigData(data);
  message.success("配置保存成功");
  getApprovalCustomByPath();
};

// -------------------------审批栏----------------------------
const formData: any = ref({});
const createApprovalVisible = ref(false);
const rules: any = ref({});
const formRef = ref(null);
const headers = ref({});
const formHandleOk = async () => {
  const data = _.cloneDeep(formData.value);
  approvalCustomData.value.configData.form.forEach((item: any) => {
    if (item.type == 8) {
      if (data[item.field]) {
        data[item.field] = data[item.field].map((x: any) => {
          return x.response.data;
        });
      }
    }
  });
  data.customId = approvalCustomData.value.id;
  await createApprovalCustomApplication(JSON.stringify(data));
  message.success("创建成功");
  createApprovalVisible.value = false;
  getApplicationList();
};

// 创建申请按钮点击事件
const handleCreateApplication = () => {
  createApprovalVisible.value = true;
};

const approvalFlag = ref(false);
const approvalData = ref({
  id: "",
  approvalFlag: false,
  attachment: [],
  reason: "",
});
const approvalReject = (id: any) => {
  approvalData.value.id = id;
  approvalData.value.approvalFlag = false;
  approvalFlag.value = true;
};
const approvalPass = (id: any) => {
  approvalData.value.id = id;
  approvalData.value.approvalFlag = true;
  approvalFlag.value = true;
};
const approvalHandle = async () => {
  const data: any = _.cloneDeep(approvalData.value);
  data.customId = approvalCustomData.value.id;
  if (data.attachment.length > 0) {
    data.attachment = data.attachment.map((item: any) => {
      return item.response.data;
    });
  }
  await approvalCustomApproval(data);
  message.success("操作成功");
  getApprovalCustomApprovalList();
  approvalFlag.value = false;
};

// ---------------------------审批应用列表------------------------------
const getCreateTableValue = (item: any, record: any) => {
  if (item.isFixed) {
    return record[item.field];
  } else {
    return record.configData[item.field];
  }
};
const cancelApplication = (id: any) => {
  Modal.confirm({
    title: "确定要取消申请吗？",
    okText: "确定",
    cancelText: "取消",
    content: "取消申请后需要重新提交申请",
    onOk: async () => {
      await cancelApprovalCustomApplication(id);
      message.success("取消成功");
      getApprovalCustomApprovalList();
    },
  });
};
const removeApplication = async (id: any) => {
  Modal.confirm({
    title: "确定要删除申请吗？",
    okText: "确定",
    cancelText: "取消",
    content: "删除申请后无法恢复",
    onOk: async () => {
      await removeApprovalCustomApplication(id);
      message.success("删除成功");
      getApprovalCustomApprovalList();
    },
  });
};

// ------------------------------我的审批列表--------------------------
// 选中的审核状态
const selectedAuditStatus = ref(0);
const approvalList = ref([]);
const approvalSelectChange = () => {
  getApprovalCustomApprovalList();
};
const getApprovalCustomApprovalList = async () => {
  approvalList.value = await listApprovalCustomApproval({
    customId: approvalCustomData.value.id,
    type: selectedAuditStatus.value,
  });
};
const getApprovalTableValue = (item: any, record: any) => {
  if (item.isFixed) {
    return record[item.field];
  } else {
    return record.configData[item.field];
  }
};

watch(
  () => route.fullPath,
  async (newList) => {
    menuPath.value = route.fullPath;
  await getApprovalCustomByPath();
  headers.value = {
    Satoken: userStore.token,
  };

  // 如果当前是审批流配置tab，初始化数据
  if (activeTab.value === "approval-flow") {
    activeChange();
  }
  },
  { immediate: true, deep: true }
)


onMounted(async () => {
  menuPath.value = route.fullPath;
  await getApprovalCustomByPath();
  headers.value = {
    Satoken: userStore.token,
  };

  // 如果当前是审批流配置tab，初始化数据
  if (activeTab.value === "approval-flow") {
    activeChange();
  }
});
</script>

<template>
  <div class="approval-container">
    <Tabs
      v-model:activeKey="activeTab"
      @change="activeChange"
      type="card"
      size="large"
    >
      <Tabs.TabPane key="application" tab="审批申请">
        <div class="tab-content">
          <div class="header-actions">
            <Button type="primary" @click="handleCreateApplication">
              创建申请
            </Button>
          </div>

          <Table
            :data-source="applicationList"
            :pagination="{
        current: applicationQuery.pageNum,
        pageSize: applicationQuery.pageSize,
        total: applicationTotal,
        showTotal: (total:any) => `共 ${total} 条`,
        onChange: (page:any, pageSize:any) => {
          applicationQuery.pageNum = page
          applicationQuery.pageSize = pageSize
          getApplicationList()
        }
      }"
            row-key="id"
            bordered
          >
            <Table.Column
              v-for="item in approvalCustomData?.configData.createTable"
              :title="item.label"
              :data-index="item.field"
              :key="item.field"
            >
              <template #default="{ record }">
                <div v-if="item.type == 1">
                  <!-- 文本 -->
                  {{ getCreateTableValue(item, record) }}
                </div>
                <div v-if="item.type == 2">
                  <a-button type="primary"> 详情 </a-button>
                  <a-button
                    style="margin-left: 10px"
                    v-if="!record.finish"
                    danger
                    @click="cancelApplication(record.id)"
                  >
                    取消
                  </a-button>
                  <a-button
                    style="margin-left: 10px"
                    v-if="record.finish"
                    danger
                    @click="removeApplication(record.id)"
                  >
                    删除
                  </a-button>
                </div>
                <div v-if="item.type == 4">
                  <!-- 标签 -->
                  <a-tag> {{ getCreateTableValue(item, record) }}</a-tag>
                </div>
              </template>
            </Table.Column>
          </Table>
        </div>
      </Tabs.TabPane>

      <Tabs.TabPane key="my-approval" tab="我的审批">
        <div class="tab-content">
          <div class="header-actions">
            <div class="filter-section">
              <span class="filter-label">审核状态：</span>
              <Select
                @change="approvalSelectChange"
                v-model:value="selectedAuditStatus"
                style="width: 150px"
                placeholder="请选择审核状态"
              >
                <Select.Option
                  v-for="option in auditStatusOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </Select.Option>
              </Select>
            </div>
          </div>

          <Table
            :data-source="approvalList"
            :pagination="false"
            row-key="id"
            bordered
          >
            <Table.Column
              v-for="item in approvalCustomData?.configData.approvalTable"
              :title="item.label"
              :data-index="item.field"
              :key="item.field"
            >
              <template #default="{ record }">
                <div v-if="item.type == 1">
                  <div style="display: flex" v-if="item.field == 'user'">
                    <a-avatar :src="record.applicationAvatarUrl" :size="32">
                    </a-avatar>
                    <div style="font-size: 19px">
                      {{ record.applicationNickName }}
                    </div>
                  </div>
                  <div v-else>
                    <!-- 文本 -->
                    {{ getApprovalTableValue(item, record) }}
                  </div>
                </div>
                <div v-if="item.type == 3">
                  <a-button type="primary"> 详情 </a-button>
                  <a-button
                    @click="approvalPass(record.id)"
                    style="margin-left: 10px"
                    v-if="record.statusCode == 0"
                    success
                  >
                    审核通过
                  </a-button>
                  <a-button
                    style="margin-left: 10px"
                    v-if="record.statusCode == 0"
                    danger
                    @click="approvalReject(record.id)"
                  >
                    审核通拒绝
                  </a-button>
                </div>
                <div v-if="item.type == 4">
                  <!-- 标签 -->
                  <a-tag> {{ getApprovalTableValue(item, record) }}</a-tag>
                </div>
              </template>
            </Table.Column>
          </Table>
        </div>
      </Tabs.TabPane>

      <Tabs.TabPane key="approval-flow" tab="审批流配置">
        <div class="tab-content">
          <div class="config-header">
            <h3>审批流配置</h3>
            <Button type="primary" @click="saveAllConfig">保存配置</Button>
          </div>

          <Row :gutter="24">
            <!-- 表单配置 -->
            <Col :span="8">
              <Card
                style="height: 72vh"
                title="创建申请的弹出框表单配置"
                size="small"
              >
                <template #extra>
                  <Button
                    type="primary"
                    size="small"
                    @click="addConfigItem('form')"
                    :disabled="formDataList.length >= 10"
                  >
                    <PlusOutlined />
                    添加字段
                  </Button>
                </template>

                <div class="config-list">
                  <div
                    v-for="(item, index) in formDataList"
                    :key="`form-${index}`"
                    class="config-item"
                  >
                    <div class="config-item-header">
                      <DragOutlined class="drag-icon" />
                      <span class="item-index">#{{ index + 1 }}</span>
                      <span class="item-label">{{
                        item.label || "未命名字段"
                      }}</span>
                      <Tag v-if="item.isFixed" color="blue">固定</Tag>
                      <Tag v-if="item.required" color="red">必填</Tag>
                    </div>

                    <div class="config-item-content">
                      <div class="field-info">
                        <span
                          class="field-name"
                          :class="{
                            'field-name-long': (item.field || '').length > 30,
                          }"
                        >
                          字段: {{ item.field || "未设置" }}
                          <span
                            v-if="(item.field || '').length > 30"
                            class="field-length-warning"
                            >(过长)</span
                          >
                        </span>
                        <span class="field-type">{{
                          formTypeOptions.find((t) => t.value === item.type)
                            ?.label || "未知类型"
                        }}</span>
                        <span
                          class="field-length"
                          :class="{
                            'field-length-warning':
                              (item.field || '').length > 30,
                          }"
                          >{{ (item.field || "").length }}/50</span
                        >
                      </div>

                      <div class="field-details">
                        <span class="field-required" v-if="item.required"
                          >必填</span
                        >
                        <span class="field-fixed" v-if="item.isFixed"
                          >固定</span
                        >
                      </div>

                      <div class="item-actions">
                        <Button
                          size="small"
                          @click="moveUp('form', index)"
                          :disabled="index === 0"
                        >
                          上移
                        </Button>
                        <Button
                          size="small"
                          @click="moveDown('form', index)"
                          :disabled="index === formDataList.length - 1"
                        >
                          下移
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          @click="editConfigItem('form', index)"
                        >
                          <EditOutlined />
                        </Button>
                        <Popconfirm
                          title="确定要删除这个字段吗？"
                          @confirm="deleteConfigItem('form', index)"
                          :disabled="item.isFixed"
                        >
                          <Button size="small" danger :disabled="item.isFixed">
                            <DeleteOutlined />
                          </Button>
                        </Popconfirm>
                      </div>
                    </div>
                  </div>

                  <div v-if="formDataList.length === 0" class="empty-config">
                    暂无配置，请添加字段
                  </div>
                </div>
              </Card>
            </Col>

            <!-- 创建表格配置 -->
            <Col :span="8">
              <Card
                style="height: 72vh"
                title="审批申请中表格配置"
                size="small"
              >
                <template #extra>
                  <Button
                    type="primary"
                    size="small"
                    @click="addConfigItem('createTable')"
                    :disabled="createTableDataList.length >= 10"
                  >
                    <PlusOutlined />
                    添加列
                  </Button>
                </template>

                <div class="config-list">
                  <div
                    v-for="(item, index) in createTableDataList"
                    :key="`createTable-${index}`"
                    class="config-item"
                  >
                    <div class="config-item-header">
                      <DragOutlined class="drag-icon" />
                      <span class="item-index">#{{ index + 1 }}</span>
                      <span class="item-label">{{
                        item.label || "未命名列"
                      }}</span>
                      <Tag v-if="item.isFixed" color="blue">固定</Tag>
                    </div>

                    <div class="config-item-content">
                      <div class="field-info">
                        <span
                          class="field-name"
                          :class="{
                            'field-name-long': (item.field || '').length > 30,
                          }"
                        >
                          字段: {{ item.field || "未设置" }}
                          <span
                            v-if="(item.field || '').length > 30"
                            class="field-length-warning"
                            >(过长)</span
                          >
                        </span>
                        <span class="field-type">{{
                          tableTypeOptions.find((t) => t.value === item.type)
                            ?.label || "未知类型"
                        }}</span>
                        <span
                          class="field-length"
                          :class="{
                            'field-length-warning':
                              (item.field || '').length > 30,
                          }"
                          >{{ (item.field || "").length }}/50</span
                        >
                      </div>

                      <div class="field-details">
                        <span class="field-fixed" v-if="item.isFixed"
                          >固定</span
                        >
                      </div>

                      <div class="item-actions">
                        <Button
                          size="small"
                          @click="moveUp('createTable', index)"
                          :disabled="index === 0"
                        >
                          上移
                        </Button>
                        <Button
                          size="small"
                          @click="moveDown('createTable', index)"
                          :disabled="index === createTableDataList.length - 1"
                        >
                          下移
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          @click="editConfigItem('createTable', index)"
                        >
                          <EditOutlined />
                        </Button>
                        <Popconfirm
                          title="确定要删除这一列吗？"
                          @confirm="deleteConfigItem('createTable', index)"
                          :disabled="item.isFixed"
                        >
                          <Button size="small" danger :disabled="item.isFixed">
                            <DeleteOutlined />
                          </Button>
                        </Popconfirm>
                      </div>
                    </div>
                  </div>

                  <div
                    v-if="createTableDataList.length === 0"
                    class="empty-config"
                  >
                    暂无配置，请添加列
                  </div>
                </div>
              </Card>
            </Col>

            <!-- 审批表格配置 -->
            <Col :span="8">
              <Card
                style="height: 72vh"
                title="我的审批中表格配置"
                size="small"
              >
                <template #extra>
                  <Button
                    type="primary"
                    size="small"
                    @click="addConfigItem('approvalTable')"
                    :disabled="approvalTableDataList.length >= 10"
                  >
                    <PlusOutlined />
                    添加列
                  </Button>
                </template>

                <div class="config-list">
                  <div
                    v-for="(item, index) in approvalTableDataList"
                    :key="`approvalTable-${index}`"
                    class="config-item"
                  >
                    <div class="config-item-header">
                      <DragOutlined class="drag-icon" />
                      <span class="item-index">#{{ index + 1 }}</span>
                      <span class="item-label">{{
                        item.label || "未命名列"
                      }}</span>
                      <Tag v-if="item.isFixed" color="blue">固定</Tag>
                    </div>

                    <div class="config-item-content">
                      <div class="field-info">
                        <span
                          class="field-name"
                          :class="{
                            'field-name-long': (item.field || '').length > 30,
                          }"
                        >
                          字段: {{ item.field || "未设置" }}
                          <span
                            v-if="(item.field || '').length > 30"
                            class="field-length-warning"
                            >(过长)</span
                          >
                        </span>
                        <span class="field-type">{{
                          tableTypeOptions.find((t) => t.value === item.type)
                            ?.label || "未知类型"
                        }}</span>
                        <span
                          class="field-length"
                          :class="{
                            'field-length-warning':
                              (item.field || '').length > 30,
                          }"
                          >{{ (item.field || "").length }}/50</span
                        >
                      </div>

                      <div class="field-details">
                        <span class="field-fixed" v-if="item.isFixed"
                          >固定</span
                        >
                      </div>

                      <div class="item-actions">
                        <Button
                          size="small"
                          @click="moveUp('approvalTable', index)"
                          :disabled="index === 0"
                        >
                          上移
                        </Button>
                        <Button
                          size="small"
                          @click="moveDown('approvalTable', index)"
                          :disabled="index === approvalTableDataList.length - 1"
                        >
                          下移
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          @click="editConfigItem('approvalTable', index)"
                        >
                          <EditOutlined />
                        </Button>
                        <Popconfirm
                          title="确定要删除这一列吗？"
                          @confirm="deleteConfigItem('approvalTable', index)"
                          :disabled="item.isFixed"
                        >
                          <Button size="small" danger :disabled="item.isFixed">
                            <DeleteOutlined />
                          </Button>
                        </Popconfirm>
                      </div>
                    </div>
                  </div>

                  <div
                    v-if="approvalTableDataList.length === 0"
                    class="empty-config"
                  >
                    暂无配置，请添加列
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </div>
      </Tabs.TabPane>
    </Tabs>

    <!-- 编辑配置项弹窗 -->
    <Modal
      v-model:open="editModalVisible"
      :title="`编辑${editFormType === 'form' ? '表单字段' : '表格列'}`"
      @ok="saveEdit"
      @cancel="cancelEdit"
      width="600px"
    >
      <Form
        ref="editForm"
        :model="editFormData"
        :rules="formRules"
        layout="vertical"
      >
        <Row :gutter="16">
          <Col :span="12">
            <Form.Item label="字段名" name="field">
              <Input
                v-model:value="editFormData.field"
                placeholder="请输入字段名"
                :disabled="editFormData.isFixed"
                :maxlength="50"
                show-count
              />
            </Form.Item>
          </Col>
          <Col :span="12">
            <Form.Item label="标签名" name="label">
              <Input
                v-model:value="editFormData.label"
                placeholder="请输入标签名"
                @blur="
                  () => {
                    if (!editFormData.field)
                      editFormData.field = generateFieldName(
                        editFormData.label
                      );
                  }
                "
                :maxlength="20"
                show-count
              />
            </Form.Item>
          </Col>
        </Row>

        <Row :gutter="16">
          <Col :span="12">
            <Form.Item label="类型" name="type">
              <Select
                v-model:value="editFormData.type"
                placeholder="请选择类型"
              >
                <Select.Option
                  v-for="option in editFormType === 'form'
                    ? formTypeOptions
                    : tableTypeOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <div class="form-help">
          <p>
            <strong>字段名说明：</strong
            >字段名用于后端API调用，建议使用英文，如：reason、attachment、status等
          </p>
          <p>
            <strong>标签名说明：</strong
            >标签名是用户界面上显示的名称，可以使用中文，如：申请原因、附件、状态等
          </p>
          <p v-if="editFormType === 'form'">
            <strong>类型说明：</strong
            >选择适合的输入控件类型，如文本、日期、文件上传等
          </p>
          <p v-else>
            <strong>类型说明：</strong
            >选择表格列显示的类型，如文本、标签、操作按钮等
          </p>
        </div>

        <Form.Item v-if="editFormType === 'form'" label="是否必填">
          <Switch v-model:checked="editFormData.required" />
          <span class="switch-label">必填字段</span>
        </Form.Item>
      </Form>
    </Modal>

    <!-- 创建申请弹窗 -->
    <a-modal
      okText="确定"
      cancelText="取消"
      v-model:open="createApprovalVisible"
      title="请假申请"
      @ok="formHandleOk"
    >
      <a-form :model="formData" :rules="rules" ref="formRef" layout="vertical">
        <a-form-item
          v-for="item in approvalCustomData.configData.form"
          :label="item.label"
          :name="item.field"
        >
          <!-- 单行文本框 -->
          <a-input
            v-if="item.type == 1"
            v-model:value="formData[item.field]"
            placeholder="请输入"
          />
          <!--多行文本框 -->
          <a-textarea
            v-if="item.type == 6"
            v-model:value="formData[item.field]"
            :rows="4"
            placeholder="请输入"
          />
          <!-- 文件上传 -->
          <a-upload
            v-if="item.type == 8"
            v-model:file-list="formData[item.field]"
            name="file"
            action="/api/v1/common/upload"
            :headers="headers"
            :multiple="true"
          >
            <a-button>
              <upload-outlined></upload-outlined>
              {{ item.label }}
            </a-button>
          </a-upload>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 审核弹窗 -->
    <a-modal
      okText="确定"
      cancelText="取消"
      v-model:open="approvalFlag"
      title="审核"
      @ok="approvalHandle"
    >
      <a-form :model="approvalData" layout="vertical">
        <a-form-item label="审核原因" name="reason">
          <a-textarea
            v-model:value="approvalData.reason"
            :rows="4"
            placeholder="请输入审核原因"
          />
        </a-form-item>
        <a-form-item label="审核附件" name="reason">
          <a-upload
            v-model:file-list="approvalData.attachment"
            name="file"
            action="/api/v1/common/upload"
            :headers="headers"
            :multiple="true"
          >
            <a-button>
              <upload-outlined></upload-outlined>
              上传附件
            </a-button>
          </a-upload>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.approval-container {
  background-color: #f5f5f5;
  min-height: 100vh;
}

.tab-content {
  background-color: white;
  padding: 20px;
  border-radius: 0 0 8px 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.header-actions {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.filter-label {
  font-size: 14px;
  color: #666;
}

/* 审批流配置样式 */
.config-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.config-header h3 {
  margin: 0;
  color: #262626;
  font-size: 18px;
  font-weight: 600;
}

.config-list {
  max-height: 65vh;
  overflow-y: auto;
}

.config-item {
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  margin-bottom: 12px;
  background-color: #fafafa;
  transition: all 0.3s ease;
}

.config-item:hover {
  border-color: #d9d9d9;
  background-color: #f5f5f5;
}

.config-item-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background-color: #f0f0f0;
  border-radius: 6px 6px 0 0;
}

.drag-icon {
  color: #999;
  cursor: move;
}

.item-index {
  background-color: #1890ff;
  color: white;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 10px;
  font-weight: bold;
  min-width: 20px;
  text-align: center;
}

.item-label {
  font-weight: 500;
  color: #262626;
  flex: 1;
}

.config-item-content {
  padding: 12px;
}

.field-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 12px;
  color: #666;
}

.field-name {
  font-weight: 500;
}

.field-name-long {
  color: #fa8c16;
  font-weight: 600;
}

.field-length-warning {
  color: #ff4d4f;
  font-size: 10px;
  margin-left: 4px;
  font-weight: normal;
}

.field-length {
  color: #8c8c8c;
  font-size: 10px;
  margin-left: 8px;
  background-color: #f5f5f5;
  padding: 2px 6px;
  border-radius: 4px;
}

.field-length.field-length-warning {
  color: #ff4d4f;
  background-color: #fff2f0;
  border: 1px solid #ffccc7;
}

.field-type {
  color: #1890ff;
  background-color: #e6f7ff;
  padding: 2px 6px;
  border-radius: 4px;
}

.field-details {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.field-required {
  background-color: #ff4d4f;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
}

.field-fixed {
  background-color: #1890ff;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
}

.item-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.empty-config {
  text-align: center;
  color: #999;
  padding: 40px 0;
  font-size: 14px;
}

.switch-label {
  margin-left: 8px;
  color: #666;
  font-size: 12px;
}

.form-help {
  background-color: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 16px;
}

.form-help p {
  margin: 4px 0;
  font-size: 12px;
  color: #52c41a;
  line-height: 1.5;
}

.form-help strong {
  color: #389e0d;
}

/* Tab样式优化 */
:deep(.ant-tabs-card > .ant-tabs-nav) {
  margin-bottom: 0;
}

:deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab) {
  background-color: #ffffff;
  border-color: #d9d9d9;
  color: #666;
  font-weight: 500;
  transition: all 0.3s ease;
  border-radius: 6px 6px 0 0;
  margin-right: 4px;
  padding: 12px 24px;
}

:deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab:hover) {
  background-color: #f0f8ff;
  border-color: #91d5ff;
  color: #1890ff;
}

:deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab-active) {
  background-color: #1890ff;
  border-color: #1890ff;
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.3);
}

:deep(.ant-tabs-card > .ant-tabs-nav .ant-tabs-tab-active:hover) {
  background-color: #40a9ff;
  border-color: #40a9ff;
  color: #ffffff;
}

:deep(.ant-tabs-content-holder) {
  border: 1px solid #d9d9d9;
  border-top: none;
  border-radius: 0 0 8px 8px;
}

:deep(.ant-tabs-tabpane) {
  padding: 0;
}

:deep(.ant-table-thead > tr > th) {
  background-color: #fafafa;
  font-weight: 600;
}

:deep(.ant-table-tbody > tr:hover > td) {
  background-color: #f5f5f5;
}

:deep(.ant-card-head) {
  background-color: #fafafa;
  border-bottom: 1px solid #f0f0f0;
}

:deep(.ant-card-body) {
  padding: 16px;
}
</style>
