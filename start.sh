#!/bin/bash

echo "🚀 UltraThink API中转平台 - 快速启动"
echo "======================================"
echo ""

echo "📦 检查依赖..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js 18+"
    exit 1
fi

echo "✅ Node.js 版本: $(node --version)"
echo ""

# 检查MongoDB
if command -v mongod &> /dev/null; then
    echo "✅ 使用本地 MongoDB"
    echo "确保 MongoDB 服务正在运行: brew services start mongodb-community"
elif command -v docker &> /dev/null; then
    echo "检测到 Docker，启动 MongoDB 容器..."
    ./start-mongodb.sh
else
    echo "❌ 未找到 MongoDB 或 Docker"
    echo "请选择以下方式之一:"
    echo "1. 安装 MongoDB: https://www.mongodb.com/docs/manual/installation/"
    echo "2. 安装 Docker: https://docs.docker.com/get-docker/"
    exit 1
fi

echo ""
echo "📥 安装后端依赖..."
cd backend
npm install

if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
fi

echo "✅ 后端依赖安装完成"

echo ""
echo "⚙️ 配置环境变量..."
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "📝 已创建 .env 文件，请编辑配置您的API密钥"
    echo ""
fi

echo ""
echo ""
echo "🗄️ 初始化数据库..."
cd backend
npm run seed

if [ $? -ne 0 ]; then
    echo "❌ 数据库初始化失败，请检查 MongoDB 是否运行"
    echo "尝试启动 MongoDB:"
    if command -v docker &> /dev/null; then
        echo "docker run -d --name ultrathink-mongodb -p 27017:27017 mongo:5.0"
    fi
    exit 1
fi

echo ""

echo ""
echo "🎉 启动完成！"
echo ""
echo "📊 默认账户:"
echo "   管理员: admin / Admin123456"
echo "   测试用户: testuser / Test123456"
echo ""
echo "🌐 服务地址:"
echo "   API: http://localhost:3000/api"
echo "   健康检查: http://localhost:3000/health"
echo ""
echo "📖 文档地址:"
echo "   API文档: ./docs/API.md"
echo "   部署指南: ./docs/部署指南.md"
echo ""
echo "🚀 启动开发服务器..."
npm run dev
