<script setup lang="ts">
import { ref } from 'vue'
import ShareSpaceLog from '@/components/log/shareSpaceLog.vue'

// 当前激活的标签页
const activeTab = ref('daily')

// 标签页配置
const tabs = [
    { key: 'daily', label: '日常操作日志' },
    { key: 'file', label: '文件上传日志' },
    { key: 'share', label: '共享空间日志' }
]
</script>

<template>
    <div class="log-container">
        <!-- Tab 导航 -->
        <div class="tab-nav">
            <div 
                v-for="tab in tabs" 
                :key="tab.key"
                :class="['tab-item', { active: activeTab === tab.key }]"
                @click="activeTab = tab.key"
            >
                {{ tab.label }}
            </div>
        </div>

        <!-- Tab 内容 -->
        <div class="tab-content">
            <!-- 日常操作日志 -->
            <div v-if="activeTab === 'daily'" class="tab-panel">
                <div class="empty-content">
                    <p>日常操作日志内容</p>
                    <!-- 这里可以放置您的组件 -->
                </div>
            </div>

            <!-- 文件上传日志 -->
            <div v-if="activeTab === 'file'" class="tab-panel">
                <div class="empty-content">
                    <p>文件上传日志内容</p>
                    <!-- 这里可以放置您的组件 -->
                </div>
            </div>

            <!-- 共享空间日志 -->
            <div v-if="activeTab === 'share'" class="tab-panel">
                    <ShareSpaceLog></ShareSpaceLog>
            </div>
        </div>
    </div>
</template>

<style scoped>


.tab-nav {
    display: flex;
    border-bottom: 1px solid #e4e7ed;
}

.tab-item {
    padding: 12px 20px;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: all 0.3s;
    font-size: 14px;
    color: #606266;
}

.tab-item:hover {
    color: #409eff;
}

.tab-item.active {
    color: #409eff;
    border-bottom-color: #409eff;
}

.tab-content {
    min-height: 400px;
}

.empty-content {
    text-align: center;
    color: #909399;
    font-size: 14px;
    padding: 40px 0;
}

.empty-content p {
    margin: 0;
}
</style>
