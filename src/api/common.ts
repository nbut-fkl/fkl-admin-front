import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'

export function sendSmsCode(data:any):any {
    return request<ResponseResult>({
        url: '/common/smsRegisterCode',
        method: 'post',
        data
    })
}

export function getImportTemplate(type:any):any {
    return request<ResponseResult>({
        url: '/common/import/template',
        method: 'get',
        params: { type }
    })
}

export function uploadFile(formData:any):any {
    return request<ResponseResult>({
        url: '/common/upload',
        method: 'post',
        data: formData,
        headers: {
            'Content-Type': 'multipart/form-data'
        },
    })
}