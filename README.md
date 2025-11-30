# UltraThink API中转平台

[![版本](https://img.shields.io/badge/版本-1.0.0-blue.svg)](https://github.com/ultrathink/api)
[![Node](https://img.shields.io/badge/Node-18+-green.svg)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-5.0+-green.svg)](https://www.mongodb.com/)
[![Docker](https://img.shields.io/badge/Docker-支持-blue.svg)](https://www.docker.com/)

## 🚀 快速开始

### 一键启动（推荐）

```bash
git clone <your-repo-url>
cd apiflowrelay

# 启动 MongoDB（如果使用 Docker）
./start-mongodb.sh

# 一键启动
./start.sh
```

### Docker 部署

#### 开发环境
```bash
./docker-deployment.sh dev
```

#### 生产环境
```bash
./docker-deployment.sh prod
```

### 手动启动

```bash
# 1. 安装依赖
npm install
cd backend && npm install
cd ../frontend && npm install

# 2. 配置环境变量
cp backend/.env.example backend/.env
# 编辑 backend/.env 填入您的 API 密钥

# 3. 启动 MongoDB
# 方式一: 使用 Docker
docker run -d --name ultrathink-mongodb -p 27017:27017 mongo:5.0

# 方式二: 本地 MongoDB
brew services start mongodb-community

# 4. 初始化数据库
cd backend && npm run seed

# 5. 启动服务
npm run dev & cd ../frontend && npm run dev
```

## 📊 服务地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 后端 API | http://localhost:3000 | API 接口服务 |
| 前端管理 | http://localhost:3001 | React 管理后台 |
| 健康检查 | http://localhost:3000/health | 服务状态监控 |
| MongoDB | mongodb://localhost:27017 | 数据库连接 |

## 🔑 默认账户

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| admin | Admin123456 | admin | 管理员账户 |
| testuser | Test123456 | user | 测试用户 |

## 🎯 核心功能

### ✅ 已完成

#### 1. API 中转服务
- [x] 支持 AWS Bedrock (Claude 3)
- [x] 支持 Azure OpenAI (GPT-4)
- [x] 支持 Google Gemini
- [x] 智能负载均衡
- [x] 自动故障转移
- [x] 实时使用统计

#### 2. 充值系统
- [x] 订单创建与管理
- [x] 多种支付方式
- [x] Webhook 回调
- [x] 余额管理

#### 3. 卡台系统
- [x] 批量卡密生成
- [x] 卡密验证与使用
- [x] 过期管理

#### 4. 运维监控
- [x] 实时数据统计
- [x] 使用分析
- [x] 系统健康监控
- [x] 用户管理

#### 5. 售后支持
- [x] 工单系统
- [x] 分类与优先级
- [x] 状态管理

#### 6. 前端管理
- [x] React + Ant Design
- [x] 响应式界面
- [x] 数据可视化

#### 7. 部署支持
- [x] Docker 容器化
- [x] docker-compose 编排
- [x] Nginx 反向代理
- [x] 多环境支持

#### 8. 性能优化
- [x] Redis 缓存
- [x] Winston 日志
- [x] 响应压缩
- [x] 安全头

## 📖 API 文档

完整 API 文档请查看: [docs/API.md](docs/API.md)

### 常用 API 示例

#### 1. 用户认证
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin123456"}'
```

#### 2. Chat Completions
```bash
curl -X POST http://localhost:3000/api/v1/chat/completions \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role":"user","content":"你好"}],
    "model": "gpt-4",
    "provider": "azure"
  }'
```

#### 3. 使用卡密
```bash
curl -X POST http://localhost:3000/api/cards/use \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cardKey":"ULTRA-XXXX-XXXX-XXXX-XXXX"}'
```

## 🏗️ 项目结构

```
apiflowrelay/
├── backend/                   # 后端服务
│   ├── src/
│   │   ├── controllers/       # 控制器
│   │   ├── models/           # 数据模型
│   │   ├── routes/           # 路由
│   │   ├── services/         # 业务逻辑
│   │   ├── middleware/       # 中间件
│   │   ├── providers/        # 上游适配器
│   │   ├── utils/            # 工具函数
│   │   └── config/           # 配置文件
│   ├── tests/                # 测试
│   └── package.json
├── frontend/                  # 前端界面
│   ├── src/
│   │   ├── components/       # 组件
│   │   ├── pages/           # 页面
│   │   └── api/             # API 调用
│   └── package.json
├── docs/                     # 文档
├── database/                 # 数据库脚本
├── nginx/                    # Nginx 配置
├── docker-compose.yml        # Docker 编排
├── start.sh                 # 快速启动
├── test-api.sh              # API 测试
└── README.md
```

## 🧪 测试

```bash
# API 功能测试
./test-api.sh

# 后端测试
cd backend && npm test
```

## 📦 环境配置

### backend/.env

```env
# 服务器
PORT=3000
NODE_ENV=development

# 数据库
MONGODB_URI=mongodb://localhost:27017/ultrathink

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d

# AWS Bedrock
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_REGION=us-east-1

# Azure OpenAI
AZURE_API_KEY=your-key
AZURE_ENDPOINT=https://your-resource.openai.azure.com/

# Google Gemini
GEMINI_API_KEY=your-key

# Redis (可选)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# 日志
LOG_LEVEL=info
```

## 🚢 部署指南

详细的部署指南请查看: [docs/部署指南.md](docs/部署指南.md)

### Docker 生产部署

```bash
# 1. 构建镜像
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# 2. 启动服务
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# 3. 查看日志
docker logs -f ultrathink-backend

# 4. 停止服务
docker-compose -f docker-compose.yml -f docker-compose.prod.yml down
```

### PM2 部署

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
cd backend
pm2 start src/server.js --name "ultrathink-api" --watch

# 保存 PM2 配置
pm2 save
pm2 startup
```

## 🔧 监控与日志

### 日志文件

- `logs/error.log` - 错误日志
- `logs/combined.log` - 综合日志

### 健康检查

```bash
curl http://localhost:3000/health
```

响应示例:
```json
{
  "success": true,
  "message": "ultrathink API服务运行正常",
  "timestamp": "2025-11-22T10:30:00.000Z",
  "version": "1.0.0"
}
```

## 🔐 安全配置

1. **更换默认密码**: 部署前请修改 `backend/.env` 中的 `JWT_SECRET`
2. **API 密钥**: 填入真实的 AWS/Azure/Gemini API 密钥
3. **防火墙**: 仅开放必要端口 (80, 443, 3000)
4. **HTTPS**: 生产环境启用 SSL 证书
5. **MongoDB**: 配置访问密码和 IP 白名单

## 🤝 贡献指南

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🆘 常见问题

### Q: MongoDB 连接失败
A: 确保 MongoDB 服务正在运行，或使用 Docker 启动：
```bash
docker run -d --name ultrathink-mongodb -p 27017:27017 mongo:5.0
```

### Q: API 调用返回 401
A: 检查 API 密钥是否正确配置，或 JWT Token 是否过期

### Q: 前端页面无法访问
A: 确保前端服务正在运行 (`npm run dev`)

### Q: 如何添加新的上游渠道？
A: 在 `backend/src/providers/` 目录下创建新的适配器，并注册到 `ProviderFactory`

## 📞 支持

- 📧 邮箱: support@ultrathink.com
- 📖 文档: [docs/](docs/)
- 🐛 问题反馈: [GitHub Issues](https://github.com/ultrathink/api/issues)

## 🎉 致谢

感谢以下开源项目:

- [Express](https://expressjs.com/)
- [MongoDB](https://www.mongodb.com/)
- [React](https://reactjs.org/)
- [Ant Design](https://ant.design/)
- [Docker](https://www.docker.com/)

---

**⭐ 如果这个项目对您有帮助，请给它一个 Star！**
