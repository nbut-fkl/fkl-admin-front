<script setup lang="ts">
import { checkInHandle } from "@/api/commonConfig.ts";
import { ref } from "vue";
import { onMounted, onUnmounted, onBeforeUnmount } from "vue";
import AMapLoader from "@amap/amap-jsapi-loader";
import { message } from "ant-design-vue";
import dayjs from "dayjs";
import { uniqueId } from "lodash";

const configData: any = ref(null);
let map: any = null;
let aMap: any = null;
let polygonEditor: any = null;
let currentPolygon: any = null;
let polygonList: any[] = []; // 用于跟踪所有多边形的数组
let isEditing = ref(false);
const showPolygonModal = ref(false);
const polygonForm = ref({
  name: "",
  description: "",
});
const editingUniqueId = ref(null);

// 新增功能相关状态
const activeTab = ref("location"); // 当前激活的标签页
const showTimeModal = ref(false);
const showConfigModal = ref(false);

// 打卡时间相关状态
const timeForm: any = ref({
  uniqueId: "",
  name: "",
  remark: "",
  startTime: null,
  endTime: null,
});
const showTimeFormModal = ref(false);

declare global {
  interface Window {
    _AMapSecurityConfig: any;
  }
}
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
      if (
        configData.value &&
        configData.value.checkInLocations &&
        configData.value.checkInLocations.length > 0
      ) {
        // TODO:之后使用中心点
        const data = configData.value.checkInLocations[0].location[0];
        console.log(data);
        map = new AMap.Map("container", {
          viewMode: "3D",
          zoom: 19,
          center: [data[0], data[1]],
        });
        polygonEditor = new AMap.PolygonEditor(map);

        drawExistingPolygons();
      } else {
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
            polygonEditor = new AMap.PolygonEditor(map);
          }
        });
      }
    })
    .catch((e) => {
      console.log(e);
    });
};

// 绘制已有的考勤范围
const drawExistingPolygons = async () => {
  configData.value = await checkInHandle({
    type: 0,
  });
  if (configData.value && configData.value.checkInLocations) {
    configData.value.checkInLocations.forEach((locationData: any) => {
      const path = locationData.location.map(
        (point: number[]) => new aMap.LngLat(point[0], point[1])
      );

      const polygon = new aMap.Polygon({
        path: path,
        fillColor: "#ccebc5",
        strokeOpacity: 1,
        fillOpacity: 0.5,
        strokeColor: "#2b8cbe",
        strokeWeight: 1,
        strokeStyle: "dashed",
        strokeDasharray: [5, 5],
      });

      map.add(polygon);
      polygonList.push({
        polygon,
        uniqueId: locationData.uniqueId,
        name: locationData.name,
        remark: locationData.remark,
      });

      // 添加label显示名称
      const bounds = polygon.getBounds();
      if (bounds) {
        const center = bounds.getCenter();
        const label = new aMap.Text({
          text: locationData.name,
          position: center,
          style: {
            background: "#fff",
            border: "1px solid #2b8cbe",
            padding: "2px 8px",
            borderRadius: "4px",
          },
        });
        map.add(label);
        // 让label跟随polygon移动
        polygon.on("change", () => {
          const newCenter = polygon.getBounds().getCenter();
          label.setPosition(newCenter);
        });
      }

      // 为已有polygon添加双击编辑功能
      polygon.on("dblclick", () => {
        if (polygonEditor) {
          polygonEditor.setTarget(polygon);
          polygonEditor.open();
          isEditing.value = true;
          currentPolygon = polygon;
          editingUniqueId.value = locationData.uniqueId;
          polygonForm.value = {
            name: locationData.name,
            description: locationData.remark,
          };
          showPolygonModal.value = true;
          document.addEventListener("keyup", handleEscKey);
        }
      });
    });
  }
};

const startDrawPolygon = () => {
  // 创建一个新的多边形，需要提供初始的path
  const center = map.getCenter();
  const initialPath = [
    new aMap.LngLat(center.lng - 0.0005, center.lat - 0.0005),
    new aMap.LngLat(center.lng + 0.0005, center.lat - 0.0005),
    new aMap.LngLat(center.lng + 0.0005, center.lat + 0.0005),
    new aMap.LngLat(center.lng - 0.0005, center.lat + 0.0005),
  ];

  const polygon = new aMap.Polygon({
    path: initialPath,
    fillColor: "#ccebc5",
    strokeOpacity: 1,
    fillOpacity: 0.5,
    strokeColor: "#2b8cbe",
    strokeWeight: 1,
    strokeStyle: "dashed",
    strokeDasharray: [5, 5],
  });

  map.add(polygon);
  currentPolygon = polygon;
  polygonList.push({ polygon });

  // 立即进入编辑状态
  if (polygonEditor) {
    polygonEditor.setTarget(polygon);
    polygonEditor.open();
    isEditing.value = true;
    document.addEventListener("keyup", handleEscKey);
  }

  // 弹出对话框填写信息
  showPolygonModal.value = true;
  editingUniqueId.value = null; // 新建

  // 双击多边形进入编辑
  polygon.on("dblclick", () => {
    if (polygonEditor) {
      polygonEditor.setTarget(polygon);
      polygonEditor.open();
      isEditing.value = true;
      currentPolygon = polygon;
      editingUniqueId.value = null;
      showPolygonModal.value = true;
      document.addEventListener("keyup", handleEscKey);
    }
  });
};

// 处理ESC键事件
const handleEscKey = async (e: KeyboardEvent) => {
  if (e.key === "Escape") {
    // 结束编辑
    if (polygonEditor) {
      polygonEditor.close();
    }
    isEditing.value = false;
    // 移除事件监听
    document.removeEventListener("keyup", handleEscKey);

    // 获取多边形边界经纬度
    if (currentPolygon) {
      const path = currentPolygon.getPath();
      const lnglatList = path.map((point: any) => [point.lng, point.lat]);
      if (polygonForm.value.name.trim() !== "") {
        if (editingUniqueId.value) {
          // 编辑
          await checkInHandle({
            type: 2,
            uniqueId: editingUniqueId.value,
            name: polygonForm.value.name,
            remark: polygonForm.value.description,
            location: lnglatList,
          });
        } else {
          // 新增
          await checkInHandle({
            type: 1,
            name: polygonForm.value.name,
            remark: polygonForm.value.description,
            location: lnglatList,
          });
        }
        polygonForm.value = { name: "", description: "" };
        editingUniqueId.value = null;
        clearAllPolygons();
        drawExistingPolygons();
      }
    }
  }
};

const handlePolygonSubmit = () => {
  if (polygonForm.value.name.trim() === "") {
    message.error("请输入考勤范围名称");
    return;
  }
  showPolygonModal.value = false;
  // 不做任何提交，等待ESC
};

const handlePolygonCancel = () => {
  showPolygonModal.value = false;
  polygonForm.value = { name: "", description: "" };
  editingUniqueId.value = null;
  // 取消时删除多边形
  if (currentPolygon && map) {
    map.remove(currentPolygon);
    // 从列表中移除
    const index = polygonList.indexOf(currentPolygon);
    if (index > -1) {
      polygonList.splice(index, 1);
    }
    currentPolygon = null;
    if (polygonEditor) {
      polygonEditor.close();
    }
    isEditing.value = false;
  }
  clearAllPolygons();
  drawExistingPolygons();
};

// 清空地图上所有多边形的方法
const clearAllPolygons = () => {
  // 移除所有多边形
  polygonList.forEach((item) => {
    if (map) {
      map.remove(item.polygon);
    }
  });

  // 清空数组
  polygonList = [];

  // 重置当前多边形
  currentPolygon = null;

  // 关闭编辑器
  if (polygonEditor) {
    polygonEditor.close();
  }

  isEditing.value = false;
};

// 在组件卸载前清理事件监听
onBeforeUnmount(() => {
  document.removeEventListener("keyup", handleEscKey);
});

onMounted(async () => {
  configData.value = await checkInHandle({
    type: 0,
  });
  initMap();
});

const removePolygon = async () => {
  if (currentPolygon && map) {
    const index = polygonList.findIndex(
      (item) => item.polygon === currentPolygon
    );
    const uniqueId = polygonList[index].uniqueId;
    await checkInHandle({
      type: 3,
      uniqueId,
    });
    clearAllPolygons();
    drawExistingPolygons();
  }
};

// 打卡时间相关函数
const addTimeSchedule = () => {
  timeForm.value = {
    uniqueId: "",
    name: "",
    remark: "",
    startTime: null,
    endTime: null,
  };
  showTimeFormModal.value = true;
};

const editTimeSchedule = (item: any) => {
  // 将时间字符串转换为时间对象
  const parseTimeString = (timeStr: string) => {
    if (!timeStr) return null;
    const [hour, minute] = timeStr.split(".").map(Number); // 分割成小时和分钟

    const timeDayjs = dayjs().hour(hour).minute(minute);
    return timeDayjs;
  };

  timeForm.value = {
    uniqueId: item.uniqueId,
    name: item.name,
    remark: item.remark || "",
    startTime: parseTimeString(item.time[0]),
    endTime: parseTimeString(item.time[1]),
  };
  showTimeFormModal.value = true;
};

const deleteTimeSchedule = async (item: any) => {
  await checkInHandle({
    type: 6,
    uniqueId: item.uniqueId,
  });
  configData.value = await checkInHandle({
    type: 0,
  });
};

const checkInTimeBindList = ref([])
const checkInTimeBindTotal = ref(0)
const showAuthorizationModal = ref(false)
const currentTimeItem = ref<any>(null)
const currentCheckInTimeUniqueId = ref('')
const searchNickName = ref('')
const currentPage = ref(1)
const pageSize = ref(10)

const toggleAuthorization = async (item: any) => {
  currentTimeItem.value = item
  searchNickName.value = ''
  currentPage.value = 1
  currentCheckInTimeUniqueId.value = item.uniqueId
  
  await loadAuthorizationData()
  showAuthorizationModal.value = true
};

const loadAuthorizationData = async () => {
  if (!currentTimeItem.value) return;
  
  const data = await checkInHandle({
    type: 7,
    uniqueId: currentTimeItem.value.uniqueId,
    pageSize: pageSize.value,
    pageNum: currentPage.value,
    nickName: searchNickName.value
  })
  checkInTimeBindTotal.value = data.total
  checkInTimeBindList.value = data.dataList
};

const handleSearch = () => {
  currentPage.value = 1
  loadAuthorizationData()
};

const handlePageChange = (page: number) => {
  currentPage.value = page
  loadAuthorizationData()
};

const handleAuthorizationCancel = () => {
  showAuthorizationModal.value = false;
};

const handleTimeSubmit = async () => {
  if (!timeForm.value.name.trim()) {
    message.error("请输入排班名称");
    return;
  }
  if (!timeForm.value.startTime || !timeForm.value.endTime) {
    message.error("请选择上班和下班时间");
    return;
  }

  // 格式化时间为 HH.mm 格式
  const formatTimeForSubmit = (time: any) => {
    const dayjsTime: any = dayjs(time);
    const hours = dayjsTime.hour();
    const minutes = dayjsTime.minute();
    return `${hours}.${minutes.toString().padStart(2, "0")}`;
  };

  await checkInHandle({
    type: timeForm.value.uniqueId ? 5 : 4,
    uniqueId: timeForm.value.uniqueId,
    name: timeForm.value.name,
    remark: timeForm.value.remark,
    time: [
      formatTimeForSubmit(timeForm.value.startTime),
      formatTimeForSubmit(timeForm.value.endTime),
    ],
  });
  showTimeFormModal.value = false;
  configData.value = await checkInHandle({
    type: 0,
  });
};

const handleTimeCancel = () => {
  showTimeFormModal.value = false;
  timeForm.value = {
    uniqueId: "",
    name: "",
    remark: "",
    startTime: null,
    endTime: null,
  };
};

const handleUserBind = async (userId:any,bindFlag:any)=>{
  await checkInHandle({
    type: 8,
    userId,
    bindFlag:!bindFlag,
    uniqueId: currentCheckInTimeUniqueId.value,
  });
  message.success("操作成功");
 loadAuthorizationData()
}

onUnmounted(() => {
  // 先关闭多边形编辑器
  if (polygonEditor) {
    polygonEditor.close();
    polygonEditor = null;
  }
  // 删除所有多边形
  clearAllPolygons();
  // 再销毁地图
  if (map) {
    map.destroy();
    map = null;
  }
});
</script>

<template>
  <div>
    <!-- 功能标签页 -->
    <div class="tabs-container">
      <a-tabs v-model:activeKey="activeTab">
        <a-tab-pane key="location" tab="考勤位置">
          <div class="location-tab">
            <!-- 操作按钮区域 -->
            <div class="action-bar">
              <div class="button-group">
                <a-button
                  size="small"
                  type="primary"
                  @click="startDrawPolygon"
                  class="action-btn"
                >
                  <template #icon>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                    </svg>
                  </template>
                  添加考勤位置
                </a-button>
                <a-button
                  size="small"
                  v-if="isEditing"
                  type="danger"
                  @click="removePolygon"
                  class="action-btn danger"
                >
                  <template #icon>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path
                        d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
                      />
                    </svg>
                  </template>
                  删除位置
                </a-button>
              </div>
              <div class="info-text">
                点击'添加考勤位置'开始绘制，双击已有位置进行编辑，按ESC键完成编
              </div>
            </div>

            <!-- 地图容器 -->
            <div class="map-container">
              <div style="height: 68vh" id="container" class="map"></div>
            </div>
          </div>
        </a-tab-pane>

        <a-tab-pane key="time" tab="打卡时间">
          <div class="time-tab">
            <div class="time-content">
              <!-- 操作按钮 -->
              <div class="time-header-actions">
                <a-button
                  type="primary"
                  @click="addTimeSchedule"
                  class="add-btn"
                >
                  <template #icon>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                    </svg>
                  </template>
                  添加排班
                </a-button>
              </div>

              <!-- 排班列表 -->
              <div class="time-list">
                <a-empty
                  v-if="
                    !configData?.checkInTimes ||
                    configData.checkInTimes.length === 0
                  "
                  description="暂无排班数据，点击上方按钮添加排班"
                />

                <div v-else class="schedule-list">
                  <a-card
                    v-for="item in configData.checkInTimes"
                    :key="item.id"
                    class="schedule-card"
                    :title="item.name"
                  >
                    <template #extra>
                      <a-space>
                        <a-button
                          type="link"
                          size="small"
                          @click="editTimeSchedule(item)"
                        >
                          编辑
                        </a-button>
                        <a-button
                          type="link"
                          size="small"
                          @click="toggleAuthorization(item)"
                        >
                          授权
                        </a-button>
                        <a-popconfirm
                          title="确定要删除这个排班吗？"
                          @confirm="deleteTimeSchedule(item)"
                        >
                          <a-button type="link" size="small" danger>
                            删除
                          </a-button>
                        </a-popconfirm>
                      </a-space>
                    </template>

                                          <div class="schedule-info">
                        <div class="schedule-time">
                          <span class="time-label">上班时间：</span>
                          <span class="time-value">{{ item.time[0] }}</span>
                        </div>
                        <div class="schedule-time">
                          <span class="time-label">下班时间：</span>
                          <span class="time-value">{{ item.time[1] }}</span>
                        </div>
                        <div v-if="item.remark" class="schedule-remark">
                          <span class="remark-label">备注：</span>
                          <span class="remark-value">{{ item.remark }}</span>
                        </div>
                      </div>
                  </a-card>
                </div>
              </div>
            </div>
          </div>
        </a-tab-pane>

        <a-tab-pane key="config" tab="打卡配置">
          <div class="config-tab">
            <div class="config-content">
              <div class="config-settings">
                <a-card title="基础配置" class="config-card">
                  <a-form layout="vertical">
                    <a-row :gutter="16">
                      <a-col :span="12">
                        <a-form-item label="GPS精度要求">
                          <a-select placeholder="请选择GPS精度">
                            <a-select-option value="high"
                              >高精度 (5米内)</a-select-option
                            >
                            <a-select-option value="medium"
                              >中等精度 (10米内)</a-select-option
                            >
                            <a-select-option value="low"
                              >低精度 (20米内)</a-select-option
                            >
                          </a-select>
                        </a-form-item>
                      </a-col>
                      <a-col :span="12">
                        <a-form-item label="网络要求">
                          <a-select placeholder="请选择网络要求">
                            <a-select-option value="wifi"
                              >仅WiFi</a-select-option
                            >
                            <a-select-option value="mobile"
                              >移动网络</a-select-option
                            >
                            <a-select-option value="any"
                              >任意网络</a-select-option
                            >
                          </a-select>
                        </a-form-item>
                      </a-col>
                    </a-row>

                    <a-form-item label="打卡验证方式">
                      <a-checkbox-group>
                        <a-checkbox value="location">位置验证</a-checkbox>
                        <a-checkbox value="photo">拍照验证</a-checkbox>
                        <a-checkbox value="face">人脸识别</a-checkbox>
                        <a-checkbox value="fingerprint">指纹验证</a-checkbox>
                      </a-checkbox-group>
                    </a-form-item>
                  </a-form>
                </a-card>

                <a-card title="高级配置" class="config-card">
                  <a-form layout="vertical">
                    <a-form-item label="异常处理">
                      <a-radio-group>
                        <a-radio value="strict"
                          >严格模式（异常直接拒绝）</a-radio
                        >
                        <a-radio value="warning"
                          >警告模式（异常需要确认）</a-radio
                        >
                        <a-radio value="loose"
                          >宽松模式（异常自动通过）</a-radio
                        >
                      </a-radio-group>
                    </a-form-item>

                    <a-form-item label="数据同步">
                      <a-switch
                        checked-children="开启"
                        un-checked-children="关闭"
                      />
                    </a-form-item>

                    <a-form-item label="自动备份">
                      <a-switch
                        checked-children="开启"
                        un-checked-children="关闭"
                      />
                    </a-form-item>
                  </a-form>
                </a-card>

                <a-card title="通知设置" class="config-card">
                  <a-form layout="vertical">
                    <a-form-item label="打卡提醒">
                      <a-switch
                        checked-children="开启"
                        un-checked-children="关闭"
                      />
                    </a-form-item>

                    <a-form-item label="异常通知">
                      <a-switch
                        checked-children="开启"
                        un-checked-children="关闭"
                      />
                    </a-form-item>

                    <a-form-item label="通知方式">
                      <a-checkbox-group>
                        <a-checkbox value="email">邮件通知</a-checkbox>
                        <a-checkbox value="sms">短信通知</a-checkbox>
                        <a-checkbox value="push">推送通知</a-checkbox>
                      </a-checkbox-group>
                    </a-form-item>
                  </a-form>
                </a-card>
              </div>

              <div class="config-actions">
                <a-button type="primary" size="large"> 保存配置 </a-button>
                <a-button size="large" style="margin-left: 12px">
                  重置
                </a-button>
              </div>
            </div>
          </div>
        </a-tab-pane>
      </a-tabs>
    </div>

    <!-- 考勤范围信息填写/编辑对话框 -->
    <a-modal
      v-model:open="showPolygonModal"
      :title="editingUniqueId ? '编辑考勤范围' : '新建考勤范围'"
      @ok="handlePolygonSubmit"
      @cancel="handlePolygonCancel"
      :okText="'确定'"
      :cancelText="'取消'"
      class="polygon-modal"
    >
      <a-form layout="vertical">
        <a-form-item label="考勤范围名称" required>
          <a-input
            v-model:value="polygonForm.name"
            placeholder="请输入考勤范围名称"
            maxLength="50"
          />
        </a-form-item>
        <a-form-item label="考勤范围介绍">
          <a-textarea
            v-model:value="polygonForm.description"
            placeholder="请输入考勤范围介绍"
            :rows="4"
            maxLength="200"
            showCount
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 排班信息填写/编辑对话框 -->
    <a-modal
      v-model:open="showTimeFormModal"
      :title="timeForm.uniqueId ? '编辑排班' : '新建排班'"
      @ok="handleTimeSubmit"
      @cancel="handleTimeCancel"
      :okText="'确定'"
      :cancelText="'取消'"
      class="time-modal"
    >
      <a-form layout="vertical">
        <a-form-item label="排班名称" required>
          <a-input
            v-model:value="timeForm.name"
            placeholder="请输入排班名称，如：早班、晚班、白班等"
            maxLength="50"
          />
        </a-form-item>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="上班时间" required>
              <a-time-picker
                v-model:value="timeForm.startTime"
                format="HH:mm"
                placeholder="请选择上班时间"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="下班时间" required>
              <a-time-picker
                v-model:value="timeForm.endTime"
                format="HH:mm"
                placeholder="请选择下班时间"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item label="备注">
          <a-textarea
            v-model:value="timeForm.remark"
            placeholder="请输入备注信息"
            :rows="3"
            maxLength="200"
            showCount
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 授权用户弹窗 -->
    <a-modal
      v-model:open="showAuthorizationModal"
      title="用户授权管理"
      width="800px"
      @cancel="handleAuthorizationCancel"
      :footer="null"
      class="authorization-modal"
    >
      <div class="authorization-content">
        <!-- 搜索区域 -->
        <div class="search-section">
          <a-input-search
            v-model:value="searchNickName"
            placeholder="请输入用户昵称进行搜索"
            enter-button
            @search="handleSearch"
            style="width: 300px"
          />
        </div>

        <!-- 用户列表 -->
        <div class="user-list">
          <a-list
            :data-source="checkInTimeBindList"
            :pagination="{
              current: currentPage,
              pageSize: pageSize,
              total: checkInTimeBindTotal,
              showSizeChanger: false,
              showQuickJumper: true,
              onChange: handlePageChange,
              showTotal: (total: number, range: [number, number]) => 
                `第 ${range[0]}-${range[1]} 条，共 ${total} 条`
            }"
          >
            <template #renderItem="{ item }">
              <a-list-item>
                <div style="display: flex;justify-content: space-between;width: 100%;" class="user-item">
                  <div class="user-info">
                    <a-avatar :src="item.avatarUrl" :size="40" />
                    <div class="user-details">
                      <div class="user-name">{{ item.nickName }}</div>
                    </div>
                  </div>
                  <div class="user-actions">
                    <a-button
                      :type="item.bindFlag ? 'danger' : 'primary'"
                      size="small"
                      @click="handleUserBind(item.id, item.bindFlag)"
                    >
                      {{ item.bindFlag ? '取消授权' : '授权' }}
                    </a-button>
                  </div>
                </div>
              </a-list-item>
            </template>
          </a-list>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.attendance-container {
  padding: 24px;
  background: #f5f5f5;
  min-height: 100vh;
}

.header {
  margin-bottom: 24px;
  text-align: center;
}

.title {
  font-size: 28px;
  font-weight: 600;
  color: #1f1f1f;
  margin: 0 0 8px 0;
}

.subtitle {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.tabs-container {
  height: 82vh;
}

.custom-tabs {
  padding: 0;
}

.custom-tabs :deep(.ant-tabs-nav) {
  margin: 0;
  padding: 0 24px;
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
}

.custom-tabs :deep(.ant-tabs-tab) {
  padding: 16px 0;
  margin: 0 24px 0 0;
  font-weight: 500;
}

.custom-tabs :deep(.ant-tabs-tab-active) {
  color: #1890ff;
}

.custom-tabs :deep(.ant-tabs-ink-bar) {
  background: #1890ff;
  height: 3px;
}

.custom-tabs :deep(.ant-tabs-content-holder) {
  padding: 24px;
}

.location-tab {
  min-height: 600px;
}

.action-bar {
  margin-bottom: 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.button-group {
  display: flex;
  gap: 12px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  border-radius: 8px;
  font-weight: 500;
  transition: all 0.3s;
}

.action-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.action-btn.danger {
  background: #ff4d4f;
  border-color: #ff4d4f;
}

.action-btn.danger:hover {
  background: #ff7875;
  border-color: #ff7875;
}

.info-text {
  flex: 1;
  max-width: 500px;
}

.info-alert {
  border-radius: 8px;
}

.map-container {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.map {
  width: 100%;
  height: 600px;
  border-radius: 12px;
}

.time-tab,
.config-tab {
  min-height: 600px;
  overflow-y: auto;
}

.time-content,
.config-content {
  max-height: 76vh;
  margin: 0 auto;
  overflow-y: auto;
}

.time-header,
.config-header {
  text-align: center;
  margin-bottom: 32px;
}

.time-header h3,
.config-header h3 {
  font-size: 24px;
  font-weight: 600;
  color: #1f1f1f;
  margin: 0 0 8px 0;
}

.time-header p,
.config-header p {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.time-settings,
.config-settings {
  margin-bottom: 32px;
}

.time-card,
.config-card {
  margin-bottom: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: 1px solid #f0f0f0;
}

.time-card :deep(.ant-card-head),
.config-card :deep(.ant-card-head) {
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
  border-radius: 12px 12px 0 0;
}

.time-card :deep(.ant-card-head-title),
.config-card :deep(.ant-card-head-title) {
  font-weight: 600;
  color: #1f1f1f;
}

.time-card :deep(.ant-card-body),
.config-card :deep(.ant-card-body) {
  padding: 24px;
}

.time-actions,
.config-actions {
  text-align: center;
  padding: 24px 0;
  border-top: 1px solid #f0f0f0;
}

.time-actions .ant-btn,
.config-actions .ant-btn {
  height: 48px;
  padding: 0 32px;
  font-size: 16px;
  border-radius: 8px;
  font-weight: 500;
}

.time-card :deep(.ant-form-item-label > label),
.config-card :deep(.ant-form-item-label > label) {
  font-weight: 500;
  color: #1f1f1f;
}

.time-card :deep(.ant-input),
.time-card :deep(.ant-select),
.time-card :deep(.ant-input-number),
.config-card :deep(.ant-input),
.config-card :deep(.ant-select),
.config-card :deep(.ant-input-number) {
  border-radius: 8px;
  border: 1px solid #d9d9d9;
  transition: all 0.3s;
}

.time-card :deep(.ant-input:focus),
.time-card :deep(.ant-select:focus),
.time-card :deep(.ant-input-number:focus),
.config-card :deep(.ant-input:focus),
.config-card :deep(.ant-select:focus),
.config-card :deep(.ant-input-number:focus) {
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.time-card :deep(.ant-switch),
.config-card :deep(.ant-switch) {
  background-color: #d9d9d9;
}

.time-card :deep(.ant-switch-checked),
.config-card :deep(.ant-switch-checked) {
  background-color: #1890ff;
}

.time-card :deep(.ant-radio-group),
.config-card :deep(.ant-radio-group) {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.time-card :deep(.ant-checkbox-group),
.config-card :deep(.ant-checkbox-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

/* 打卡时间相关样式 */
.time-header-actions {
  margin-bottom: 24px;
  display: flex;
  justify-content: flex-end;
}

.add-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  border-radius: 8px;
  font-weight: 500;
  transition: all 0.3s;
}

.add-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.time-list {
  margin-top: 16px;
}

.schedule-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.schedule-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: 1px solid #f0f0f0;
  transition: all 0.3s;
}

.schedule-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.schedule-card :deep(.ant-card-head) {
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
  border-radius: 12px 12px 0 0;
}

.schedule-card :deep(.ant-card-head-title) {
  font-weight: 600;
  color: #1f1f1f;
  font-size: 16px;
}

.schedule-card :deep(.ant-card-body) {
  padding: 20px;
}

.schedule-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.schedule-time {
  display: flex;
  align-items: center;
  gap: 8px;
}

.time-label {
  font-weight: 500;
  color: #666;
  min-width: 80px;
}

.time-value {
  color: #1f1f1f;
  font-weight: 500;
}

.schedule-remark {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 8px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
}

.remark-label {
  font-weight: 500;
  color: #666;
  min-width: 40px;
}

.remark-value {
  color: #1f1f1f;
  flex: 1;
}

.schedule-status {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.schedule-status .ant-tag {
  margin: 0;
  font-weight: 500;
}

.schedule-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.meta-text {
  font-size: 12px;
  color: #999;
}

.time-modal :deep(.ant-modal-content) {
  border-radius: 12px;
}

.time-modal :deep(.ant-modal-header) {
  border-radius: 12px 12px 0 0;
  border-bottom: 1px solid #f0f0f0;
}

.time-modal :deep(.ant-form-item-label > label) {
  font-weight: 500;
  color: #1f1f1f;
}

.time-modal :deep(.ant-input),
.time-modal :deep(.ant-input-textarea),
.time-modal :deep(.ant-picker) {
  border-radius: 8px;
  border: 1px solid #d9d9d9;
  transition: all 0.3s;
}

.time-modal :deep(.ant-input:focus),
.time-modal :deep(.ant-input-textarea:focus),
.time-modal :deep(.ant-picker:focus) {
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

/* 授权弹窗样式 */
.authorization-modal :deep(.ant-modal-content) {
  border-radius: 12px;
}

.authorization-modal :deep(.ant-modal-header) {
  border-radius: 12px 12px 0 0;
  border-bottom: 1px solid #f0f0f0;
}

.authorization-content {
  max-height: 600px;
  overflow-y: auto;
}

.search-section {
  margin-bottom: 20px;
  display: flex;
  justify-content: center;
}

.user-list {
  margin-bottom: 20px;
}

.user-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.user-item:last-child {
  border-bottom: none;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.user-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user-name {
  font-weight: 500;
  color: #1f1f1f;
  font-size: 14px;
}

.user-status {
  display: flex;
  align-items: center;
}

.user-actions {
  display: flex;
  gap: 8px;
}

.action-summary {
  display: flex;
  justify-content: space-around;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  margin-top: 16px;
}

.summary-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.summary-label {
  font-size: 14px;
  color: #666;
}

.summary-value {
  font-size: 16px;
  font-weight: 600;
  color: #1890ff;
}

.authorization-modal :deep(.ant-list-pagination) {
  margin-top: 16px;
  text-align: center;
}

.authorization-modal :deep(.ant-list-item) {
  padding: 8px 0;
}

.authorization-modal :deep(.ant-avatar) {
  border: 2px solid #f0f0f0;
}

.authorization-modal :deep(.ant-tag) {
  margin: 0;
  font-weight: 500;
}

.polygon-modal :deep(.ant-modal-content) {
  border-radius: 12px;
}

.polygon-modal :deep(.ant-modal-header) {
  border-radius: 12px 12px 0 0;
  border-bottom: 1px solid #f0f0f0;
}

.polygon-modal :deep(.ant-form-item-label > label) {
  font-weight: 500;
  color: #1f1f1f;
}

.polygon-modal :deep(.ant-input),
.polygon-modal :deep(.ant-input-textarea) {
  border-radius: 8px;
  border: 1px solid #d9d9d9;
  transition: all 0.3s;
}

.polygon-modal :deep(.ant-input:focus),
.polygon-modal :deep(.ant-input-textarea:focus) {
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .attendance-container {
    padding: 16px;
  }

  .header {
    margin-bottom: 16px;
  }

  .title {
    font-size: 24px;
  }

  .action-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .button-group {
    justify-content: center;
  }

  .info-text {
    max-width: none;
  }

  .map {
    height: 400px;
  }

  .time-content,
  .config-content {
    max-width: none;
    padding: 0 16px;
  }

  .time-header h3,
  .config-header h3 {
    font-size: 20px;
  }

  .time-card,
  .config-card {
    margin-bottom: 16px;
  }

  .time-card :deep(.ant-card-body),
  .config-card :deep(.ant-card-body) {
    padding: 16px;
  }

  .time-actions .ant-btn,
  .config-actions .ant-btn {
    height: 40px;
    padding: 0 24px;
    font-size: 14px;
  }

  .time-card :deep(.ant-checkbox-group),
  .config-card :deep(.ant-checkbox-group) {
    flex-direction: column;
    gap: 8px;
  }

  .time-header-actions {
    justify-content: center;
  }

  .schedule-card {
    margin-bottom: 12px;
  }

  .schedule-card :deep(.ant-card-body) {
    padding: 16px;
  }

  .schedule-time {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .time-label {
    min-width: auto;
  }

  .schedule-meta {
    flex-direction: column;
    gap: 2px;
  }
}
</style>
