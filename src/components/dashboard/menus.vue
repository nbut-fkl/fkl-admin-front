<script setup lang="ts">
import { ref, computed } from "vue";
import { h ,resolveComponent } from "vue";
import { useMenusStore } from "@/stores/menus";
import router from "@/router";
import { onMounted } from "vue";
import { useRoute } from "vue-router";

const menusStore = useMenusStore();
const route = useRoute();
const openKeys = ref<string[]>([]);
// 递归转换菜单结构
const convertMenu = (menu: any) => {
  if (!menu.visible) {
    return null;
  } else {

    let iconName = menu.icon;
  if (typeof iconName === 'string') {
    iconName = iconName.replace(/^<|\/>$/g, '').trim();
  }

  const icon = iconName ? () => h(resolveComponent(iconName)) : undefined;

    return {
      key: menu.params ? menu.key + '?' + menu.params : menu.key,
      label: menu.label || menu.title,
      title: menu.title,
      icon,
      children:
        menu.children?.length > 0 ? menu.children.map(convertMenu) : undefined,
    };
  }
};

// 最终生成 a-menu 所需的 items
const items = computed(() => {
  const menus = menusStore.treeList || [];

  return [
    {
      key: "/home/index",
      icon: () => h(resolveComponent('HomeOutlined')),
      label: "首页",
      title: "首页",
    },
    ...menus.map(convertMenu),
  ];
});
const selectedKeys = ref(["/home/index"]);

const menuClick = (item:any)=>{
  if(selectedKeys.value[0] !== item.key){
    selectedKeys.value = [item.key];
  }
  router.push(item.key);
}

const getAncestors = (key: string, menus:any = menusStore.treeList, path: string[] = []) => {
  return ['/tools']
};

onMounted(()=>{
  if (route.fullPath) {
    selectedKeys.value = [route.fullPath];
    const ancestors = getAncestors(route.fullPath);
    openKeys.value = ancestors;
  }
})
</script>

<template>
  <div>
    <a-menu
      @click="menuClick"
      v-model:selectedKeys="selectedKeys"
      v-model:openKeys="openKeys"
      :items="items"
      theme="dark"
      mode="inline"
    />
  </div>
</template>
