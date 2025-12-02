import request from '@/utils/request.ts'
import type { ResponseResult } from '@/types/response'


export function getFileList(data:any):any {
    return request<ResponseResult>({
        url: '/file/list',
        method: 'post',
        data
    })
}

export function deleteFile(data:any):any {
    return request<ResponseResult>({
        url: `/file/remove`,
        method: 'post',
        data
    })
}
