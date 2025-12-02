import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
    state: () => {
        return {
            token: localStorage.getItem('token') || '',
            userId: localStorage.getItem('userId') || '',
        }
    },
    actions: {
        setToken(token: any) {
            this.token = token
            localStorage.setItem('token', token)
        },
        clearToken() {
            this.token = ''
            localStorage.removeItem('token')
        },
        setUserId(userId: any){
            this.userId = userId
            localStorage.setItem('userId', userId)
        }
    },
})