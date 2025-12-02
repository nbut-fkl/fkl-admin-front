import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'
import type { UserQueryParams, UserListResponse, User } from '@/types/user'

export function getCaptcha(uuid:string):any {
    return request<ResponseResult>({
        url: '/users/captcha',
        method: 'get',
        params: { uuid }
    })
}

export function registerHandle(data:any){
    return request<ResponseResult>({
        url: '/users/register',
        method: 'post',
        data
    })
}

export function loginHandle(data:any){
    return request<ResponseResult>({
        url: '/users/login',
        method: 'post',
        data
    })
}

export function getUsersList(data: UserQueryParams){
    return request<ResponseResult<UserListResponse>>({
        url: '/users/list',
        method: 'post',
        data
    })
}

export function saveUsers(data:any) {
    return request<ResponseResult>({
        url: `/users/save`,
        method: 'post',
        data
    }) 
}

export function resetPwd(data:any) {
    return request<ResponseResult>({
        url: `/users/pwd/reset`,
        method: 'post',
        data
    })
}

export function deleteUser(id: number) {
    return request<ResponseResult>({
        url: `/users/${id}`,
        method: 'delete'
    })
}
export function exportUsers() {
    return request<ResponseResult>({
        url: `/users/export`,
        method: 'post'
    })
}