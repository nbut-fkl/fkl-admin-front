<script setup lang="ts">
import { onMounted, ref, computed } from 'vue';
import { useUserStore } from '@/stores/users';
import {
  message,
  Modal,
  Button,
  Form,
  Input,
  Select,
  Switch,
  Space,
  Card,
  Row,
  Col,
  Divider,
  Tag,
  Spin,
  Checkbox,
  DatePicker
} from "ant-design-vue";
import { shareSpaceAction } from '@/api/shareSpace'
import { getRolesList } from '@/api/roles'
import { getUsersList } from '@/api/users'

const userStore = useUserStore();

// 响应式数据
const uploadModalVisible = ref(false)
const uploadList:any = ref([]);
const dataList:any = ref([])
const headers = ref({});
const prefix = ref('/')
const uploadPrefix = ref('/')

// 多选相关
const selectedFileIds = ref([])
const selectedFiles = ref([])
const selectAll = ref(false)

// 文件详情相关
const detailModalVisible = ref(false)
const currentFileDetail = ref(null)

// 修改文件相关
const editFileModalVisible = ref(false)
const editFileLoading = ref(false)
const editFileFormRef = ref();
const editFileFormData:any = ref({
  rolePermission: [],
  userPermission: [],
  isLock: false,
  remark: '',
  fileName: ''
});
const currentEditFile:any = ref(null)

// 新建文件夹相关
const createFolderModalVisible = ref(false)
const folderName = ref('')
const createFolderLoading = ref(false)

// 新建文件夹表单相关
const createFolderFormRef = ref();
const createFolderFormData:any = ref({
  rolePermission: [],
  userPermission: [],
  isLock: false,
  remark: ''
});

// 复制移动相关
const copyMoveModalVisible = ref(false)
const copyMoveType = ref<'copy' | 'move'>('copy')
const targetFiles = ref([])
const targetFolderData = ref([])
const targetCurrentPath = ref('/')
const targetPathHistory = ref(['/'])
const targetCurrentFolderId = ref(null)
const copyMoveLoading = ref(false)

// 表单相关
const formRef = ref();
const formData:any = ref({
  rolePermission: [],
  userPermission: [],
  isLock: false,
  remark: ''
});

// 角色和用户数据
const rolesList:any = ref([]);
const usersList:any = ref([]);
const loading = ref(false);

// 权限操作选项
const permissionOptions = [
  { label: '查询', value: 'select' },
  { label: '更新', value: 'update' },
  { label: '删除', value: 'delete' }
];

// 计算属性：获取上传文件的uniqueIds
const uniqueIds = computed(() => {
  return uploadList.value.map((item:any) => item.response?.data?.uniqueId).filter(Boolean);
});

// 隐藏上传模态框
const hideUploadModal = () => {
  uploadModalVisible.value = false;
  uploadList.value = [];
  handleFileList();
};

// 获取文件列表
const handleFileList = async () => {
    dataList.value = await shareSpaceAction({
      actionType: 17,
      prefix: prefix.value
    });
};

// 删除文件
const handleRemove = async (info: any) => {
    await shareSpaceAction({
      actionType: 4,
      uniqueIds: [info.response.data.uniqueId]
    });
    message.success("删除成功");
    handleFileList();
};

// 文件上传状态变化
const handleChange = (info: any) => {
  const status = info.file.status;
  if (status === "done") {
    message.success("文件上传成功");
  }
};

// 获取角色列表
const loadRolesList = async () => {
    rolesList.value = await getRolesList({});
};

// 获取用户列表
const loadUsersList = async () => {
    const data:any = await getUsersList({
      nickName: '',
      pageSize: 1000,
      pageNum: 1
    });
    usersList.value = data.dataList
};

// 添加角色权限
const addRolePermission = () => {
  formData.value.rolePermission.push({
    roleId: undefined,
    permissions: [],
    flag: true
  });
};

// 删除角色权限
const removeRolePermission = (index: number) => {
  formData.value.rolePermission.splice(index, 1);
};

// 添加用户权限
const addUserPermission = () => {
  formData.value.userPermission.push({
    userId: undefined,
    permissions: [],
    flag: true
  });
};

// 删除用户权限
const removeUserPermission = (index: number) => {
  formData.value.userPermission.splice(index, 1);
};

// 提交表单
const handleSubmit = async () => {
  try {
    await formRef.value.validate();
    
    if (uniqueIds.value.length === 0) {
      message.error('请先上传文件');
      return;
    }

    loading.value = true;
    
    // 使用当前文件夹ID作为parentId
    const parentId = currentFolderId.value;
    
    const submitData = {
      actionType: 16,
      uniqueIds: uniqueIds.value,
      rolePermission: formData.value.rolePermission,
      userPermission: formData.value.userPermission,
      isLock: formData.value.isLock,
      remark: formData.value.remark,
      prefix: uploadPrefix.value,
      parentId: parentId
    };

    await shareSpaceAction(submitData);
    message.success('提交成功');
    hideUploadModal();
    resetForm();
  } catch (error) {

  } finally {
    loading.value = false;
  }
};

// 重置表单
const resetForm = () => {
  formData.value = {
    rolePermission: [],
    userPermission: [],
    isLock: false,
    remark: ''
  };
  formRef.value?.resetFields();
};

// 显示上传模态框
const showUploadModal = () => {
  uploadModalVisible.value = true;
  // 设置上传路径为当前文件列表的路径
  uploadPrefix.value = prefix.value;
  currentPath.value = prefix.value;
  // 保持原有的路径历史，不要重置
  if (pathHistory.value.length === 0) {
    pathHistory.value = [prefix.value];
  }
  loadRolesList();
  loadUsersList();
  getFolderData();
};

// 获得路径的文件夹数据
const folderData:any = ref([])
const currentPath = ref('/')
const pathHistory = ref(['/'])
const currentFolderId = ref(null) // 当前文件夹ID，用作parentId

const getFolderData = async (path = '/') => {
    folderData.value = await shareSpaceAction({
      actionType: 17,
      prefix: path,
      fileType: 1
    });
}

// 进入文件夹（上传模态框中使用）
const enterFolder = (folder: any) => {
  if (folder.fileType === 1) { // 文件夹
    const newPath = folder.path + folder.fileName + '/';
    currentPath.value = newPath;
    // 只在模态框中使用，不影响主文件列表的路径历史
    getFolderData(newPath);
  }
}

// 返回上级目录（主文件列表使用）
const goBack = () => {
  if (pathHistory.value.length > 1) {
    pathHistory.value.pop();
    const newPath = pathHistory.value[pathHistory.value.length - 1];
    prefix.value = newPath;
    currentPath.value = newPath;
    // 重置当前文件夹ID
    currentFolderId.value = null;
    // 清空选择状态
    selectedFileIds.value = [];
    selectedFiles.value = [];
    selectAll.value = false;
    getFolderData(newPath);
    handleFileList(); // 重新获取文件列表
  }
}

// 返回上级目录（上传模态框使用）
const goBackInModal = () => {
  if (pathHistory.value.length > 1) {
    const newPath = pathHistory.value[pathHistory.value.length - 2]; // 获取上级路径
    currentPath.value = newPath;
    getFolderData(newPath);
  }
}

// 选择路径
const selectPath = (path: string) => {
  uploadPrefix.value = path;
  message.success(`已选择路径: ${path}`);
}

// 文件详情模态框
const showFileDetailModal = (file: any) => {
  currentFileDetail.value = file;
  detailModalVisible.value = true;
  shareSpaceAction({
    actionType: 3,
    uniqueIds: [file.uniqueId],
  });
};

// 文件下载
const handleDownload = async (file: any) => {
    const fileUrl = await shareSpaceAction({
      actionType: 2,
      uniqueIds: [file.uniqueId],
    });
    window.open(fileUrl, '_blank');
    message.success('文件下载成功');
};

// 进入文件夹
const handleEnterFolder = async (file: any) => {
  if (file.fileType === 1) {
    const newPath = file.path + file.fileName + '/';
    prefix.value = newPath;
    currentPath.value = newPath;
    pathHistory.value.push(newPath);
    // 保存当前文件夹的ID作为parentId
    currentFolderId.value = file.id;
    // 清空选择状态
    selectedFileIds.value = [];
    selectedFiles.value = [];
    selectAll.value = false;
    getFolderData(newPath);
    handleFileList(); // 重新获取文件列表
  }
};

// 删除文件
const handleDelete = async (file: any) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除文件 "${file.fileName}" 吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
        await shareSpaceAction({
          actionType: 4,
          uniqueIds: [file.uniqueId]
        });
        message.success('删除成功');
        handleFileList();
    }
  });
};

// 查看文件详情
const handleViewDetails = (file: any) => {
  showFileDetailModal(file);
};

// 显示修改文件模态框
const showEditFileModal = (file: any) => {
  currentEditFile.value = file;
  editFileModalVisible.value = true;
  
  // 初始化表单数据
  editFileFormData.value = {
    rolePermission: file.rolePermission ? [...file.rolePermission] : [],
    userPermission: file.userPermission ? [...file.userPermission] : [],
    isLock: file.isLock || false,
    remark: file.remark || '',
    fileName: file.originalName.replace('.' + file.suffix, '')
  };
  
  loadRolesList();
  loadUsersList();
};

// 隐藏修改文件模态框
const hideEditFileModal = () => {
  editFileModalVisible.value = false;
  currentEditFile.value = null;
  editFileFormData.value = {
    rolePermission: [],
    userPermission: [],
    isLock: false,
    remark: '',
    fileName: ''
  };
  editFileFormRef.value?.resetFields();
};

// 添加修改文件角色权限
const addEditFileRolePermission = () => {
  editFileFormData.value.rolePermission.push({
    roleId: undefined,
    permissions: [],
    flag: true
  });
};

// 删除修改文件角色权限
const removeEditFileRolePermission = (index: number) => {
  editFileFormData.value.rolePermission.splice(index, 1);
};

// 添加修改文件用户权限
const addEditFileUserPermission = () => {
  editFileFormData.value.userPermission.push({
    userId: undefined,
    permissions: [],
    flag: true
  });
};

// 删除修改文件用户权限
const removeEditFileUserPermission = (index: number) => {
  editFileFormData.value.userPermission.splice(index, 1);
};

// 修改文件
const handleEditFile = async () => {
  try {
    await editFileFormRef.value.validate();
    
    if (!editFileFormData.value.fileName.trim()) {
      message.error('请输入文件名称');
      return;
    }

    editFileLoading.value = true;
    
    const submitData = {
      actionType: 5, 
      uniqueIds: [currentEditFile.value.uniqueId],
      fileName: editFileFormData.value.fileName.trim(),
      rolePermission: editFileFormData.value.rolePermission,
      userPermission: editFileFormData.value.userPermission,
      isLock: editFileFormData.value.isLock,
      remark: editFileFormData.value.remark
    };
    
    await shareSpaceAction(submitData);
    
    message.success('修改成功');
    hideEditFileModal();
    handleFileList(); // 刷新文件列表
  } catch (error) {
  } finally {
    editFileLoading.value = false;
  }
};

// 格式化文件大小
const formatFileSize = (size: number) => {
  if (size === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(size) / Math.log(k));
  return parseFloat((size / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 格式化日期时间
const formatDateTime = (timestamp: string) => {
  if (!timestamp) return '-';
  const date = new Date(timestamp);
  return date.toLocaleString();
};

// 文件点击处理
const handleFileClick = (file: any) => {
  if (file.fileType === 1) {
    // 如果是文件夹，进入文件夹
    handleEnterFolder(file);
  } else {
    // 如果是文件，显示详情
    handleViewDetails(file);
  }
};

// 多选相关函数
const handleSelectAll = (checked: boolean) => {
  selectAll.value = checked;
  if (checked) {
    selectedFileIds.value = dataList.value.map((item: any) => item.id);
    selectedFiles.value = [...dataList.value];
  } else {
    selectedFileIds.value = [];
    selectedFiles.value = [];
  }
};

const handleSelectFile = (file: any, checked: boolean) => {
  if (checked) {
    if (!selectedFileIds.value.includes(file.id)) {
      selectedFileIds.value.push(file.id);
      selectedFiles.value.push(file);
    }
  } else {
    const index = selectedFileIds.value.indexOf(file.id);
    if (index > -1) {
      selectedFileIds.value.splice(index, 1);
      selectedFiles.value.splice(index, 1);
    }
  }
  
  // 更新全选状态
  selectAll.value = selectedFileIds.value.length === dataList.value.length;
};

const isFileSelected = (file: any) => {
  return selectedFileIds.value.includes(file.id);
};

// 批量删除
const handleBatchDelete = () => {
  if (selectedFiles.value.length === 0) {
    message.warning('请先选择要删除的文件');
    return;
  }
  
  const lockedFiles = selectedFiles.value.filter((file: any) => file.isLock);
  if (lockedFiles.length > 0) {
    message.warning(`选中的文件中有 ${lockedFiles.length} 个文件被锁定，无法删除`);
    return;
  }
  
  Modal.confirm({
    title: '确认批量删除',
    content: `确定要删除选中的 ${selectedFiles.value.length} 个文件吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
        const uniqueIds = selectedFiles.value.map((file: any) => file.uniqueId);
        await shareSpaceAction({
          actionType: 4,
          uniqueIds: uniqueIds
        });
        message.success('批量删除成功');
        // 清空选择
        selectedFileIds.value = [];
        selectedFiles.value = [];
        selectAll.value = false;
        handleFileList();
    }
  });
};

// 批量下载
const handleBatchDownload = async () => {
  if (selectedFiles.value.length === 0) {
    message.warning('请先选择要下载的文件');
    return;
  }
  
    const uniqueIds = selectedFiles.value.map((file: any) => file.uniqueId);
    const fileUrl = await shareSpaceAction({
      actionType: 2,
      uniqueIds: uniqueIds
    });
    window.open(fileUrl, '_blank');
    message.success('批量下载成功');
};

// 批量复制
const handleBatchCopy = (files?: any[]) => {
  const filesToCopy = files || selectedFiles.value;
  
  if (filesToCopy.length === 0) {
    message.warning('请先选择要复制的文件');
    return;
  }
  
  showCopyMoveModal('copy', filesToCopy);
};

// 批量移动
const handleBatchMove = (files?: any[]) => {
  const filesToMove = files || selectedFiles.value;
  
  if (filesToMove.length === 0) {
    message.warning('请先选择要移动的文件');
    return;
  }
  
  showCopyMoveModal('move', filesToMove);
};

// 显示复制移动模态框
const showCopyMoveModal = (type: 'copy' | 'move', files: any[]) => {
  copyMoveType.value = type;
  targetFiles.value = files;
  copyMoveModalVisible.value = true;
  targetCurrentPath.value = '/';
  targetPathHistory.value = ['/'];
  targetCurrentFolderId.value = null;
  getTargetFolderData();
  
  // 调试信息
  console.log(`${type} 操作，选中的文件:`, files);
};

// 隐藏复制移动模态框
const hideCopyMoveModal = () => {
  copyMoveModalVisible.value = false;
  targetFiles.value = [];
  copyMoveType.value = 'copy';
};

// 获取目标文件夹数据
const getTargetFolderData = async (path = '/') => {
    targetFolderData.value = await shareSpaceAction({
      actionType: 17,
      prefix: path,
      fileType: 1
    });
};

// 进入目标文件夹
const enterTargetFolder = (folder: any) => {
  if (folder.fileType === 1) {
    const newPath = folder.path + folder.fileName + '/';
    targetCurrentPath.value = newPath;
    targetPathHistory.value.push(newPath);
    targetCurrentFolderId.value = folder.id;
    getTargetFolderData(newPath);
  }
};

// 返回目标上级目录
const goBackTarget = () => {
  if (targetPathHistory.value.length > 1) {
    targetPathHistory.value.pop();
    const newPath = targetPathHistory.value[targetPathHistory.value.length - 1];
    targetCurrentPath.value = newPath;
    targetCurrentFolderId.value = null;
    getTargetFolderData(newPath);
  }
};

// 执行复制移动操作
const executeCopyMove = async () => {
  try {
    copyMoveLoading.value = true;
    
    const uniqueIds = targetFiles.value.map((file: any) => file.uniqueId);
    const targetParentId = targetCurrentFolderId.value;
    
    console.log(`${copyMoveType.value} 操作:`, {
      uniqueIds,
      targetParentId,
      targetPath: targetCurrentPath.value
    });
    await shareSpaceAction({
      actionType: copyMoveType.value === 'copy' ? 7 : 6,
      uniqueIds: uniqueIds,
      parentId: targetParentId,
      prefix: targetCurrentPath.value
    });
    
    message.success(`${copyMoveType.value === 'copy' ? '复制' : '移动'}完成`);
    hideCopyMoveModal();
    // 清空选择状态
    selectedFileIds.value = [];
    selectedFiles.value = [];
    selectAll.value = false;
    handleFileList(); // 刷新文件列表
  } catch (error) {
  } finally {
    copyMoveLoading.value = false;
  }
};

// 显示新建文件夹模态框
const showCreateFolderModal = () => {
  createFolderModalVisible.value = true;
  folderName.value = '';
  resetCreateFolderForm();
  loadRolesList();
  loadUsersList();
};

// 隐藏新建文件夹模态框
const hideCreateFolderModal = () => {
  createFolderModalVisible.value = false;
  folderName.value = '';
  resetCreateFolderForm();
};

// 重置新建文件夹表单
const resetCreateFolderForm = () => {
  createFolderFormData.value = {
    rolePermission: [],
    userPermission: [],
    isLock: false,
    remark: ''
  };
  createFolderFormRef.value?.resetFields();
};

// 添加新建文件夹角色权限
const addCreateFolderRolePermission = () => {
  createFolderFormData.value.rolePermission.push({
    roleId: undefined,
    permissions: [],
    flag: true
  });
};

// 删除新建文件夹角色权限
const removeCreateFolderRolePermission = (index: number) => {
  createFolderFormData.value.rolePermission.splice(index, 1);
};

// 添加新建文件夹用户权限
const addCreateFolderUserPermission = () => {
  createFolderFormData.value.userPermission.push({
    userId: undefined,
    permissions: [],
    flag: true
  });
};

// 删除新建文件夹用户权限
const removeCreateFolderUserPermission = (index: number) => {
  createFolderFormData.value.userPermission.splice(index, 1);
};

// 创建文件夹
const handleCreateFolder = async () => {
  try {
    await createFolderFormRef.value.validate();
    
    if (!folderName.value.trim()) {
      message.error('请输入文件夹名称');
      return;
    }

    createFolderLoading.value = true;
    
    // 使用当前文件夹ID作为parentId
    const parentId = currentFolderId.value;
    
    const submitData = {
      actionType: 10,
      folderName: folderName.value.trim(),
      prefix: prefix.value,
      rolePermission: createFolderFormData.value.rolePermission,
      userPermission: createFolderFormData.value.userPermission,
      isLock: createFolderFormData.value.isLock,
      remark: createFolderFormData.value.remark,
      parentId: parentId
    };
    
    await shareSpaceAction(submitData);
    
    message.success('文件夹创建成功');
    hideCreateFolderModal();
    handleFileList(); // 刷新文件列表
  } catch (error) {

  } finally {
    createFolderLoading.value = false;
  }
};

// 搜索表单相关
const searchFormRef = ref();
const searchFormData = ref({
  fileName: '',
  createTimeRange: [],
  fileType: undefined
});

// 文件类型选项
const fileTypeOptions = [
  { label: '全部', value: undefined },
  { label: '文件', value: 0 },
  { label: '文件夹', value: 1 }
];

// 搜索方法
const handleSearch = async () => {
  dataList.value =  await shareSpaceAction({
    actionType: 17,
    fileName: searchFormData.value.fileName,
    fileType: searchFormData.value.fileType,
    startTime: searchFormData.value.createTimeRange[0],
    endTime: searchFormData.value.createTimeRange[1]
  }); 
};

// 重置搜索
const resetSearch = () => {
  searchFormData.value = {
    fileName: '',
    createTimeRange: [],
    fileType: undefined
  };
  searchFormRef.value?.resetFields();
  handleFileList();
};

onMounted(() => {
  headers.value = {
    Satoken: userStore.token,
  };
  handleFileList()
});
</script>

<template>
  <div>
    <!-- 搜索表单 -->
    <Card title="搜索条件" style="margin-bottom: 16px;">
      <Form
        ref="searchFormRef"
        :model="searchFormData"
        layout="inline"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 18 }"
      >
        <Row :gutter="16" style="width: 100%;">
          <Col :span="6">
            <Form.Item label="文件名称" name="fileName">
              <Input
                v-model:value="searchFormData.fileName"
                placeholder="请输入文件名称"
                allow-clear
                @keyup.enter="handleSearch"
              />
            </Form.Item>
          </Col>
          <Col :span="6">
            <Form.Item label="文件类型" name="fileType">
              <Select
                v-model:value="searchFormData.fileType"
                placeholder="请选择文件类型"
                allow-clear
              >
                <Select.Option
                  v-for="option in fileTypeOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </Select.Option>
              </Select>
            </Form.Item>
          </Col>
          <Col :span="8">
            <Form.Item label="创建时间" name="createTimeRange">
              <DatePicker.RangePicker
                v-model:value="searchFormData.createTimeRange"
                :placeholder="['开始时间', '结束时间']"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%;"
              />
            </Form.Item>
          </Col>
          <Col :span="4">
            <Space>
              <Button type="primary" @click="handleSearch">
                搜索
              </Button>
              <Button @click="resetSearch">
                重置
              </Button>
            </Space>
          </Col>
        </Row>
      </Form>
    </Card>

    <!-- 操作按钮区域 -->
    <div style="margin-bottom: 16px; display: flex; gap: 12px;">
      <Button type="primary" @click="showUploadModal">
        上传文件
      </Button>
      <Button type="default" @click="showCreateFolderModal">
        新建文件夹
      </Button>
      <Divider type="vertical" />
      <Button 
        type="default" 
        @click="handleBatchDownload"
        :disabled="selectedFiles.length === 0"
      >
        批量下载 ({{ selectedFiles.length }})
      </Button>
      <Button 
        type="default" 
        @click="handleBatchCopy"
        :disabled="selectedFiles.length === 0"
      >
        批量复制 ({{ selectedFiles.length }})
      </Button>
      <Button 
        type="default" 
        @click="handleBatchMove"
        :disabled="selectedFiles.length === 0"
      >
        批量移动 ({{ selectedFiles.length }})
      </Button>
      <Button 
        type="default" 
        danger
        @click="handleBatchDelete"
        :disabled="selectedFiles.length === 0"
      >
        批量删除 ({{ selectedFiles.length }})
      </Button>
    </div>

    <!-- 上传文件模态框 -->
    <Modal
      v-model:open="uploadModalVisible"
      title="文件上传与权限设置"
      :footer="null"
      width="1000px"
      @cancel="hideUploadModal"
    >
      <Spin :spinning="loading">
        <Form
          ref="formRef"
          :model="formData"
          layout="vertical"
          style="max-height: 70vh; overflow-y: auto;"
        >
                     <!-- 选择上传路径 -->
           <Card title="选择上传路径" style="margin-bottom: 16px;">
             <div style="margin-bottom: 16px;">
                               <Space>
                  <Button @click="goBackInModal" :disabled="pathHistory.length <= 1">
                    返回上级
                  </Button>
                  <span>当前路径: {{ currentPath }}</span>
                  <Button type="primary" @click="selectPath(currentPath)" size="small">
                    选择当前路径
                  </Button>
                </Space>
             </div>
             
             <div style="max-height: 200px; overflow-y: auto; border: 1px solid #d9d9d9; border-radius: 6px; padding: 8px;">
               <div v-for="item in folderData" :key="item.id" 
                    style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid #f0f0f0; cursor: pointer;"
                    @click="enterFolder(item)"
                    @dblclick="selectPath(item.path + item.fileName + '/')"
                    :style="{ backgroundColor: item.fileType === 1 ? '#f6ffed' : '#fff' }">
                 <div style="margin-right: 8px;">
                   <span v-if="item.fileType === 1">📁</span>
                   <span v-else>📄</span>
                 </div>
                 <div style="flex: 1;">
                   <div style="font-weight: 500;">{{ item.fileName }}</div>
                   <div style="font-size: 12px; color: #666;">
                     大小: {{ item.size ? (item.size / 1024 / 1024).toFixed(2) + 'MB' : '-' }} | 
                     创建时间: {{ item.createTime ? new Date(item.createTime).toLocaleString() : '-' }}
                   </div>
                 </div>
                 <div style="margin-left: 8px;">
                   <Button type="text" size="small" @click.stop="selectPath(item.path + item.fileName + '/')">
                     选择
                   </Button>
                 </div>
               </div>
               <div v-if="!folderData || folderData?.length === 0" style="text-align: center; padding: 20px; color: #999;">
                 当前目录为空
               </div>
             </div>
           </Card>

           <!-- 文件上传区域 -->
           <Card title="文件上传" style="margin-bottom: 16px;">
             <div style="margin-bottom: 16px;">
               <Tag color="blue">上传路径: {{ uploadPrefix }}</Tag>
             </div>
             <a-upload-dragger
               v-model:fileList="uploadList"
               name="file"
               :multiple="true"
               action="/api/v1/shareSpace/upload"
               :headers="headers"
               @change="handleChange"
               @remove="handleRemove"
             >
               <p class="ant-upload-drag-icon">
                 <inbox-outlined></inbox-outlined>
               </p>
               <p class="ant-upload-text">
                 点击或拖拽文件到此区域上传
               </p>
               <p class="ant-upload-hint">
                 支持单个或批量上传。严格禁止上传公司数据或其他违规文件
               </p>
             </a-upload-dragger>
           </Card>

          <!-- 角色权限设置 -->
          <Card title="角色权限设置" style="margin-bottom: 16px;">
            <div v-for="(rolePerm, index) in formData.rolePermission" :key="`role-${index}`" style="margin-bottom: 16px; padding: 16px; border: 1px solid #d9d9d9; border-radius: 6px;">
              <Row :gutter="16">
                <Col :span="8">
                  <Form.Item
                    :label="`角色 ${index + 1}`"
                    :name="['rolePermission', index, 'roleId']"
                    :rules="[{ required: true, message: '请选择角色' }]"
                  >
                    <Select
                      v-model:value="rolePerm.roleId"
                      placeholder="请选择角色"
                      show-search
                      :filter-option="(input, option) => 
                        option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0"
                    >
                      <Select.Option
                        v-for="role in rolesList"
                        :key="role.id"
                        :value="role.id"
                      >
                        {{ role.roleName }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="8">
                  <Form.Item
                    label="权限操作"
                    :name="['rolePermission', index, 'permissions']"
                    :rules="[{ required: true, message: '请选择权限' }]"
                  >
                    <Select
                      v-model:value="rolePerm.permissions"
                      mode="multiple"
                      placeholder="请选择权限"
                    >
                      <Select.Option
                        v-for="option in permissionOptions"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="6">
                  <Form.Item
                    label="是否可操作权限"
                    :name="['rolePermission', index, 'flag']"
                  >
                    <Switch v-model:checked="rolePerm.flag" />
                  </Form.Item>
                </Col>
                <Col :span="2">
                  <Button
                    type="text"
                    danger
                    @click="removeRolePermission(index)"
                    style="margin-top: 32px;"
                  >
                    删除
                  </Button>
                </Col>
              </Row>
            </div>
            <Button type="dashed" @click="addRolePermission" block>
              添加角色权限
            </Button>
          </Card>

          <!-- 用户权限设置 -->
          <Card title="用户权限设置" style="margin-bottom: 16px;">
            <div v-for="(userPerm, index) in formData.userPermission" :key="`user-${index}`" style="margin-bottom: 16px; padding: 16px; border: 1px solid #d9d9d9; border-radius: 6px;">
              <Row :gutter="16">
                <Col :span="8">
                  <Form.Item
                    :label="`用户 ${index + 1}`"
                    :name="['userPermission', index, 'userId']"
                    :rules="[{ required: true, message: '请选择用户' }]"
                  >
                    <Select
                      v-model:value="userPerm.userId"
                      placeholder="请选择用户"
                      show-search
                      :filter-option="(input, option) => 
                        option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0"
                    >
                      <Select.Option
                        v-for="user in usersList"
                        :key="user.id"
                        :value="user.id"
                      >
                        {{ user.nickName || user.username }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="8">
                  <Form.Item
                    label="权限操作"
                    :name="['userPermission', index, 'permissions']"
                    :rules="[{ required: true, message: '请选择权限' }]"
                  >
                    <Select
                      v-model:value="userPerm.permissions"
                      mode="multiple"
                      placeholder="请选择权限"
                    >
                      <Select.Option
                        v-for="option in permissionOptions"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="6">
                  <Form.Item
                    label="是否可操作权限"
                    :name="['userPermission', index, 'flag']"
                  >
                    <Switch v-model:checked="userPerm.flag" />
                  </Form.Item>
                </Col>
                <Col :span="2">
                  <Button
                    type="text"
                    danger
                    @click="removeUserPermission(index)"
                    style="margin-top: 32px;"
                  >
                    删除
                  </Button>
                </Col>
              </Row>
            </div>
            <Button type="dashed" @click="addUserPermission" block>
              添加用户权限
            </Button>
          </Card>

          <!-- 其他设置 -->
          <Card title="其他设置" style="margin-bottom: 16px;">
            <Row :gutter="16">
              <Col :span="12">
                <Form.Item
                  label="是否锁定"
                  name="isLock"
                >
                  <Switch v-model:checked="formData.isLock" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item
              label="介绍"
              name="remark"
            >
              <Input.TextArea
                v-model:value="formData.remark"
                placeholder="请输入文件介绍"
                :rows="4"
              />
            </Form.Item>
          </Card>

          <!-- 操作按钮 -->
          <div style="text-align: center; margin-top: 24px;">
            <Space>
              <Button @click="hideUploadModal">取消</Button>
              <Button type="primary" @click="handleSubmit" :loading="loading">
                提交
              </Button>
            </Space>
          </div>
        </Form>
      </Spin>
    </Modal>

         <!-- 文件列表展示 -->
     <Card title="文件列表" style="margin-top: 16px;max-height: 83vh;overflow-y: auto;">
       <!-- 面包屑导航 -->
       <div style="margin-bottom: 16px; padding: 12px; background: #f5f5f5; border-radius: 6px;">
         <Space>
           <Button 
             @click="goBack" 
             :disabled="pathHistory.length <= 1"
             size="small"
           >
             返回上级
           </Button>
           <span style="font-weight: 500;">当前路径:</span>
           <span style="color: #1890ff;">{{ prefix }}</span>
         </Space>
       </div>
       
       <!-- 多选操作区域 -->
       <div v-if="dataList.length > 0" style="margin-bottom: 16px; padding: 12px; background: #f0f8ff; border-radius: 6px;">
         <Space>
           <Checkbox 
             :checked="selectAll" 
             @change="handleSelectAll"
           >
             全选
           </Checkbox>
           <span style="color: #666;">
             已选择 {{ selectedFiles.length }} 个文件
           </span>
         </Space>
       </div>
       
       <div v-if="dataList.length === 0" style="text-align: center; padding: 40px; color: #999;">
         暂无文件数据
       </div>
      
      <div v-else>
                 <!-- 文件列表 -->
         <div v-for="item:any in dataList" :key="item.id" 
              class="file-item"
              :class="{ 'folder': item.fileType === 1 }"
              style="display: flex; align-items: center; padding: 16px; border: 1px solid #f0f0f0; border-radius: 8px; margin-bottom: 12px; background: #fff;"
              :style="{ borderColor: item.isLock ? '#ff4d4f' : '#f0f0f0' }"
              @click="handleFileClick(item)">
            
            <!-- 复选框 -->
            <div style="margin-right: 12px;" @click.stop>
              <Checkbox 
                :checked="isFileSelected(item)"
                @change="(e) => handleSelectFile(item, e.target.checked)"
              />
            </div>
            
            <!-- 文件图标 -->
            <div style="margin-right: 16px; font-size: 24px;">
             <span v-if="item.fileType === 1" title="点击进入文件夹">📁</span>
             <span v-else-if="item.suffix === 'pdf'">📄</span>
             <span v-else-if="['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(item.suffix?.toLowerCase())">🖼️</span>
             <span v-else-if="['doc', 'docx'].includes(item.suffix?.toLowerCase())">📝</span>
             <span v-else-if="['xls', 'xlsx'].includes(item.suffix?.toLowerCase())">📊</span>
             <span v-else-if="['ppt', 'pptx'].includes(item.suffix?.toLowerCase())">📈</span>
             <span v-else-if="['mp4', 'avi', 'mov', 'wmv'].includes(item.suffix?.toLowerCase())">🎥</span>
             <span v-else-if="['mp3', 'wav', 'flac'].includes(item.suffix?.toLowerCase())">🎵</span>
             <span v-else-if="['zip', 'rar', '7z'].includes(item.suffix?.toLowerCase())">📦</span>
             <span v-else>📄</span>
           </div>

          <!-- 文件信息 -->
          <div style="flex: 1;">
            <div style="display: flex; align-items: center; margin-bottom: 8px;">
              <span style="font-weight: 500; font-size: 16px; margin-right: 8px;">{{ item.originalName }}</span>
              <Tag v-if="item.isLock" color="red">锁定</Tag>
              <Tag v-if="item.fileType === 1" color="blue">文件夹</Tag>
              <Tag v-else color="green">文件</Tag>
            </div>
            
            <div style="display: flex; flex-wrap: wrap; gap: 16px; font-size: 12px; color: #666;">
              <span>大小: {{ formatFileSize(item.size) }}</span>
              <span>路径: {{ item.path }}</span>
              <span>创建时间: {{ formatDateTime(item.createTime) }}</span>
              <span>修改时间: {{ formatDateTime(item.updateTime) }}</span>
              <span v-if="item.viewCount !== undefined">查看: {{ item.viewCount }}次</span>
              <span v-if="item.downloadCount !== undefined">下载: {{ item.downloadCount }}次</span>
            </div>
            
            <div v-if="item.remark" style="margin-top: 8px; color: #666; font-style: italic;">
              备注: {{ item.remark }}
            </div>
          </div>

          <!-- 用户信息 -->
          <div style="margin-right: 16px; text-align: right;">
            <div style="font-size: 12px; color: #666;">
              <div>创建者: {{ item.createUserInfo?.nickName || item.createUserInfo?.username || '-' }}</div>
              <div v-if="item.updateUserInfo">修改者: {{ item.updateUserInfo.nickName || item.updateUserInfo.username || '-' }}</div>
            </div>
          </div>

                     <!-- 操作按钮 -->
           <div style="display: flex; flex-direction: column; gap: 4px;">
             <!-- 第一行按钮 -->
             <div style="display: flex; gap: 4px;">
               <Button 
                 type="primary" 
                 size="small"
                 @click.stop="handleDownload(item)"
               >
                 下载
               </Button>
               <Button 
                 v-if="item.fileType === 1" 
                 type="default" 
                 size="small"
                 @click.stop="handleEnterFolder(item)"
               >
                 进入
               </Button>
               <Button 
                 type="default" 
                 size="small"
                 @click.stop="handleViewDetails(item)"
               >
                 详情
               </Button>
             </div>
             <!-- 第二行按钮 -->
             <div style="display: flex; gap: 4px;">
               <Button 
                 type="default" 
                 size="small"
                 @click.stop="showEditFileModal(item)"
               >
                 修改
               </Button>
               <Button 
                 type="default" 
                 size="small"
                 @click.stop="() => handleBatchCopy([item])"
               >
                 复制
               </Button>
               <Button 
                 type="default" 
                 size="small"
                 @click.stop="() => handleBatchMove([item])"
               >
                 移动
               </Button>
               <Button 
                 v-if="!item.isLock" 
                 type="text" 
                 danger 
                 size="small"
                 @click.stop="handleDelete(item)"
               >
                 删除
               </Button>
             </div>
           </div>
        </div>
      </div>
    </Card>

    <!-- 文件详情模态框 -->
    <Modal
      v-model:open="detailModalVisible"
      title="文件详情"
      :footer="null"
      width="800px"
    >
      <div v-if="currentFileDetail">
        <Row :gutter="16">
          <Col :span="12">
            <div style="margin-bottom: 16px;">
              <strong>基本信息:</strong>
              <div style="margin-top: 8px; padding: 12px; background: #f5f5f5; border-radius: 6px;">
                <div>文件名: {{ currentFileDetail.fileName }}</div>
                <div>原始名称: {{ currentFileDetail.originalName }}</div>
                <div>文件类型: {{ currentFileDetail.fileType === 1 ? '文件夹' : '文件' }}</div>
                <div>文件大小: {{ formatFileSize(currentFileDetail.size) }}</div>
                <div>文件后缀: {{ currentFileDetail.suffix || '-' }}</div>
                <div>文件路径: {{ currentFileDetail.path }}</div>
                <div>唯一ID: {{ currentFileDetail.uniqueId }}</div>
                <div>是否锁定: {{ currentFileDetail.isLock ? '是' : '否' }}</div>
              </div>
            </div>
          </Col>
          <Col :span="12">
            <div style="margin-bottom: 16px;">
              <strong>时间信息:</strong>
              <div style="margin-top: 8px; padding: 12px; background: #f5f5f5; border-radius: 6px;">
                <div>创建时间: {{ formatDateTime(currentFileDetail.createTime) }}</div>
                <div>修改时间: {{ formatDateTime(currentFileDetail.updateTime) }}</div>
                <div>查看次数: {{ currentFileDetail.viewCount || 0 }}</div>
                <div>下载次数: {{ currentFileDetail.downloadCount || 0 }}</div>
              </div>
            </div>
          </Col>
        </Row>
        
        <div v-if="currentFileDetail.remark" style="margin-bottom: 16px;">
          <strong>备注:</strong>
          <div style="margin-top: 8px; padding: 12px; background: #f5f5f5; border-radius: 6px;">
            {{ currentFileDetail.remark }}
          </div>
        </div>

        <div v-if="currentFileDetail.userPermission && currentFileDetail.userPermission.length > 0" style="margin-bottom: 16px;">
          <strong>用户权限:</strong>
          <div style="margin-top: 8px;">
            <div v-for="perm in currentFileDetail.userPermission" :key="perm.userId" 
                 style="padding: 8px; border: 1px solid #d9d9d9; border-radius: 4px; margin-bottom: 8px;">
              <div>用户ID: {{ perm.userId }}</div>
              <div>权限: {{ perm.permissions?.join(', ') || '-' }}</div>
              <div>可操作: {{ perm.flag ? '是' : '否' }}</div>
            </div>
          </div>
        </div>

        <div v-if="currentFileDetail.rolePermission && currentFileDetail.rolePermission.length > 0" style="margin-bottom: 16px;">
          <strong>角色权限:</strong>
          <div style="margin-top: 8px;">
            <div v-for="perm in currentFileDetail.rolePermission" :key="perm.roleId" 
                 style="padding: 8px; border: 1px solid #d9d9d9; border-radius: 4px; margin-bottom: 8px;">
              <div>角色ID: {{ perm.roleId }}</div>
              <div>权限: {{ perm.permissions?.join(', ') || '-' }}</div>
              <div>可操作: {{ perm.flag ? '是' : '否' }}</div>
            </div>
          </div>
        </div>
      </div>
    </Modal>

    <!-- 新建文件夹模态框 -->
    <Modal
      v-model:open="createFolderModalVisible"
      title="新建文件夹"
      :footer="null"
      width="800px"
      @cancel="hideCreateFolderModal"
    >
      <Spin :spinning="createFolderLoading">
        <Form
          ref="createFolderFormRef"
          :model="createFolderFormData"
          layout="vertical"
          style="max-height: 70vh; overflow-y: auto;"
        >
          <!-- 基本信息 -->
          <Card title="基本信息" style="margin-bottom: 16px;">
            <Form.Item
              label="文件夹名称"
              :rules="[
                { required: true, message: '请输入文件夹名称' }
              ]"
            >
              <Input
                v-model:value="folderName"
                placeholder="请输入文件夹名称"
                :maxLength="50"
                @keyup.enter="handleCreateFolder"
              />
            </Form.Item>
            
            <Form.Item
              label="备注"
              name="remark"
            >
              <Input.TextArea
                v-model:value="createFolderFormData.remark"
                placeholder="请输入文件夹备注"
                :rows="3"
              />
            </Form.Item>
          </Card>

          <!-- 角色权限设置 -->
          <Card title="角色权限设置" style="margin-bottom: 16px;">
            <div v-for="(rolePerm, index) in createFolderFormData.rolePermission" :key="`create-role-${index}`" style="margin-bottom: 16px; padding: 16px; border: 1px solid #d9d9d9; border-radius: 6px;">
              <Row :gutter="16">
                <Col :span="8">
                  <Form.Item
                    :label="`角色 ${index + 1}`"
                    :name="['rolePermission', index, 'roleId']"
                    :rules="[{ required: true, message: '请选择角色' }]"
                  >
                    <Select
                      v-model:value="rolePerm.roleId"
                      placeholder="请选择角色"
                      show-search
                      :filter-option="(input, option) => 
                        option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0"
                    >
                      <Select.Option
                        v-for="role in rolesList"
                        :key="role.id"
                        :value="role.id"
                      >
                        {{ role.roleName }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="8">
                  <Form.Item
                    label="权限操作"
                    :name="['rolePermission', index, 'permissions']"
                    :rules="[{ required: true, message: '请选择权限' }]"
                  >
                    <Select
                      v-model:value="rolePerm.permissions"
                      mode="multiple"
                      placeholder="请选择权限"
                    >
                      <Select.Option
                        v-for="option in permissionOptions"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="6">
                  <Form.Item
                    label="是否可操作权限"
                    :name="['rolePermission', index, 'flag']"
                  >
                    <Switch v-model:checked="rolePerm.flag" />
                  </Form.Item>
                </Col>
                <Col :span="2">
                  <Button
                    type="text"
                    danger
                    @click="removeCreateFolderRolePermission(index)"
                    style="margin-top: 32px;"
                  >
                    删除
                  </Button>
                </Col>
              </Row>
            </div>
            <Button type="dashed" @click="addCreateFolderRolePermission" block>
              添加角色权限
            </Button>
          </Card>

          <!-- 用户权限设置 -->
          <Card title="用户权限设置" style="margin-bottom: 16px;">
            <div v-for="(userPerm, index) in createFolderFormData.userPermission" :key="`create-user-${index}`" style="margin-bottom: 16px; padding: 16px; border: 1px solid #d9d9d9; border-radius: 6px;">
              <Row :gutter="16">
                <Col :span="8">
                  <Form.Item
                    :label="`用户 ${index + 1}`"
                    :name="['userPermission', index, 'userId']"
                    :rules="[{ required: true, message: '请选择用户' }]"
                  >
                    <Select
                      v-model:value="userPerm.userId"
                      placeholder="请选择用户"
                      show-search
                      :filter-option="(input, option) => 
                        option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0"
                    >
                      <Select.Option
                        v-for="user in usersList"
                        :key="user.id"
                        :value="user.id"
                      >
                        {{ user.nickName || user.username }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="8">
                  <Form.Item
                    label="权限操作"
                    :name="['userPermission', index, 'permissions']"
                    :rules="[{ required: true, message: '请选择权限' }]"
                  >
                    <Select
                      v-model:value="userPerm.permissions"
                      mode="multiple"
                      placeholder="请选择权限"
                    >
                      <Select.Option
                        v-for="option in permissionOptions"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }}
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col :span="6">
                  <Form.Item
                    label="是否可操作权限"
                    :name="['userPermission', index, 'flag']"
                  >
                    <Switch v-model:checked="userPerm.flag" />
                  </Form.Item>
                </Col>
                <Col :span="2">
                  <Button
                    type="text"
                    danger
                    @click="removeCreateFolderUserPermission(index)"
                    style="margin-top: 32px;"
                  >
                    删除
                  </Button>
                </Col>
              </Row>
            </div>
            <Button type="dashed" @click="addCreateFolderUserPermission" block>
              添加用户权限
            </Button>
          </Card>

          <!-- 其他设置 -->
          <Card title="其他设置" style="margin-bottom: 16px;">
            <Row :gutter="16">
              <Col :span="12">
                <Form.Item
                  label="是否锁定"
                  name="isLock"
                >
                  <Switch v-model:checked="createFolderFormData.isLock" />
                </Form.Item>
              </Col>
            </Row>
          </Card>

          <!-- 操作按钮 -->
          <div style="text-align: center; margin-top: 24px;">
            <Space>
              <Button @click="hideCreateFolderModal">取消</Button>
              <Button 
                type="primary" 
                @click="handleCreateFolder" 
                :loading="createFolderLoading"
                :disabled="!folderName.trim()"
              >
                创建
              </Button>
            </Space>
          </div>
        </Form>
             </Spin>
     </Modal>

     <!-- 修改文件模态框 -->
     <Modal
       v-model:open="editFileModalVisible"
       title="修改文件"
       :footer="null"
       width="800px"
       @cancel="hideEditFileModal"
     >
       <Spin :spinning="editFileLoading">
         <Form
           ref="editFileFormRef"
           :model="editFileFormData"
           layout="vertical"
           style="max-height: 70vh; overflow-y: auto;"
         >
           <!-- 基本信息 -->
           <Card title="基本信息" style="margin-bottom: 16px;">
             <Form.Item
               label="文件名称"
               :rules="[
                 { required: true, message: '请输入文件名称' }
               ]"
             >
               <Input
                 v-model:value="editFileFormData.fileName"
                 placeholder="请输入文件名称"
                 :maxLength="50"
                 @keyup.enter="handleEditFile"
               />
             </Form.Item>
             
             <Form.Item
               label="备注"
               name="remark"
             >
               <Input.TextArea
                 v-model:value="editFileFormData.remark"
                 placeholder="请输入文件备注"
                 :rows="3"
               />
             </Form.Item>
           </Card>

           <!-- 角色权限设置 -->
           <Card title="角色权限设置" style="margin-bottom: 16px;">
             <div v-for="(rolePerm, index) in editFileFormData.rolePermission" :key="`edit-role-${index}`" style="margin-bottom: 16px; padding: 16px; border: 1px solid #d9d9d9; border-radius: 6px;">
               <Row :gutter="16">
                 <Col :span="8">
                   <Form.Item
                     :label="`角色 ${index + 1}`"
                     :name="['rolePermission', index, 'roleId']"
                     :rules="[{ required: true, message: '请选择角色' }]"
                   >
                     <Select
                       v-model:value="rolePerm.roleId"
                       placeholder="请选择角色"
                       show-search
                       :filter-option="(input, option) => 
                         option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0"
                     >
                       <Select.Option
                         v-for="role in rolesList"
                         :key="role.id"
                         :value="role.id"
                       >
                         {{ role.roleName }}
                       </Select.Option>
                     </Select>
                   </Form.Item>
                 </Col>
                 <Col :span="8">
                   <Form.Item
                     label="权限操作"
                     :name="['rolePermission', index, 'permissions']"
                     :rules="[{ required: true, message: '请选择权限' }]"
                   >
                     <Select
                       v-model:value="rolePerm.permissions"
                       mode="multiple"
                       placeholder="请选择权限"
                     >
                       <Select.Option
                         v-for="option in permissionOptions"
                         :key="option.value"
                         :value="option.value"
                       >
                         {{ option.label }}
                       </Select.Option>
                     </Select>
                   </Form.Item>
                 </Col>
                 <Col :span="6">
                   <Form.Item
                     label="是否可操作权限"
                     :name="['rolePermission', index, 'flag']"
                   >
                     <Switch v-model:checked="rolePerm.flag" />
                   </Form.Item>
                 </Col>
                 <Col :span="2">
                   <Button
                     type="text"
                     danger
                     @click="removeEditFileRolePermission(index)"
                     style="margin-top: 32px;"
                   >
                     删除
                   </Button>
                 </Col>
               </Row>
             </div>
             <Button type="dashed" @click="addEditFileRolePermission" block>
               添加角色权限
             </Button>
           </Card>

           <!-- 用户权限设置 -->
           <Card title="用户权限设置" style="margin-bottom: 16px;">
             <div v-for="(userPerm, index) in editFileFormData.userPermission" :key="`edit-user-${index}`" style="margin-bottom: 16px; padding: 16px; border: 1px solid #d9d9d9; border-radius: 6px;">
               <Row :gutter="16">
                 <Col :span="8">
                   <Form.Item
                     :label="`用户 ${index + 1}`"
                     :name="['userPermission', index, 'userId']"
                     :rules="[{ required: true, message: '请选择用户' }]"
                   >
                     <Select
                       v-model:value="userPerm.userId"
                       placeholder="请选择用户"
                       show-search
                       :filter-option="(input, option) => 
                         option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0"
                     >
                       <Select.Option
                         v-for="user in usersList"
                         :key="user.id"
                         :value="user.id"
                       >
                         {{ user.nickName || user.username }}
                       </Select.Option>
                     </Select>
                   </Form.Item>
                 </Col>
                 <Col :span="8">
                   <Form.Item
                     label="权限操作"
                     :name="['userPermission', index, 'permissions']"
                     :rules="[{ required: true, message: '请选择权限' }]"
                   >
                     <Select
                       v-model:value="userPerm.permissions"
                       mode="multiple"
                       placeholder="请选择权限"
                     >
                       <Select.Option
                         v-for="option in permissionOptions"
                         :key="option.value"
                         :value="option.value"
                       >
                         {{ option.label }}
                       </Select.Option>
                     </Select>
                   </Form.Item>
                 </Col>
                 <Col :span="6">
                   <Form.Item
                     label="是否可操作权限"
                     :name="['userPermission', index, 'flag']"
                   >
                     <Switch v-model:checked="userPerm.flag" />
                   </Form.Item>
                 </Col>
                 <Col :span="2">
                   <Button
                     type="text"
                     danger
                     @click="removeEditFileUserPermission(index)"
                     style="margin-top: 32px;"
                   >
                     删除
                   </Button>
                 </Col>
               </Row>
             </div>
             <Button type="dashed" @click="addEditFileUserPermission" block>
               添加用户权限
             </Button>
           </Card>

           <!-- 其他设置 -->
           <Card title="其他设置" style="margin-bottom: 16px;">
             <Row :gutter="16">
               <Col :span="12">
                 <Form.Item
                   label="是否锁定"
                   name="isLock"
                 >
                   <Switch v-model:checked="editFileFormData.isLock" />
                 </Form.Item>
               </Col>
             </Row>
           </Card>

           <!-- 操作按钮 -->
           <div style="text-align: center; margin-top: 24px;">
             <Space>
               <Button @click="hideEditFileModal">取消</Button>
               <Button 
                 type="primary" 
                 @click="handleEditFile" 
                 :loading="editFileLoading"
                 :disabled="!editFileFormData.fileName.trim()"
               >
                 保存
               </Button>
             </Space>
           </div>
         </Form>
       </Spin>
     </Modal>

     <!-- 复制移动模态框 -->
     <Modal
       v-model:open="copyMoveModalVisible"
       :title="`${copyMoveType === 'copy' ? '复制' : '移动'}文件到目标文件夹`"
       :footer="null"
       width="800px"
       @cancel="hideCopyMoveModal"
     >
       <Spin :spinning="copyMoveLoading">
         <div style="max-height: 70vh; overflow-y: auto;">
           <!-- 选中的文件列表 -->
           <Card :title="`选中的文件 (${targetFiles.length} 个)`" style="margin-bottom: 16px;">
             <div v-if="targetFiles.length === 0" style="text-align: center; padding: 20px; color: #999;">
               没有选中任何文件
             </div>
             <div v-else>
               <div v-for="file in targetFiles" :key="file.id" 
                    style="display: flex; align-items: center; padding: 8px; border: 1px solid #f0f0f0; border-radius: 4px; margin-bottom: 8px;">
                 <div style="margin-right: 8px;">
                   <span v-if="file.fileType === 1">📁</span>
                   <span v-else>📄</span>
                 </div>
                 <div style="flex: 1;">
                   <div style="font-weight: 500;">{{ file.originalName || '未知文件' }}</div>
                   <div style="font-size: 12px; color: #666;">
                     路径: {{ file.path || '-' }} | 大小: {{ formatFileSize(file.size) }} | 类型: {{ file.fileType === 1 ? '文件夹' : '文件' }}
                   </div>
                 </div>
               </div>
             </div>
           </Card>

           <!-- 目标文件夹选择 -->
           <Card title="选择目标文件夹" style="margin-bottom: 16px;">
             <!-- 面包屑导航 -->
             <div style="margin-bottom: 16px; padding: 12px; background: #f5f5f5; border-radius: 6px;">
               <Space>
                 <Button 
                   @click="goBackTarget" 
                   :disabled="targetPathHistory.length <= 1"
                   size="small"
                 >
                   返回上级
                 </Button>
                 <span style="font-weight: 500;">当前路径:</span>
                 <span style="color: #1890ff;">{{ targetCurrentPath }}</span>
               </Space>
             </div>
             
             <!-- 文件夹列表 -->
             <div style="max-height: 300px; overflow-y: auto; border: 1px solid #d9d9d9; border-radius: 6px; padding: 8px;">
               <div v-for="item in targetFolderData" :key="item.id" 
                    style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid #f0f0f0; cursor: pointer;"
                    @click="enterTargetFolder(item)"
                    :style="{ backgroundColor: item.fileType === 1 ? '#f6ffed' : '#fff' }">
                 <div style="margin-right: 8px;">
                   <span v-if="item.fileType === 1">📁</span>
                   <span v-else>📄</span>
                 </div>
                 <div style="flex: 1;">
                   <div style="font-weight: 500;">{{ item.fileName }}</div>
                   <div style="font-size: 12px; color: #666;">
                     大小: {{ item.size ? (item.size / 1024 / 1024).toFixed(2) + 'MB' : '-' }} | 
                     创建时间: {{ item.createTime ? new Date(item.createTime).toLocaleString() : '-' }}
                   </div>
                 </div>
                 <div style="margin-left: 8px;">
                   <Button type="text" size="small" @click.stop="() => { targetCurrentFolderId = item.id; targetCurrentPath = item.path + item.fileName + '/'; }">
                     选择
                   </Button>
                 </div>
               </div>
               <div v-if="!targetFolderData || targetFolderData?.length === 0" style="text-align: center; padding: 20px; color: #999;">
                 当前目录为空
               </div>
             </div>
           </Card>

           <!-- 操作按钮 -->
           <div style="text-align: center; margin-top: 24px;">
             <Space>
               <Button @click="hideCopyMoveModal">取消</Button>
               <Button 
                 type="primary" 
                 @click="executeCopyMove" 
                 :loading="copyMoveLoading"
               >
                 {{ copyMoveType === 'copy' ? '复制' : '移动' }}到当前路径
               </Button>
             </Space>
           </div>
         </div>
       </Spin>
     </Modal>
   </div>
 </template>

<style scoped>
.ant-upload-drag {
  border: 2px dashed #d9d9d9;
  border-radius: 6px;
  background: #fafafa;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s;
}

.ant-upload-drag:hover {
  border-color: #1890ff;
}

.ant-upload-drag.ant-upload-drag-hover {
  border-color: #1890ff;
}

.ant-upload-drag p.ant-upload-drag-icon {
  margin-bottom: 8px;
}

.ant-upload-drag p.ant-upload-text {
  margin: 0 0 4px;
  color: rgba(0, 0, 0, 0.85);
  font-size: 16px;
}

 .ant-upload-drag p.ant-upload-hint {
   color: rgba(0, 0, 0, 0.45);
   font-size: 14px;
 }
 
 /* 文件夹点击效果 */
 .file-item {
   transition: all 0.3s ease;
 }
 
 .file-item:hover {
   transform: translateY(-2px);
   box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
 }
 
 .file-item.folder {
   cursor: pointer;
 }
 
 .file-item.folder:hover {
   background-color: #f6ffed;
   border-color: #52c41a;
 }
</style>
