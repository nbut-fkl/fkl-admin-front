<script setup lang="ts">
import { onMounted,ref } from "vue";
import { RouterView } from "vue-router";
import { getMenusTree } from "@/api/menus";
import { useMenusStore } from "@/stores/menus";
import { useRouter } from "vue-router";
import { useRoute } from "vue-router";


const router = useRouter();
const route = useRoute();
const menusStore = useMenusStore();
const getUserMenus = async () => {
  const dataMap = await getMenusTree();
  menusStore.setTreeData(dataMap);
  addRouterData();
};

const addRouterData = () => {
  const modules = import.meta.glob("@/views/system/**/*.vue");
  const dynamicRoutes = menusStore.dataList
    .filter((x: any) => x.component)
    .map((x: any) => ({
      path: x.path,
      name: x.menuName,
      component: modules[`/src/views/system${x.component}`],
      meta: {
        keepAlive: true
      },
    }));

  dynamicRoutes.forEach((route) => {
    router.addRoute("home", route);
  });

  router.push(route.fullPath);
};

onMounted(async () => {
  await getUserMenus();
});
</script>

<template>
  <RouterView />
</template>

<style scoped></style>
