#!/bin/bash

echo "🐳 MongoDB Docker 启动脚本"
echo "============================"
echo ""

# 检查Docker是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装"
    echo "请先安装 Docker: https://docs.docker.com/get-docker/"
    exit 1
fi

echo "✅ Docker 已安装: $(docker --version)"
echo ""

# 检查是否已经有容器在运行
if docker ps | grep -q "ultrathink-mongodb"; then
    echo "✅ MongoDB 容器已在运行"
    echo "📡 数据库地址: mongodb://localhost:27017/ultrathink"
    exit 0
fi

echo "🚀 启动 MongoDB 容器..."
docker run -d \
  --name ultrathink-mongodb \
  -p 27017:27017 \
  -v mongodb_data:/data/db \
  -e MONGO_INITDB_DATABASE=ultrathink \
  mongo:5.0

if [ $? -eq 0 ]; then
    echo "✅ MongoDB 启动成功！"
    echo "📡 数据库地址: mongodb://localhost:27017/ultrathink"
    echo ""
    echo "等待MongoDB启动完成..."
    sleep 5
    echo "✅ MongoDB 已就绪"
else
    echo "❌ MongoDB 启动失败"
    exit 1
fi
