# UltraThink 中转API平台

## 项目简介

UltraThink 是一个专业的AI API中转平台，支持多种上游渠道（AWS Bedrock、Azure OpenAI、Google Gemini），提供充值、卡台、运维监控、售后支持等完整功能。

## 功能特性

### ✅ 核心功能
- **多渠道支持**: AWS Bedrock、Azure OpenAI、Google Gemini
- **API中转**: 统一的API接口，自动路由到最优上游
- **负载均衡**: 支持权重分配和故障转移
- **实时监控**: 请求统计、成功率、响应时间监控

### 💰 充值系统
- **多种支付方式**: 支付宝、微信、余额支付
- **订单管理**: 完整的订单生命周期管理
- **Webhook支持**: 支付状态自动回调
- **余额管理**: 用户余额实时更新

### 🎫 卡台系统
- **卡密生成**: 批量生成各类卡密
- **卡密类型**: 充值卡、促销卡、积分卡
- **卡密验证**: 实时验证卡密有效性
- **过期管理**: 自动清理过期卡密

### 🔧 运维监控
- **数据统计**: 用户、订单、收入统计
- **使用分析**: 请求量、消耗量、成本分析
- **系统健康**: 上游渠道状态监控
- **错误追踪**: 实时错误日志记录

### 🎧 售后支持
- **工单系统**: 用户问题提交和跟踪
- **分类管理**: 技术、账务、账户等问题分类
- **优先级设置**: 紧急、高、中、低优先级
- **状态追踪**: 待处理、处理中、已解决、已关闭

### 🔒 安全特性
- **用户认证**: JWT Token认证
- **API密钥**: 支持API Key认证
- **权限管理**: 基于角色的访问控制
- **速率限制**: 多维度请求限流

## 技术栈

### 后端
- **Node.js** - 运行时
- **Express** - Web框架
- **MongoDB** - 数据库
- **Mongoose** - ODM

### 前端（可选）
- React / Vue.js
- Ant Design / Element UI

## 快速开始

### 环境要求
- Node.js >= 18
- MongoDB >= 5.0
- npm >= 9

### 安装步骤

1. **安装依赖**
```bash
cd backend
npm install
```

2. **配置环境变量**
```bash
cp .env.example .env
# 编辑 .env 文件，填入必要的配置
```

3. **启动数据库**
```bash
mongod --dbpath /path/to/your/db
```

4. **启动服务**
```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

5. **验证安装**
```bash
curl http://localhost:3000/health
```

## 项目结构

```
apiflowrelay/
├── backend/                 # 后端代码
│   ├── src/
│   │   ├── controllers/     # 控制器
│   │   ├── models/          # 数据模型
│   │   ├── routes/          # 路由
│   │   ├── services/        # 业务逻辑
│   │   ├── middleware/      # 中间件
│   │   ├── providers/       # 上游渠道适配器
│   │   ├── utils/           # 工具函数
│   │   └── server.js        # 主服务入口
│   ├── tests/               # 测试文件
│   ├── config/              # 配置文件
│   └── package.json
├── frontend/                # 前端代码（可选）
├── database/                # 数据库脚本
└── docs/                    # 文档
```

## 上游渠道配置

### AWS Bedrock
```javascript
{
  "type": "aws",
  "config": {
    "apiKey": "your-aws-access-key",
    "region": "us-east-1",
    "model": "anthropic.claude-3-sonnet-20240229-v1:0"
  }
}
```

### Azure OpenAI
```javascript
{
  "type": "azure",
  "config": {
    "apiKey": "your-azure-api-key",
    "endpoint": "https://your-resource.openai.azure.com/",
    "model": "gpt-4"
  }
}
```

### Google Gemini
```javascript
{
  "type": "gemini",
  "config": {
    "apiKey": "your-gemini-api-key",
    "model": "gemini-pro"
  }
}
```

## API文档

详细API文档请参考: [API文档](./API.md)

## 数据库设计

### 核心模型
- **User**: 用户信息
- **ApiKey**: API密钥
- **Order**: 订单
- **Card**: 卡密
- **UpstreamProvider**: 上游渠道
- **UsageLog**: 使用日志
- **Ticket**: 工单

## 运维指南

### 监控指标
- 请求量: QPS、TPS
- 响应时间: 平均、P95、P99
- 错误率: 按状态码统计
- 成本: 按上游渠道统计

### 日志管理
- 访问日志: Morgan
- 错误日志: 控制台输出
- 使用日志: MongoDB存储

### 备份策略
- 数据库每日备份
- 配置文件版本管理
- 密钥安全管理

## 扩展开发

### 添加新的上游渠道
1. 在 `providers/` 目录下创建适配器
2. 在 `ProviderFactory` 中注册
3. 在数据库中添加渠道配置

### 自定义中间件
1. 在 `middleware/` 目录下创建
2. 在路由中引用

## 常见问题

### Q: 如何切换上游渠道？
A: 在API请求中指定 `provider` 参数，或在数据库中调整优先级。

### Q: 如何查看使用统计？
A: 使用管理员账户访问 `/api/admin/dashboard`。

### Q: 如何处理支付回调？
A: 配置支付平台的Webhook URL为 `/api/payment/webhook`。

## 许可证

MIT License

## 联系我们

- 邮箱: support@ultrathink.com
- 文档: https://docs.ultrathink.com
- 社区: https://community.ultrathink.com

---

## 更新日志

### v1.0.0 (2025-11-22)
- ✅ 初始版本发布
- ✅ 支持AWS、Azure、Gemini三大渠道
- ✅ 实现充值和卡台系统
- ✅ 运维监控面板
- ✅ 售后工单系统
- ✅ 完整的测试用例
