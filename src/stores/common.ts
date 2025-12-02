import { defineStore } from 'pinia'

export const useCommonStore = defineStore('common', {
    state: () => {
        return {
            collapsed:false, // 控制左侧菜单的展开收起 
            contentFullScreen:false,// 内容区域是否全屏显示
            noticeMessageList:localStorage.getItem('noticeMessageList') ? JSON.parse(localStorage.getItem('noticeMessageList') as string) : [], // 消息通知列表       
        }
    },
    actions: {
        setCollapsed(value:boolean){
            this.collapsed = value
        },
        setContentFullScreen(value:boolean){
            this.contentFullScreen = value
        },
        pushNoticeMessage(value:any){
            console.log(this.noticeMessageList)
            this.noticeMessageList.push(value)
            localStorage.setItem('noticeMessageList', JSON.stringify(this.noticeMessageList))
        },
        removeNoticeMessage(value:any){
            this.noticeMessageList = this.noticeMessageList.filter((item:any) => item.id !== value.id)
            localStorage.setItem('noticeMessageList', JSON.stringify(this.noticeMessageList))
        },
    },
})