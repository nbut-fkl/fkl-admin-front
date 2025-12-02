<script setup>
import { ref, reactive, onMounted } from "vue";
import { message, Modal } from "ant-design-vue";
import { h, resolveComponent } from "vue";
import {
  PlusOutlined,
  DeleteOutlined,
  ImportOutlined,
  EditOutlined,
  MoreOutlined,
  ReloadOutlined,
  SearchOutlined,
  RestOutlined,
  ExportOutlined,
  FullscreenOutlined,
  SettingOutlined,
  FullscreenExitOutlined,
} from "@ant-design/icons-vue";
import {
  getUsersList,
  deleteUser,
  saveUsers,
  resetPwd,
  exportUsers,
} from "@/api/users";
import { getRolesList } from "@/api/roles.ts";
import { useUserStore } from "@/stores/users";
import { getImportTemplate } from "@/api/common";
import { useCommonStore } from "@/stores/common";
import dayjs from 'dayjs'

const commonStore = useCommonStore();
const userStore = useUserStore();
const usersList = ref([]);
const loading = ref(false);
const selectedRowKeys = ref([]);
const pagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total) => `共 ${total} 条记录`,
});
const rolesList = ref([]);

// 弹窗相关
const userModalVisible = ref(false);
const userModalTitle = ref("");
const userFormRef = ref();
const userForm = reactive({
  id: null,
  username: "",
  nickName: "",
  email: "",
  phone: "",
  avatarUrl: "",
  avatarType: 1,
  disabled: false,
  birthday: null,
  gender: null,
  description: "",
  roleIds: [],
  password: "",
});
const headers = ref({});

// 表单验证规则
const userFormRules = {
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    {
      min: 3,
      max: 20,
      message: "用户名长度在 3 到 20 个字符",
      trigger: "blur",
    },
  ],
  nickName: [{ required: true, message: "请输入昵称", trigger: "blur" }],
  email: [
    { required: true, message: "请输入邮箱", trigger: "blur" },
    { type: "email", message: "请输入正确的邮箱格式", trigger: "blur" },
  ],
  phone: [
    { required: true, message: "请输入手机号", trigger: "blur" },
    {
      pattern: /^1[3-9]\d{9}$/,
      message: "请输入正确的手机号格式",
      trigger: "blur",
    },
  ],
  password: [
    { required: true, message: "请输入密码", trigger: "blur" },
    { min: 6, message: "密码长度不能少于6位", trigger: "blur" },
  ],
};

// 搜索表单
const searchForm = reactive({
  pageNum: 1,
  pageSize: 20,
  username: "",
  nickName: "",
  gender: null,
});

// 性别选项
const genderOptions = [
  { label: "男", value: 1 },
  { label: "女", value: 2 },
];

// 表格列配置
const columns = [
  {
    title: "用户名",
    dataIndex: "username",
    key: "username",
    width: 120,
  },
  {
    title: "昵称",
    dataIndex: "nickName",
    key: "nickName",
    width: 120,
  },
  {
    title: "邮箱",
    dataIndex: "email",
    key: "email",
    width: 180,
  },
  {
    title: "手机号",
    dataIndex: "phone",
    key: "phone",
    width: 130,
  },
  {
    title: "性别",
    dataIndex: "gender",
    key: "gender",
    width: 80,
    customRender: ({ text }) => {
      return text === 1 ? "男" : text === 2 ? "女" : "未知";
    },
  },
  {
    title: "状态",
    dataIndex: "disabled",
    key: "disabled",
    width: 80,
    customRender: ({ text }) => {
      return text ? "禁用" : "启用";
    },
  },
  {
    title: "登录次数",
    dataIndex: "loginCount",
    key: "loginCount",
    width: 100,
  },
  {
    title: "最后登录时间",
    dataIndex: "lastLoginTime",
    key: "lastLoginTime",
    width: 180,
  },
  {
    title: "创建时间",
    dataIndex: "createTime",
    key: "createTime",
    width: 180,
  },
  {
    title: "操作",
    key: "action",
    width: 150,
    fixed: "right",
  },
];

// 获取用户列表
const handleUserList = async () => {
  loading.value = true;
  try {
    const params = {
      ...searchForm,
      pageNum: pagination.current,
      pageSize: pagination.pageSize,
    };
    const data = await getUsersList(params);
    usersList.value = data.dataList || [];
    pagination.total = data.total || 0;
  } catch (error) {
    message.error("获取用户列表失败");
    console.error(error);
  } finally {
    loading.value = false;
  }
};

// 搜索
const handleSearch = () => {
  pagination.current = 1;
  handleUserList();
};

// 重置搜索
const handleReset = () => {
  searchForm.username = "";
  searchForm.nickName = "";
  searchForm.gender = null;
  pagination.current = 1;
  handleUserList();
};

// 分页变化
const handleTableChange = (pag) => {
  pagination.current = pag.current;
  pagination.pageSize = pag.pageSize;
  handleUserList();
};

// 选择行变化
const onSelectChange = (keys) => {
  selectedRowKeys.value = keys;
};

// 删除用户
const handleDelete = (id) => {
  Modal.confirm({
    title: "确认删除",
    content: "确定要删除这个用户吗？此操作不可恢复。",
    okText: "确定",
    cancelText: "取消",
    onOk: async () => {
      try {
        loading.value = true;
        await deleteUser(id);
        message.success("删除成功");
        handleUserList();
        loading.value = true;
      } catch (error) {
        loading.value = true;
        message.error("删除失败");
        console.error(error);
      }
    },
  });
};

// 重置密码
const handleResetPassword = (id) => {
  resetPwdUserId.value = id;
  resetPwdForm.password = "";
  resetPwdModalVisible.value = true;
};

// 重置表单
const resetUserForm = () => {
  userForm.id = null;
  userForm.username = "";
  userForm.nickName = "";
  userForm.email = "";
  userForm.phone = "";
  userForm.avatarUrl = "";
  userForm.avatarType = 1;
  userForm.disabled = false;
  userForm.birthday = null;
  userForm.gender = null;
  userForm.description = "";
  userForm.roleIds = [];
  userForm.password = "";
};

// 添加用户
const handleAdd = () => {
  resetUserForm();
  userModalTitle.value = "添加用户";
  userModalVisible.value = true;
};

// 编辑用户
const handleEdit = (user) => {
  resetUserForm();
  userModalTitle.value = "修改用户";
  userModalVisible.value = true;

  // 填充表单数据
  Object.assign(userForm, {
    id: user.id,
    username: user.username,
    nickName: user.nickName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    avatarType: user.avatarType,
    disabled: user.disabled,
    birthday: user.birthday ? dayjs(user.birthday) : null,
    gender: user.gender,
    description: user.description,
    roleIds: user.roleIds || [],
  });
};

// 提交表单
const handleSubmit = async () => {
  try {
    await userFormRef.value.validate();

    loading.value = true;
    const submitData = { ...userForm };
    await saveUsers(submitData);
    userModalVisible.value = false;
    handleUserList();
    message.success("操作成功");
    loading.value = false;
  } catch (error) {
    loading.value = false;
    console.error("表单验证失败:", error);
  }
};

// 取消操作
const handleCancel = () => {
  userModalVisible.value = false;
  resetUserForm();
};

// 获得角色列表
const handleRoles = async () => {
  rolesList.value = await getRolesList({});
};

const beforeUploadAvatar = (file) => {
  const isValidType = ["image/jpeg", "image/png", "image/gif"].includes(
    file.type
  );
  if (!isValidType) {
    message.error("只能上传 JPG/PNG/GIF 格式的图片!");
    return false;
  }
  const isValidSize = file.size / 1024 / 1024 <= 2;
  if (!isValidSize) {
    message.error("图片大小不能超过 2MB!");
    return false;
  }

  return true;
};

const handleAvatarChange = (info) => {
  if (info.file.response) {
    const result = info.file.response;
    if (result.code == 200) {
      userForm.avatarUrl = result.data.fileUrl;
      userForm.avatarType = 1;
      message.success("上传成功");
    } else {
      message.error("上传失败");
    }
  }
};

// 重置密码弹窗相关
const resetPwdModalVisible = ref(false);
const resetPwdUserId = ref(null);
const resetPwdFormRef = ref();
const resetPwdForm = reactive({
  password: "",
});
const resetPwdFormRules = {
  password: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { min: 6, message: "密码长度不能少于6位", trigger: "blur" },
  ],
};
const handleResetPwdSubmit = async () => {
  await resetPwdFormRef.value.validate();
  try {
    loading.value = true;
    await resetPwd({
      userId: resetPwdUserId.value,
      password: resetPwdForm.password,
    });
    message.success("密码重置成功");
    resetPwdModalVisible.value = false;
    loading.value = false;
  } catch (error) {
    loading.value = false;
    message.error("密码重置失败");
    console.error(error);
  }
};

// 导入弹窗相关
const importModalVisible = ref(false);
const importFileList = ref([]);

// 下载模板（假逻辑）
const handleDownloadTemplate = async () => {
  const fileUrl = await getImportTemplate("user");
  window.open(fileUrl, "_blank");
};

// 上传前校验文件类型
const beforeImportUpload = (file) => {
  const isExcel =
    file.type === "application/vnd.ms-excel" ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (!isExcel) {
    message.error("只能上传 xls、xlsx 格式的文件!");
    return false;
  }
  return true;
};

// 上传变更
const handleImportChange = (info) => {
  importModalVisible.value = false;
  console.log(info);
  loading.value = true;
  if (info.file.status === "done") {
    const fileUrl = info.file.response.data;
    if (fileUrl) {
      message.warning("部分导入错误，请见excel文件");
      window.open(fileUrl, "_blank");
    } else {
      message.success("导入成功");
    }
    loading.value = false;
    handleUserList();
    importFileList.value = [];
  } else if (info.file.status === "error") {
    loading.value = false;
    message.error("导入失败");
  }
};

const exportHandle = async () => {
  const data = await exportUsers();
  window.open(data, "_blank");
};

const settingHandle = () => {
  message.warning("功能开发中");
};

const fullscreenHandle = async () => {
  commonStore.setContentFullScreen(!commonStore.contentFullScreen);
};

onMounted(() => {
  handleUserList();
  handleRoles();
  headers.value = {
    Satoken: userStore.token,
  };
});
</script>

<template>
  <div>
    <!-- 搜索区域 -->
    <div class="search-card" :bordered="false">
      <a-form layout="inline" :model="searchForm">
        <a-form-item label="用户名">
          <a-input
            v-model:value="searchForm.username"
            placeholder="请输入用户名"
            allow-clear
            style="width: 200px"
          />
        </a-form-item>
        <a-form-item label="用户昵称">
          <a-input
            v-model:value="searchForm.nickName"
            placeholder="请输入用户昵称"
            allow-clear
            style="width: 200px"
          />
        </a-form-item>
        <a-form-item label="性别">
          <a-select
            v-model:value="searchForm.gender"
            placeholder="请选择性别"
            style="width: 120px"
            allow-clear
          >
            <a-select-option
              v-for="option in genderOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch">
            <SearchOutlined />
            查询
          </a-button>
          <a-button style="margin-left: 8px" @click="handleReset">
            <RestOutlined />
            重置
          </a-button>
        </a-form-item>
      </a-form>
    </div>

    <!-- 操作按钮区域 -->
    <div  style="display: flex;justify-content: space-between;" :bordered="false">
      <div class="action-buttons">
        <a-button type="primary" @click="handleAdd">
          <PlusOutlined />
          添加
        </a-button>
        <a-button @click="importModalVisible = true">
          <ImportOutlined />
          导入
        </a-button>
      </div>
      <div style="margin-top: 0px">
        <a-tooltip title="刷新">
          <a-button
            type="text"
            shape="circle"
            :icon="h(ReloadOutlined)"
            @click="handleUserList"
            style="margin-right: 8px"
          />
        </a-tooltip>
        <a-tooltip title="导出">
          <a-button
            @click="exportHandle"
            type="text"
            shape="circle"
            :icon="h(ExportOutlined)"
            style="margin-right: 8px"
          />
        </a-tooltip>
        <a-tooltip title="设置">
          <a-button
            @click="settingHandle"
            type="text"
            shape="circle"
            :icon="h(SettingOutlined)"
            style="margin-right: 8px"
          />
        </a-tooltip>
        <a-tooltip :title="commonStore.contentFullScreen ? '退出全屏' : '全屏'">
          <a-button
            @click="fullscreenHandle"
            type="text"
            shape="circle"
            :icon="
              h(
                commonStore.contentFullScreen
                  ? FullscreenExitOutlined
                  : FullscreenOutlined
              )
            "
          />
        </a-tooltip>
      </div>
    </div>

    <!-- 表格区域 -->
    <div :bordered="false">
      <a-table
        :columns="columns"
        :data-source="usersList"
        :loading="loading"
        :pagination="pagination"
        :row-selection="{
          selectedRowKeys: selectedRowKeys,
          onChange: onSelectChange,
        }"
        :scroll="{ x: 1200 }"
        @change="handleTableChange"
        row-key="id"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <div style="display: flex; gap: 8px">
              <a-button type="link" size="small" @click="handleEdit(record)">
                <EditOutlined />
                修改
              </a-button>
              <a-dropdown>
                <a-button type="link" size="small">
                  <MoreOutlined />
                  更多
                </a-button>
                <template #overlay>
                  <a-menu>
                    <a-menu-item @click="handleResetPassword(record.id)">
                      <ReloadOutlined />
                      重置密码
                    </a-menu-item>
                    <a-menu-item @click="handleDelete(record.id)">
                      <DeleteOutlined />
                      删除用户
                    </a-menu-item>
                  </a-menu>
                </template>
              </a-dropdown>
            </div>
          </template>
        </template>
      </a-table>
    </div>

    <!-- 用户表单弹窗 -->
    <a-modal
      v-model:open="userModalVisible"
      :title="userModalTitle"
      width="600px"
      @ok="handleSubmit"
      @cancel="handleCancel"
      :confirm-loading="loading"
      okText="确认"
      cancelText="取消"
    >
      <a-form
        ref="userFormRef"
        :model="userForm"
        :rules="userFormRules"
        layout="vertical"
      >
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="用户名" name="username">
              <a-input
                v-model:value="userForm.username"
                placeholder="请输入用户名"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="昵称" name="nickName">
              <a-input
                v-model:value="userForm.nickName"
                placeholder="请输入昵称"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="邮箱" name="email">
              <a-input
                v-model:value="userForm.email"
                placeholder="请输入邮箱"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="手机号" name="phone">
              <a-input
                v-model:value="userForm.phone"
                placeholder="请输入手机号"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="性别" name="gender">
              <a-select
                v-model:value="userForm.gender"
                placeholder="请选择性别"
              >
                <a-select-option
                  v-for="option in genderOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="生日" name="birthday">
              <a-date-picker
                v-model:value="userForm.birthday"
                placeholder="请选择生日"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="头像" name="avatarUrl">
              <a-upload
                v-model:file-list="fileList"
                name="file"
                :multiple="false"
                :show-upload-list="false"
                action="/api/v1/common/upload"
                :headers="headers"
                :beforeUpload="beforeUploadAvatar"
                @change="handleAvatarChange"
                class="avatar-uploader"
              >
                <div class="avatar-box">
                  <a-avatar
                    v-if="userForm.avatarUrl"
                    :src="userForm.avatarUrl"
                    :size="96"
                    style="border-radius: 50%"
                  />
                  <div v-else class="avatar-placeholder">
                    <plus-outlined style="font-size: 32px; color: #999" />
                  </div>
                  <div class="avatar-hover">更换头像</div>
                </div>
              </a-upload>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="是否禁用" name="disabled">
              <a-switch
                v-model:checked="userForm.disabled"
                :checked-children="'禁用'"
                :un-checked-children="'启用'"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item label="角色" name="roleIds">
          <a-select
            v-model:value="userForm.roleIds"
            mode="multiple"
            placeholder="请选择角色"
            style="width: 100%"
          >
            <a-select-option
              v-for="role in rolesList"
              :key="role.id"
              :value="role.id"
            >
              {{ role.roleName }}
            </a-select-option>
          </a-select>
        </a-form-item>

        <a-form-item v-if="!userForm.id" label="密码" name="password">
          <a-input-password
            v-model:value="userForm.password"
            placeholder="请输入密码"
            style="width: 100%"
          />
        </a-form-item>

        <a-form-item label="描述" name="description">
          <a-textarea
            v-model:value="userForm.description"
            placeholder="请输入描述"
            :rows="3"
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal
      v-model:open="resetPwdModalVisible"
      title="重置密码"
      @ok="handleResetPwdSubmit"
      @cancel="resetPwdModalVisible = false"
      okText="确认"
      cancelText="取消"
    >
      <a-form
        ref="resetPwdFormRef"
        :model="resetPwdForm"
        :rules="resetPwdFormRules"
        layout="vertical"
      >
        <a-form-item label="新密码" name="password">
          <a-input-password
            v-model:value="resetPwdForm.password"
            placeholder="请输入新密码"
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal
      v-model:open="importModalVisible"
      title="导入用户"
      :footer="null"
      @cancel="importModalVisible = false"
      :confirmLoading="loading"
    >
      <a-upload-dragger
        v-model:file-list="importFileList"
        name="file"
        :multiple="false"
        :show-upload-list="false"
        :beforeUpload="beforeImportUpload"
        action="/api/v1/users/import"
        :headers="headers"
        @change="handleImportChange"
        :accept="'.xls,.xlsx'"
      >
        <p class="ant-upload-drag-icon">
          <ImportOutlined style="font-size: 32px; color: #1890ff" />
        </p>
        <p class="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p class="ant-upload-hint">仅支持 xls、xlsx 格式文件</p>
      </a-upload-dragger>
      <div style="margin-top: 16px; text-align: right">
        <a-button @click="handleDownloadTemplate" type="link"
          >下载模板</a-button
        >
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.search-card {
  margin-bottom: 16px;
  padding: 16px;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.action-card {
  margin-bottom: 16px;
  padding: 16px;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.ant-table-wrapper {
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.avatar-uploader {
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar-uploader .avatar-box {
  position: relative;
  width: 96px;
  height: 96px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar-uploader .ant-avatar,
.avatar-uploader .avatar-placeholder {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: #fafafa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  color: #999;
  border: 1px dashed #d9d9d9;
  transition: border-color 0.3s;
  overflow: hidden;
}
.avatar-uploader .avatar-placeholder {
  background: #fafafa;
}
.avatar-uploader .avatar-hover {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.4);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  border-radius: 50%;
  font-size: 14px;
  transition: opacity 0.3s;
  pointer-events: none;
}
.avatar-uploader .avatar-box:hover .avatar-hover {
  opacity: 1;
  pointer-events: auto;
}
.avatar-uploader .avatar-box:hover .ant-avatar,
.avatar-uploader .avatar-box:hover .avatar-placeholder {
  border-color: #1890ff;
}
</style>
