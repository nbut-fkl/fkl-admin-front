import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'


export function saveTemplate(data:any):any {
    return request<ResponseResult>({
        url: '/devopsTemplate/save',
        method: 'post',
        data
    })
}

export function listTemplate(data:any):any {
    return request<ResponseResult>({
        url: '/devopsTemplate/list',
        method: 'post',
        data
    })
}

export function detailTemplate(id:any):any {
    return request<ResponseResult>({
        url: '/devopsTemplate/detail',
        method: 'get',
        params: { id }
    })
}

export function removeTemplate(id:any):any {
    return request<ResponseResult>({
        url: '/devopsTemplate/remove',
        method: 'get',
        params: { id }
    })
}

// 搜索分支接口
export function searchBranch(data: any): any {
    return request<ResponseResult>({
        url: '/devopsTemplate/searchBranch',
        method: 'post',
        data
    })
}

// 缓存搜索分支
export function cacheBranch(data: any): any {
    return request<ResponseResult>({
        url: '/devopsTemplate/cacheBranch',
        method: 'post',
        data
    })
}

