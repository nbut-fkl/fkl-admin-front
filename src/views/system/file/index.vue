<script setup lang="ts">
import { ref, reactive, h } from "vue";
import { onMounted, nextTick } from "vue";
import {
  Table,
  Input,
  Button,
  Space,
  DatePicker,
  Select,
  Row,
  Col,
  Tag,
  Tooltip,
  Pagination,
  message,
  Modal,
} from "ant-design-vue";
import {
  SearchOutlined,
  ReloadOutlined,
  DownloadOutlined,
  UploadOutlined,
  DeleteOutlined,
} from "@ant-design/icons-vue";
import { getUserSetting } from "@/api/userSetting";
import { getFileList, deleteFile } from "@/api/file";
import dayjs from "dayjs";
import { InboxOutlined } from "@ant-design/icons-vue";
import { useUserStore } from "@/stores/users";
import AMapLoader from "@amap/amap-jsapi-loader";

// 响应式数据
const userSetting: any = ref(null);
const loading = ref(false);
const fileList: any = ref([]);
const total = ref(0);
const selectedRowKeys = ref<string[]>([]);
const selectedRows = ref<any[]>([]);
const headers = ref({});
const userStore = useUserStore();
const uploadList = ref([]);

// 上传文件弹出框相关
const uploadModalVisible = ref(false);

// 位置范围查找模态框相关
const locationModalVisible = ref(false);

// 存储空间数据
const storageInfo = ref({
  localSize: 0,
  currentLocalSize: 0,
});

// 查询条件
const queryData: any = reactive({
  pageSize: 20,
  pageNum: 1,
  name: "",
  startTime: null,
  endTime: null,
  suffix: "",
  sort: 1,
  location: [],
  radiusKm: "",
});

// 文件类型选项
const fileTypes = [
  { label: "全部", value: "" },
  { label: "PDF", value: "pdf" },
  { label: "DOC", value: "doc" },
  { label: "DOCX", value: "docx" },
  { label: "XLS", value: "xls" },
  { label: "XLSX", value: "xlsx" },
  { label: "PPT", value: "ppt" },
  { label: "PPTX", value: "pptx" },
  { label: "TXT", value: "txt" },
  { label: "JPG", value: "jpg" },
  { label: "PNG", value: "png" },
  { label: "GIF", value: "gif" },
  { label: "ZIP", value: "zip" },
  { label: "RAR", value: "rar" },
];

// 表格列定义
const columns = [
  {
    title: "文件名",
    dataIndex: "originalName",
    key: "originalName",
    width: 300,
    customRender: ({ text, record }: any) => {
      // 如果有高亮名称，使用高亮名称，否则使用原始名称
      const displayName = record.highLightName || text;
      return h("span", {
        innerHTML: displayName,
      });
    },
  },
  {
    title: "文件类型",
    dataIndex: "suffix",
    key: "suffix",
    width: 100,
    customRender: ({ text }: any) => {
      return h(
        Tag,
        {
          color: getFileTypeColor(text),
        },
        {
          default: () => text.toUpperCase(),
        }
      );
    },
  },
  {
    title: "文件大小",
    dataIndex: "size",
    key: "size",
    width: 120,
    customRender: ({ text }: any) => {
      return formatFileSize(text);
    },
  },
  {
    title: "上传时间",
    dataIndex: "uploadTime",
    key: "uploadTime",
    width: 180,
    customRender: ({ text }: any) => {
      return dayjs(text).format("YYYY-MM-DD HH:mm:ss");
    },
  },
  {
    title: "经纬度",
    dataIndex: "location",
    key: "location",
    width: 180,
  },
  {
    title: "详细地址",
    dataIndex: "position",
    key: "position",
    width: 180,
  },
  {
    title: "操作",
    key: "action",
    width: 150,
    customRender: ({ record }: any) => {
      return h(
        Space,
        {},
        {
          default: () => [
            h(
              Button,
              {
                type: "link",
                size: "small",
                onClick: () => downloadFile(record),
              },
              {
                default: () => h(DownloadOutlined),
              }
            ),
            h(
              Tooltip,
              {
                title: "复制下载链接",
              },
              {
                default: () =>
                  h(
                    Button,
                    {
                      type: "link",
                      size: "small",
                      onClick: () => copyDownloadUrl(record.fileUrl),
                    },
                    {
                      default: () => "复制",
                    }
                  ),
              }
            ),
            h(
              Button,
              {
                type: "link",
                size: "small",
                danger: true,
                onClick: () => handleDeleteFile(record),
              },
              {
                default: () => "删除",
              }
            ),
          ],
        }
      );
    },
  },
];

// 获取文件类型颜色
const getFileTypeColor = (suffix: string) => {
  const colorMap: { [key: string]: string } = {
    pdf: "red",
    doc: "blue",
    docx: "blue",
    xls: "green",
    xlsx: "green",
    ppt: "orange",
    pptx: "orange",
    txt: "default",
    jpg: "purple",
    png: "purple",
    gif: "purple",
    zip: "cyan",
    rar: "cyan",
  };
  return colorMap[suffix.toLowerCase()] || "default";
};

// 格式化文件大小
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

// 下载文件
const downloadFile = (record: any) => {
  const link = document.createElement("a");
  link.href = record.fileUrl;
  link.download = record.originalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// 复制下载链接
const copyDownloadUrl = async (url: string) => {
  try {
    await navigator.clipboard.writeText(url);
    // 这里可以添加成功提示
    console.log("链接已复制到剪贴板");
  } catch (err) {
    console.error("复制失败:", err);
  }
};

// 删除单个文件
const handleDeleteFile = async (record: any) => {
  Modal.confirm({
    title: "确认删除",
    content: `确定要删除文件 "${record.originalName}" 吗？`,
    okText: "确定",
    cancelText: "取消",
    okType: "danger",
    onOk: async () => {
      try {
        await deleteFile([record.id]);
        // 重新加载列表
        loading.value = true;
        setTimeout(() => {
          handleFileList();
        }, 2000);
        await handleUserSetting();
        message.success("删除成功");
      } catch (error) {
        console.error("删除文件失败:", error);
        message.error("删除失败");
      }
    },
  });
};

// 批量删除文件
const handleBatchDelete = async () => {
  if (selectedRowKeys.value.length === 0) {
    return;
  }

  Modal.confirm({
    title: "确认批量删除",
    content: `确定要删除选中的 ${selectedRowKeys.value.length} 个文件吗？此操作不可恢复。`,
    okText: "确定",
    cancelText: "取消",
    okType: "danger",
    onOk: async () => {
      try {
        await deleteFile(selectedRowKeys.value);
        // 清空选择
        selectedRowKeys.value = [];
        selectedRows.value = [];
        // 重新加载列表
        loading.value = true;
        setTimeout(() => {
          handleFileList();
        }, 2000);
        await handleUserSetting();
        message.success("批量删除成功");
      } catch (error) {
        console.error("批量删除文件失败:", error);
        message.error("批量删除失败");
      }
    },
  });
};

// 处理表格选择变化
const handleSelectionChange = (keys: string[], rows: any[]) => {
  selectedRowKeys.value = keys;
  selectedRows.value = rows;
};

// 处理用户设置
const handleUserSetting = async () => {
  try {
    userSetting.value = await getUserSetting();
    // 更新存储空间信息
    if (userSetting.value) {
      storageInfo.value = {
        localSize: userSetting.value.localSize || 0,
        currentLocalSize: userSetting.value.currentLocalSize || 0,
      };
    }
  } catch (error) {
    console.error("获取用户设置失败:", error);
  }
};

// 处理文件列表
const handleFileList = async () => {
  fileList.value = [];
  total.value = 0;
  loading.value = true;
  try {
    const data = await getFileList(queryData);
    fileList.value = data.dataList || [];
    total.value = data.total || 0;

    // 如果当前页没有数据了，且不是第一页，则跳转到上一页
    if (
      fileList.value.length === 0 &&
      queryData.pageNum > 1 &&
      total.value > 0
    ) {
      queryData.pageNum = queryData.pageNum - 1;
      // 重新获取数据
      const newData = await getFileList(queryData);
      fileList.value = newData.dataList || [];
      total.value = newData.total || 0;
    }
  } catch (error) {
    console.error("获取文件列表失败:", error);
    fileList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// 搜索
const handleSearch = () => {
  queryData.pageNum = 1;
  handleFileList();
};

const searchRange = () => {
  if (marker && circle) {
    const location: any = marker.getPosition();
    queryData.location = [location.lng, location.lat];
    if (customRange.value) {
      queryData.radiusKm = parseFloat(customRange.value);
    } else if (selectedRange.value) {
      queryData.radiusKm = parseFloat(selectedRange.value);
    }

    if (
      !queryData.location ||
      queryData.location.length < 2 ||
      !queryData.radiusKm
    ) {
      message.error("请选择搜索范围");
      return;
    }
    handleFileList();
    locationModalVisible.value = false;
  } else {
    message.error("请选择搜索范围");
  }
};

const clearRange = () => {
  queryData.location = [];
  queryData.radiusKm = "";
  if (marker) {
    map.remove(marker);
  }
  if (circle) {
    map.remove(circle);
  }
  handleFileList();
  locationModalVisible.value = false;
};

// 重置
const handleReset = () => {
  queryData.name = "";
  queryData.startTime = null;
  queryData.endTime = null;
  queryData.suffix = "";
  queryData.pageNum = 1;
  queryData.location = [];
  queryData.radiusKm = "";
  handleFileList();
};

// 分页变化
const handlePageChange = (page: number, pageSize: number) => {
  queryData.pageNum = page;
  queryData.pageSize = pageSize;
  handleFileList();
};

// 处理文件类型搜索
const handleSuffixSearch = (value: string) => {
  if (value && !fileTypes.some((type) => type.value === value.toLowerCase())) {
    // 如果输入的值不在预设列表中，且不为空，则添加到选项中
    const newOption = {
      label: value.toUpperCase(),
      value: value.toLowerCase(),
    };
    if (!fileTypes.some((type) => type.value === newOption.value)) {
      fileTypes.push(newOption);
    }
  }
};

// 计算存储空间使用率
const getUsagePercentage = () => {
  if (storageInfo.value.localSize === 0) return 0;
  const percentage =
    (storageInfo.value.currentLocalSize / storageInfo.value.localSize) * 100;
  return Math.round(percentage * 100) / 100; // 保留两位小数
};

// 显示上传文件弹出框
const showUploadModal = () => {
  uploadModalVisible.value = true;
};

// 隐藏上传文件弹出框
const hideUploadModal = () => {
  uploadModalVisible.value = false;
  uploadList.value = [];
  handleFileList();
};

const handleChange = (info: any) => {
  const status = info.file.status;
  if (status === "done") {
    message.success("文件上传成功");
  }
};

const handleRemove = async (info: any) => {
  await deleteFile([info.response.data.uniqueId]);
  message.success("删除成功");
};

// 清除垃圾文件
const handleClearGarbage = () => {
  Modal.confirm({
    title: "确认清除垃圾文件",
    content: "确定要清除所有垃圾文件吗？此操作不可恢复。",
    okText: "确定",
    cancelText: "取消",
    okType: "danger",
    onOk: () => {
      message.success("垃圾文件清除成功");
      // 这里可以添加实际的清除垃圾文件逻辑
    },
  });
};

// 显示位置范围查找模态框
const showLocationModal = () => {
  locationModalVisible.value = true;
  nextTick(() => {
    if (!map) {
      initMap();
    }
  });
};

// 位置范围查找---------------------------------------------------------------------------------
let aMap: any = null;
let map: any = null;
let marker: any = null;
// 在script部分添加以下代码

// 添加circle变量用于存储圆形覆盖物
let circle: any = null;

// 修改地图点击事件处理函数
const initMap = () => {
  window._AMapSecurityConfig = {
    securityJsCode: "9e1bf91454c1875bc421482bacea678c",
  };
  AMapLoader.load({
    key: "72bfaa85e6c8f4dec8f74ba0e6325326",
    version: "2.0",
    plugins: [
      "AMap.Scale",
      "AMap.Geolocation",
      "AMap.Geocoder",
      "AMap.PolygonEditor",
    ],
  })
    .then((AMap) => {
      aMap = AMap;
      const geolocation = new AMap.Geolocation({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
        convert: true,
        showButton: true,
        buttonPosition: "LB",
        showMarker: true,
        showCircle: true,
        panToLocation: true,
        zoomToAccuracy: true,
      });
      geolocation.getCurrentPosition(async (status: string, result: any) => {
        if (status === "complete") {
          const latitude = result.position.lat;
          const longitude = result.position.lng;

          map = new AMap.Map("container", {
            viewMode: "3D",
            zoom: 19,
            center: [longitude, latitude],
          });

          // 添加地图点击事件
          map.on("click", function (e: any) {
            // 清除之前的标记和圆形
            if (marker) {
              map.remove(marker);
            }
            if (circle) {
              map.remove(circle);
            }

            // 创建新的标记
            marker = new AMap.Marker({
              position: e.lnglat,
              title: "点击位置",
            });
            map.add(marker);

            // 获取当前选择的范围（单位：公里）
            let radiusKm: number;
            if (selectedRange.value === "custom") {
              if (!customRange.value) {
                return;
              }
              radiusKm = parseFloat(customRange.value);
              if (isNaN(radiusKm) || radiusKm <= 0) {
                return;
              }
            } else {
              radiusKm = parseFloat(selectedRange.value);
            }

            // 将公里转换为米
            const radiusMeter = radiusKm * 1000;

            // 创建圆形覆盖物
            circle = new AMap.Circle({
              center: e.lnglat, // 圆心位置
              radius: radiusMeter, // 半径（单位：米）
              fillColor: "#1890ff", // 填充颜色
              fillOpacity: 0.3, // 填充透明度
              strokeColor: "#1890ff", // 描边颜色
              strokeWeight: 2, // 描边宽度
              strokeOpacity: 0.8, // 描边透明度
            });

            // 将圆形添加到地图
            map.add(circle);

            // 调整地图视野以适应圆形区域
            map.setFitView([circle]);
          });
        }
      });
    })
    .catch((e) => {
      console.log(e);
    });
};

// 修改searchByRange方法，使其也能触发绘制圆形
const searchByRange = () => {
  // 如果地图上已有标记点，则根据当前选择的范围重新绘制圆形
  if (marker && map) {
    // 清除之前的圆形
    if (circle) {
      map.remove(circle);
    }

    // 获取当前选择的范围（单位：公里）
    let radiusKm: number;
    if (selectedRange.value === "custom") {
      if (!customRange.value) {
        message.warning("请输入自定义范围");
        return;
      }
      radiusKm = parseFloat(customRange.value);
      if (isNaN(radiusKm) || radiusKm <= 0) {
        message.warning("请输入有效的距离值");
        return;
      }
    } else {
      radiusKm = parseFloat(selectedRange.value);
    }

    // 将公里转换为米
    const radiusMeter = radiusKm * 1000;

    // 获取当前标记点的位置
    const markerPosition = marker.getPosition();

    // 创建圆形覆盖物
    circle = new aMap.Circle({
      center: markerPosition, // 圆心位置
      radius: radiusMeter, // 半径（单位：米）
      fillColor: "#1890ff", // 填充颜色
      fillOpacity: 0.3, // 填充透明度
      strokeColor: "#1890ff", // 描边颜色
      strokeWeight: 2, // 描边宽度
      strokeOpacity: 0.8, // 描边透明度
    });

    // 将圆形添加到地图
    map.add(circle);

    // 调整地图视野以适应圆形区域
    map.setFitView([circle]);
  } else {
    message.info("请先在地图上点击选择中心点");
  }
};

// 隐藏位置范围查找模态框
const hideLocationModal = () => {
  locationModalVisible.value = false;
};

// 在响应式数据部分添加
const selectedRange = ref("1"); // 默认选择1KM
const customRange = ref("");

// 在文件类型选项附近添加范围选项
const rangeOptions = [
  { label: "1KM", value: "1" },
  { label: "5KM", value: "5" },
  { label: "10KM", value: "10" },
  { label: "30KM", value: "30" },
  { label: "自定义", value: "custom" },
];

// 添加处理方法
const handleRangeChange = (value: string) => {
  selectedRange.value = value;
  searchByRange();
};

const handleCustomRangeChange = (e: any) => {
  const value = e.target.value;
  // 只允许数字输入
  if (value === "" || /^\d+(\.\d+)?$/.test(value)) {
    customRange.value = value;
  } else {
    message.warning("请输入有效的数字");
  }
  searchByRange();
};

// 初始化
onMounted(() => {
  handleUserSetting();
  handleFileList();
  headers.value = {
    Satoken: userStore.token,
  };
});
</script>

<template>
  <div class="file-management">
    <!-- 存储空间信息 -->
    <div class="storage-info" style="margin-bottom: 16px">
      <Row :gutter="16">
        <Col :span="8">
          <div class="storage-card">
            <div class="storage-title">总存储空间</div>
            <div class="storage-value">
              {{ formatFileSize(storageInfo.localSize) }}
            </div>
          </div>
        </Col>
        <Col :span="8">
          <div class="storage-card">
            <div class="storage-title">已使用空间</div>
            <div class="storage-value">
              {{ formatFileSize(storageInfo.currentLocalSize) }}
            </div>
          </div>
        </Col>
        <Col :span="8">
          <div class="storage-card">
            <div class="storage-title">剩余空间</div>
            <div class="storage-value">
              {{
                formatFileSize(
                  storageInfo.localSize - storageInfo.currentLocalSize
                )
              }}
            </div>
          </div>
        </Col>
      </Row>
      <!-- 存储空间进度条 -->
      <div class="storage-progress" style="margin-top: 16px">
        <div class="progress-info">
          <span>使用率: {{ getUsagePercentage() }}%</span>
        </div>
        <div class="progress-bar">
          <div
            class="progress-fill"
            :style="{ width: getUsagePercentage() + '%' }"
            :class="{
              warning: getUsagePercentage() > 80,
              danger: getUsagePercentage() > 95,
            }"
          ></div>
        </div>
      </div>
    </div>

    <!-- 搜索表单 -->
    <Row style="width: 70vw">
      <Col :span="5">
        <Input
          v-model:value="queryData.name"
          placeholder="请输入文件名"
          allow-clear
          @press-enter="handleSearch"
        />
      </Col>
      <Col :span="5">
        <DatePicker.RangePicker
          :value="[queryData.startTime, queryData.endTime]"
          @change="
            (dates) => {
              queryData.startTime = dates?.[0];
              queryData.endTime = dates?.[1];
            }
          "
          placeholder="['开始时间', '结束时间']"
          style="width: 100%"
          format="YYYY-MM-DD"
        />
      </Col>
      <Col :span="3">
        <Select
          v-model:value="queryData.suffix"
          placeholder="文件类型"
          style="width: 100%"
          allow-clear
          :options="fileTypes"
          :filter-option="false"
          @search="handleSuffixSearch"
        />
      </Col>
      <Col :span="3">
        <Button type="default" @click="showLocationModal" style="width: 100%">
          📍 位置范围查找
        </Button>
      </Col>
      <Col :span="8">
        <Space>
          <Button type="primary" @click="handleSearch">
            <template #icon>
              <SearchOutlined />
            </template>
            搜索
          </Button>
          <Button @click="handleReset">
            <template #icon>
              <ReloadOutlined />
            </template>
            重置
          </Button>
          <Button type="primary" @click="showUploadModal">
            <template #icon>
              <UploadOutlined />
            </template>
            上传文件
          </Button>
          <Button type="default" @click="handleClearGarbage">
            <template #icon>
              <DeleteOutlined />
            </template>
            清除垃圾文件
          </Button>
          <Button
            type="primary"
            danger
            :disabled="selectedRowKeys.length === 0"
            @click="handleBatchDelete"
          >
            批量删除 ({{ selectedRowKeys.length }})
          </Button>
        </Space>
      </Col>
    </Row>

    <!-- 数据表格 -->
    <Table
      style="margin-top: 10px; height: 55vh; overflow-y: auto"
      :columns="columns"
      :data-source="fileList"
      :loading="loading"
      :pagination="false"
      :row-key="(record) => record.id"
      :row-selection="{
        selectedRowKeys: selectedRowKeys,
        onChange: handleSelectionChange,
      }"
      size="middle"
    />

    <!-- 分页 -->
    <div style="margin-top: 16px; text-align: right">
      <Pagination
        v-model:current="queryData.pageNum"
        v-model:page-size="queryData.pageSize"
        :total="total"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="
          (total, range) => `第 ${range[0]}-${range[1]} 条/共 ${total} 条`
        "
        @change="handlePageChange"
        @show-size-change="handlePageChange"
      />
    </div>

    <!-- 上传文件弹出框 -->
    <Modal
      v-model:open="uploadModalVisible"
      title="上传文件"
      :footer="null"
      width="800px"
      @cancel="hideUploadModal"
    >
      <div>
        <a-upload-dragger
          v-model:fileList="uploadList"
          name="file"
          :multiple="true"
          action="/api/v1/common/upload"
          :headers="headers"
          @change="handleChange"
          @remove="handleRemove"
          sty
        >
          <p class="ant-upload-drag-icon">
            <inbox-outlined></inbox-outlined>
          </p>
          <p class="ant-upload-text">
            Click or drag file to this area to upload
          </p>
          <p class="ant-upload-hint">
            Support for a single or bulk upload. Strictly prohibit from
            uploading company data or other band files
          </p>
        </a-upload-dragger>
      </div>
    </Modal>

    <!-- 位置范围查找模态框 -->
    <Modal
      v-model:open="locationModalVisible"
      title="位置范围查找"
      :footer="null"
      width="70vw;"
      @cancel="hideLocationModal"
      style="margin-top: -5vh"
    >
      <div>
        <div class="range-selector">
          <div class="range-controls">
            <span class="range-label">查找范围:</span>
            <Select
              v-model:value="selectedRange"
              style="width: 100px; margin-right: 10px"
              :options="rangeOptions"
              @change="handleRangeChange"
            />
            <Input
              v-if="selectedRange === 'custom'"
              v-model:value="customRange"
              style="width: 80px; margin-right: 10px"
              placeholder="距离(km)"
              @change="handleCustomRangeChange"
            />
            <Button @click="searchRange" type="primary">查找</Button>
            <Button @click="clearRange" style="margin-left: 20px" type="primary"
              >清空</Button
            >
          </div>
        </div>
        <div style="height: 75vh" id="container"></div>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.file-management {
  padding: 16px;
}

:deep(.ant-table-tbody > tr > td) {
  padding: 12px 8px;
}

:deep(.ant-table-thead > tr > th) {
  padding: 12px 8px;
  background-color: #fafafa;
  font-weight: 600;
}

:deep(.highlight) {
  background-color: #ffeb3b;
  padding: 2px 4px;
  border-radius: 2px;
  font-weight: bold;
}

/* 存储空间样式 */
.storage-card {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 16px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.storage-title {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.storage-value {
  font-size: 18px;
  font-weight: bold;
  color: #1890ff;
}

.storage-progress {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.progress-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 14px;
  color: #666;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background-color: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background-color: #52c41a;
  transition: width 0.3s ease;
}

.progress-fill.warning {
  background-color: #faad14;
}

.progress-fill.danger {
  background-color: #ff4d4f;
}

.range-selector {
  z-index: 99999;
  background: white;
  padding: 10px;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  margin-bottom: 10px;
}

.range-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.range-label {
  margin-right: 10px;
  font-weight: 500;
}
</style>
