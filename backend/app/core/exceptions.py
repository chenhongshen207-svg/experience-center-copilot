from dataclasses import dataclass


@dataclass
class AppException(Exception):
    status_code: int
    code: int
    message: str
    detail: list | None = None


class UnauthorizedException(AppException):
    def __init__(self, message: str = "认证失败"):
        super().__init__(status_code=401, code=40100, message=message)


class ForbiddenException(AppException):
    def __init__(self, message: str = "权限不足"):
        super().__init__(status_code=403, code=40300, message=message)


class NotFoundException(AppException):
    def __init__(self, message: str = "资源不存在"):
        super().__init__(status_code=404, code=40400, message=message)


class ValidationException(AppException):
    def __init__(self, message: str = "数据验证失败", detail: list | None = None):
        super().__init__(status_code=422, code=42200, message=message, detail=detail)


class ConflictException(AppException):
    def __init__(self, message: str = "资源冲突"):
        super().__init__(status_code=409, code=40900, message=message)


class BusinessException(AppException):
    def __init__(self, message: str, code: int = 40000):
        super().__init__(status_code=400, code=code, message=message)
