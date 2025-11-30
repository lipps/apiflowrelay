# 后端 Dockerfile
FROM node:18-alpine

WORKDIR /app

# 安装依赖
COPY backend/package*.json ./
RUN npm install

# 复制源代码
COPY backend/ .

# 创建日志目录
RUN mkdir -p logs

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["npm", "start"]
