import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function getRolesList(data:any):any {
    return request<ResponseResult>({
        url: '/roles/list',
        method: 'post',
        data
    })
}

export function saveRoles(data:any):any {
    return request<ResponseResult>({
        url: '/roles/save',
        method: 'post',
        data
    })
}

export function removeRoles(ids:any):any {
    return request<ResponseResult>({
        url: '/roles/remove',
        method: 'get',
        params: { ids }
    })
}

export function getMenuList(id:any):any {
    return request<ResponseResult>({
        url: '/roles/menu/list',
        method: 'get',
        params: { id }
    })
}

export function editRolesMenu(data:any):any {
    return request<ResponseResult>({
        url: '/roles/menu/edit',
        method: 'post',
        data
    })
}

export function exportRoles():any {
    return request<ResponseResult>({
        url: '/roles/export',
        method: 'get',
    })
}

