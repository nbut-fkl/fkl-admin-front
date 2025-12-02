import { defineStore } from 'pinia'

export const useMenusStore = defineStore('menus', {
    state: () => {
        return {
            treeList: [],
            dataList:[],
        }
    },
    actions: {
        setTreeList(value: any) {
            this.treeList = value
        },
        setDataList(value: any) {
            this.dataList = value
        },
        setTreeData(dataMap:any){
            this.setTreeList(dataMap['treeList'])
            this.setDataList(dataMap['dataList'])
        }
    },
})