# UltraThink 快速开始指南

## 🚀 3分钟快速部署

### 第一步：克隆并启动
```bash
# 如果是全新环境，使用一键启动
./start.sh
```

### 第二步：访问管理后台
- **前端管理**: http://localhost:3001
- **默认账户**: admin / Admin123456

### 第三步：配置API密钥
编辑 `backend/.env` 文件，填入您的真实API密钥：

```env
# AWS Bedrock
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret

# Azure OpenAI
AZURE_API_KEY=your_azure_key
AZURE_ENDPOINT=https://your-resource.openai.azure.com/

# Google Gemini
GEMINI_API_KEY=your_gemini_key
```

## 📋 完整部署清单

### 方式一：本地开发部署

```bash
# 1. 启动 MongoDB (任选一种方式)

# 方式 A: Docker
./start-mongodb.sh

# 方式 B: 本地 MongoDB
brew services start mongodb-community  # macOS
sudo systemctl start mongod            # Linux

# 2. 安装依赖
cd backend && npm install && cd ..
# cd frontend && npm install && cd ..

# 3. 初始化数据库
cd backend && npm run seed && cd ..

# 4. 启动服务

# 后端服务
cd backend && npm run dev &
# 或
./start.sh

# 前端服务 (可选)
cd frontend && npm install && npm run dev
```

### 方式二：Docker 部署

```bash
# 开发环境
./docker-deployment.sh dev

# 生产环境
./docker-deployment.sh prod
```

## 🧪 API 测试

```bash
# 运行完整API测试
./test-api.sh

# 手动测试示例

# 1. 健康检查
curl http://localhost:3000/health

# 2. 用户登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin123456"}'

# 3. API中转测试
curl -X POST http://localhost:3000/api/v1/chat/completions \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role":"user","content":"你好"}],
    "model": "gpt-4",
    "provider": "azure"
  }'
```

## 📊 服务访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端管理后台 | http://localhost:3001 | React + Ant Design |
| API 接口 | http://localhost:3000/api | RESTful API |
| 健康检查 | http://localhost:3000/health | 服务状态 |
| MongoDB | localhost:27017 | 数据库连接 |
| Redis | localhost:6379 | 缓存服务 |

## 🔑 默认账户

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| admin | Admin123456 | admin | 管理员，拥有所有权限 |
| testuser | Test123456 | user | 普通用户，用于测试 |

## 🎯 核心功能测试

### 1. 用户认证
```bash
# 注册新用户
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"newuser","email":"new@example.com","password":"123456"}'

# 登录获取 Token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin123456"}'
```

### 2. API 中转
```bash
# 使用 API Key 调用
curl -X POST http://localhost:3000/api/v1/chat/completions \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role":"user","content":"写一首诗"}],
    "model": "gpt-4",
    "provider": "azure"
  }'
```

### 3. 充值系统
```bash
# 创建订单
curl -X POST http://localhost:3000/api/payment/orders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":100,"credits":10000,"paymentMethod":"balance"}'

# 查询订单列表
curl -X GET http://localhost:3000/api/payment/orders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. 卡台系统
```bash
# 使用卡密
curl -X POST http://localhost:3000/api/cards/use \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cardKey":"ULTRA-DEMO-2024"}'

# 生成卡密 (管理员)
curl -X POST http://localhost:3000/api/cards/generate \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"type":"recharge","amount":100,"credits":10000,"quantity":10}'
```

### 5. 工单系统
```bash
# 创建工单
curl -X POST http://localhost:3000/api/tickets \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"subject":"测试工单","category":"technical","priority":"high","content":"问题描述"}'

# 查询工单
curl -X GET http://localhost:3000/api/tickets \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 6. 管理后台
```bash
# 获取统计数据
curl -X GET http://localhost:3000/api/admin/dashboard \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN"

# 获取用户列表
curl -X GET http://localhost:3000/api/admin/users \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN"
```

## 🛠️ 常用管理命令

### 后端命令
```bash
cd backend

# 启动服务
npm run dev      # 开发模式
npm start        # 生产模式

# 数据库
npm run seed     # 初始化数据库

# 测试
npm test         # 运行测试
```

### Docker 命令
```bash
# 查看容器状态
docker ps

# 查看日志
docker logs -f ultrathink-backend

# 进入容器
docker exec -it ultrathink-backend sh

# 重启服务
docker-compose restart

# 停止所有服务
docker-compose down
```

### PM2 命令
```bash
# 启动应用
pm2 start backend/src/server.js --name "ultrathink"

# 查看状态
pm2 status

# 查看日志
pm2 logs ultrathink

# 重启
pm2 restart ultrathink

# 停止
pm2 stop ultrathink
```

## 🔧 故障排除

### 问题 1: MongoDB 连接失败
**症状**: "MongoDB连接失败"错误
**解决**:
```bash
# 检查 MongoDB 是否运行
docker ps | grep mongo
# 或
ps aux | grep mongod

# 启动 MongoDB
docker run -d --name ultrathink-mongodb -p 27017:27017 mongo:5.0
# 或
brew services start mongodb-community
```

### 问题 2: 端口被占用
**症状**: "EADDRINUSE: address already in use :::3000"
**解决**:
```bash
# 查找占用端口的进程
lsof -i :3000

# 杀死进程
kill -9 <PID>

# 或修改 .env 中的 PORT=3001
```

### 问题 3: API 返回 401 未授权
**症状**: {"success":false,"message":"认证失败"}
**解决**:
1. 检查 Token 是否过期
2. 重新登录获取新 Token
3. 检查 Token 是否正确传递

### 问题 4: 前端页面空白
**症状**: 访问 http://localhost:3001 显示空白
**解决**:
```bash
# 检查前端服务是否运行
curl http://localhost:3001

# 进入前端目录并重启
cd frontend
npm install
npm run dev
```

### 问题 5: Docker 容器启动失败
**症状**: 容器状态为 Exited
**解决**:
```bash
# 查看容器日志
docker logs ultrathink-backend

# 常见原因:
# 1. .env 文件缺失
# 2. MongoDB 未启动
# 3. 端口被占用

# 重新构建和启动
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## 📈 性能优化建议

### 1. 数据库优化
```javascript
// 在 .env 中配置连接池
MONGODB_POOL_SIZE=10
MONGODB_SERVER_SELECTION_TIMEOUT=5000
```

### 2. 启用 Redis 缓存
```bash
# 安装 Redis
docker run -d --name ultrathink-redis -p 6379:6379 redis:7-alpine

# 在 .env 中启用
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 3. Nginx 反向代理
```nginx
# 配置示例见 nginx/nginx.conf
upstream backend {
    server backend:3000;
}

server {
    listen 80;
    location /api/ {
        proxy_pass http://backend/api/;
    }
}
```

## 📚 更多资源

- **完整文档**: [docs/README.md](docs/README.md)
- **API 文档**: [docs/API.md](docs/API.md)
- **部署指南**: [docs/部署指南.md](docs/部署指南.md)
- **项目总结**: [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)

## 💬 获取帮助

- 📧 邮箱: support@ultrathink.com
- 💬 在线文档: [https://docs.ultrathink.com](https://docs.ultrathink.com)
- 🐛 问题反馈: [GitHub Issues](https://github.com/ultrathink/api/issues)

## ✅ 部署检查清单

- [ ] Node.js 18+ 已安装
- [ ] MongoDB 已安装并运行
- [ ] .env 文件已配置
- [ ] API 密钥已填入
- [ ] 数据库已初始化 (`npm run seed`)
- [ ] 服务已启动 (`npm run dev`)
- [ ] 健康检查通过 (`curl http://localhost:3000/health`)
- [ ] 管理后台可访问 (http://localhost:3001)
- [ ] API 测试通过 (`./test-api.sh`)

---

**🎉 恭喜！您已成功部署 UltraThink API 中转平台！**
