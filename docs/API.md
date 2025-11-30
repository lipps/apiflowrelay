# UltraThink API 文档

## 基础信息

- **Base URL**: `http://localhost:3000/api`
- **认证方式**: JWT Token 或 API Key
- **Content-Type**: `application/json`

## 认证

### JWT Token 认证
```http
Authorization: Bearer <your_jwt_token>
```

### API Key 认证
```http
x-api-key: <your_api_key>
```

---

## 1. 用户认证

### 注册
```http
POST /auth/register
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123"
}
```

**响应**:
```json
{
  "success": true,
  "message": "注册成功",
  "data": {
    "user": {
      "id": "user_id",
      "username": "testuser",
      "email": "test@example.com",
      "role": "user",
      "balance": 0
    },
    "token": "jwt_token"
  }
}
```

### 登录
```http
POST /auth/login
Content-Type: application/json

{
  "username": "testuser",
  "password": "password123"
}
```

### 获取用户信息
```http
GET /auth/profile
Authorization: Bearer <jwt_token>
```

### 更新用户信息
```http
PUT /auth/profile
Authorization: Bearer <jwt_token>

{
  "username": "new_username",
  "email": "new@example.com"
}
```

### 修改密码
```http
PUT /auth/change-password
Authorization: Bearer <jwt_token>

{
  "oldPassword": "old_password",
  "newPassword": "new_password"
}
```

---

## 2. API 中转

### 聊天补全
```http
POST /v1/chat/completions
x-api-key: <api_key>
Content-Type: application/json

{
  "messages": [
    {
      "role": "user",
      "content": "你好，请介绍一下自己"
    }
  ],
  "model": "gpt-4",
  "provider": "azure"
}
```

**响应**:
```json
{
  "id": "req_1703123456789_abcdef12",
  "object": "chat.completion",
  "created": 1703123456,
  "model": "gpt-4",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "你好！我是..."
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 10,
    "completion_tokens": 50,
    "total_tokens": 60
  }
}
```

### 文本补全
```http
POST /v1/completions
x-api-key: <api_key>
Content-Type: application/json

{
  "prompt": "写一首关于春天的诗",
  "model": "gpt-4",
  "provider": "azure"
}
```

### 使用统计
```http
GET /v1/usage?startDate=2024-01-01&endDate=2024-12-31
x-api-key: <api_key>
```

---

## 3. 充值平台

### 创建订单
```http
POST /payment/orders
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "amount": 100,
  "credits": 10000,
  "paymentMethod": "alipay"
}
```

### 获取订单列表
```http
GET /payment/orders?page=1&limit=10&status=completed
Authorization: Bearer <jwt_token>
```

### 获取订单详情
```http
GET /payment/orders/ORD-123456789
Authorization: Bearer <jwt_token>
```

### 支付订单
```http
POST /payment/orders/ORD-123456789/pay
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "transactionId": "tx_123456789"
}
```

### 支付回调
```http
POST /payment/webhook
Content-Type: application/json

{
  "orderId": "ORD-123456789",
  "transactionId": "tx_123456789",
  "status": "success"
}
```

---

## 4. 卡台系统

### 生成卡密 (管理员)
```http
POST /cards/generate
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "type": "recharge",
  "amount": 100,
  "credits": 10000,
  "quantity": 100,
  "expiresInDays": 30
}
```

### 使用卡密
```http
POST /cards/use
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "cardKey": "ULTRA-ABCD-EFGH-IJKL-MNOP"
}
```

### 获取批次卡密 (管理员)
```http
GET /cards/batch/BATCH-123456789?page=1&limit=10&status=unused
Authorization: Bearer <jwt_token>
```

### 获取我的卡密
```http
GET /cards/my?page=1&limit=10
Authorization: Bearer <jwt_token>
```

### 卡密统计 (管理员)
```http
GET /cards/stats
Authorization: Bearer <jwt_token>
```

### 清理过期卡密 (管理员)
```http
POST /cards/cleanup
Authorization: Bearer <jwt_token>
```

---

## 5. 售后支持 (工单系统)

### 创建工单
```http
POST /tickets
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "subject": "API调用问题",
  "category": "technical",
  "priority": "high",
  "content": "详细描述问题..."
}
```

### 获取工单列表
```http
GET /tickets?page=1&limit=10&status=open&category=technical
Authorization: Bearer <jwt_token>
```

### 获取工单详情
```http
GET /tickets/TKT-123456789
Authorization: Bearer <jwt_token>
```

### 回复工单
```http
POST /tickets/TKT-123456789/reply
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "content": "追加的回复内容..."
}
```

### 更新工单状态 (管理员)
```http
PUT /tickets/TKT-123456789/status
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "status": "resolved"
}
```

### 分配工单 (管理员)
```http
POST /tickets/TKT-123456789/assign
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "assignedTo": "user_id"
}
```

### 获取所有工单 (管理员)
```http
GET /tickets/admin/all?page=1&limit=10
Authorization: Bearer <jwt_token>
```

---

## 6. 运维监控 (管理员)

### 仪表板统计
```http
GET /admin/dashboard
Authorization: Bearer <jwt_token>
```

### 使用分析
```http
GET /admin/analytics?period=7d
Authorization: Bearer <jwt_token>
```

### 系统健康状态
```http
GET /admin/health
Authorization: Bearer <jwt_token>
```

### 用户管理
```http
GET /admin/users?page=1&limit=10&search=keyword&role=user
Authorization: Bearer <jwt_token>
```

### 更新用户
```http
PUT /admin/users/user_id
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "role": "admin",
  "isActive": true,
  "balance": 1000
}
```

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未认证或认证失败 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |

## 限流规则

- **API调用**: 60次/分钟 (默认)
- **注册**: 5次/小时/IP
- **登录**: 10次/分钟/IP
- **通用API**: 1000次/15分钟/IP

## 状态说明

### 订单状态
- `pending`: 待支付
- `completed`: 已完成
- `failed`: 失败
- `refunded`: 已退款

### 卡密状态
- `unused`: 未使用
- `used`: 已使用
- `expired`: 已过期

### 工单状态
- `open`: 待处理
- `in_progress`: 处理中
- `resolved`: 已解决
- `closed`: 已关闭

### 优先级
- `low`: 低
- `medium`: 中
- `high`: 高
- `urgent`: 紧急

---

## 示例代码

### JavaScript/Node.js
```javascript
const axios = require('axios');

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// 注册
const register = async () => {
  const response = await api.post('/auth/register', {
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123'
  });
  return response.data.data.token;
};

// 使用API
const callApi = async (token) => {
  const response = await api.post('/v1/chat/completions', {
    messages: [{ role: 'user', content: 'Hello' }],
    model: 'gpt-4',
    provider: 'azure'
  }, {
    headers: {
      'x-api-key': token
    }
  });
  return response.data;
};
```

### Python
```python
import requests

api = requests.Session()
api.headers.update({'Content-Type': 'application/json'})

def register():
    response = api.post('http://localhost:3000/api/auth/register', json={
        'username': 'testuser',
        'email': 'test@example.com',
        'password': 'password123'
    })
    return response.json()['data']['token']

def call_api(token):
    response = api.post('http://localhost:3000/api/v1/chat/completions',
        json={
            'messages': [{'role': 'user', 'content': 'Hello'}],
            'model': 'gpt-4',
            'provider': 'azure'
        },
        headers={'x-api-key': token}
    )
    return response.json()
```
