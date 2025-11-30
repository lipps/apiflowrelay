#!/bin/bash

echo "🚀 UltraThink Docker 部署脚本"
echo "=============================="
echo ""

DEPLOY_TYPE=$1

if [ -z "$DEPLOY_TYPE" ]; then
    echo "请选择部署类型:"
    echo "  dev   - 开发环境"
    echo "  prod  - 生产环境"
    read -p "请输入 (dev/prod): " DEPLOY_TYPE
fi

case $DEPLOY_TYPE in
    dev)
        echo ""
        echo "📦 启动开发环境..."
        docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

        echo ""
        echo "⏳ 等待服务启动..."
        sleep 10

        echo ""
        echo "🗄️ 初始化数据库..."
        docker exec -it ultrathink-backend-dev sh -c "npm run seed"

        echo ""
        echo "✅ 开发环境启动完成！"
        echo ""
        echo "🌐 服务地址:"
        echo "   后端 API:  http://localhost:3000"
        echo "   前端界面:  http://localhost:3001"
        echo "   MongoDB:   mongodb://localhost:27017"
        ;;
    prod)
        if [ ! -f "backend/.env" ]; then
            echo "❌ 未找到 backend/.env 文件"
            echo "请先配置生产环境变量"
            exit 1
        fi

        echo ""
        echo "📦 构建并启动生产环境..."
        docker-compose -f docker-compose.yml -f docker-compose.prod.yml build
        docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

        echo ""
        echo "⏳ 等待服务启动..."
        sleep 15

        echo ""
        echo "✅ 生产环境启动完成！"
        echo ""
        echo "🌐 服务地址:"
        echo "   前端:  http://localhost:80"
        echo "   负载均衡: http://localhost:8080"
        echo "   后端:  http://localhost:3000"
        echo ""
        echo "📊 查看日志:"
        echo "   docker logs -f ultrathink-backend"
        echo "   docker logs -f ultrathink-frontend"
        echo ""
        echo "🔧 管理命令:"
        echo "   停止: docker-compose -f docker-compose.yml -f docker-compose.prod.yml down"
        echo "   重启: docker-compose -f docker-compose.yml -f docker-compose.prod.yml restart"
        ;;
    *)
        echo "❌ 无效的部署类型: $DEPLOY_TYPE"
        echo "使用: ./docker-deployment.sh [dev|prod]"
        exit 1
        ;;
esac

echo ""
echo "📚 常用命令:"
echo "   查看状态: docker ps"
echo "   查看日志: docker logs <container-name>"
echo "   进入容器: docker exec -it <container-name> sh"
echo "   停止所有: docker-compose down"
