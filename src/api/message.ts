import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function getSessionList(data:any):any {
    return request<ResponseResult>({
        url: '/message/letter/session/list',
        method: 'post',
        data
    })
}

export function addSession(data:any):any {
    return request<ResponseResult>({
        url: '/message/letter/session/add',
        method: 'post',
        data
    })
}

export function getMessageList(data:any):any {
    return request<ResponseResult>({
        url: '/message/letter/message/list',
        method: 'post',
        data
    })
}

export function getTodoList(data:any):any {
    return request<ResponseResult>({
        url: '/message/todo/list',
        method: 'post',
        data
    })
}

export function saveTodo(data:any):any {
    return request<ResponseResult>({
        url: '/message/todo/save',
        method: 'post',
        data
    })
}

export function finishTodo(id:any):any {
    return request<ResponseResult>({
        url: '/message/todo/finish',
        method: 'get',
        params: {id}
    })
}

export function removeTodo(id:any):any {
    return request<ResponseResult>({
        url: '/message/todo/remove',
        method: 'get',
        params: {id}
    })
}

export function confirmNotice(ids:any):any {
    return request<ResponseResult>({
        url: '/message/notice/confirm',
        method: 'post',
        data:ids
    })
}

export function getNoticeList(data:any):any {
    return request<ResponseResult>({
        url: '/message/notice/list',
        method: 'post',
        data
    })
}

export function removeNotice(ids:any):any {
    return request<ResponseResult>({
        url: '/message/notice/remove',
        method: 'post',
        data:ids
    })
}


