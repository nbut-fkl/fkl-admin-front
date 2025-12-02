import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function getMenusTree():any {
    return request<ResponseResult>({
        url: '/menus/data/role',
        method: 'get',
    })
}
export function getMenuTree ():any{
    return request<ResponseResult>({
        url: '/menus/tree/list',
        method: 'get',
    })
}
export function rmeoveMenu (id:any):any{
    return request<ResponseResult>({
        url: '/menus/remove',
        method: 'get',
        params: { id }
    })
}
export function addMenu (data:any):any{
    return request<ResponseResult>({
        url: '/menus/add',
        method: 'post',
        data
    })
}
export function getMenuDetail (id:any):any{
    return request<ResponseResult>({
        url: '/menus/detail',
        method: 'get',
        params: { id }
    })
}
export function editMenu (data:any):any{
    return request<ResponseResult>({
        url: '/menus/edit',
        method: 'post',
        data
    })
}
export function getFilterMenuTree (data:any):any{
    return request<ResponseResult>({
        url: '/menus/tree/filter/list',
        method: 'post',
        data
    })
}

export function exportMenu ():any{
    return request<ResponseResult>({
        url: '/menus/export',
        method: 'get',
    })
}

