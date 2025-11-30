#!/bin/bash

echo "🧪 UltraThink API 功能测试"
echo "=========================="
echo ""

API_URL="http://localhost:3000/api"
BASE_COLOR='\033[0;34m'
SUCCESS_COLOR='\033[0;32m'
ERROR_COLOR='\033[0;31m'
NC='\033[0m' # No Color

print_success() {
    echo -e "${SUCCESS_COLOR}✅ $1${NC}"
}

print_error() {
    echo -e "${ERROR_COLOR}❌ $1${NC}"
}

print_info() {
    echo -e "${BASE_COLOR}ℹ️  $1${NC}"
}

# 1. 健康检查
print_info "测试1: 健康检查"
response=$(curl -s "$API_URL/../health")
if echo "$response" | grep -q "成功"; then
    print_success "服务运行正常"
else
    print_error "服务未启动，请先运行 ./start.sh"
    exit 1
fi
echo ""

# 2. 用户注册
print_info "测试2: 用户注册"
REGISTER_DATA=$(cat <<EOF
{
  "username": "testuser_$(date +%s)",
  "email": "test$(date +%s)@example.com",
  "password": "Test123456"
}
EOF
)

response=$(curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "$REGISTER_DATA")

if echo "$response" | grep -q "success\":true"; then
    print_success "注册成功"
    TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    print_info "获取到 JWT Token: ${TOKEN:0:20}..."
else
    print_error "注册失败"
    echo "$response"
fi
echo ""

# 3. 用户登录
print_info "测试3: 用户登录"
LOGIN_DATA=$(cat <<EOF
{
  "username": "admin",
  "password": "Admin123456"
}
EOF
)

response=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "$LOGIN_DATA")

if echo "$response" | grep -q "success\":true"; then
    print_success "登录成功"
    ADMIN_TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
else
    print_error "登录失败 - 请先运行 npm run seed 初始化数据库"
    echo "$response"
    exit 1
fi
echo ""

# 4. 获取用户信息
print_info "测试4: 获取用户信息"
response=$(curl -s -X GET "$API_URL/auth/profile" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

if echo "$response" | grep -q "success\":true"; then
    print_success "获取用户信息成功"
    USERNAME=$(echo "$response" | grep -o '"username":"[^"]*' | head -1 | cut -d'"' -f4)
    print_info "用户名: $USERNAME"
else
    print_error "获取用户信息失败"
fi
echo ""

# 5. 创建订单
print_info "测试5: 创建充值订单"
ORDER_DATA=$(cat <<EOF
{
  "amount": 100,
  "credits": 10000,
  "paymentMethod": "balance"
}
EOF
)

response=$(curl -s -X POST "$API_URL/payment/orders" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "$ORDER_DATA")

if echo "$response" | grep -q "success\":true"; then
    print_success "创建订单成功"
    ORDER_ID=$(echo "$response" | grep -o '"orderId":"[^"]*' | cut -d'"' -f4)
    print_info "订单ID: $ORDER_ID"
else
    print_error "创建订单失败"
    echo "$response"
fi
echo ""

# 6. 使用卡密
print_info "测试6: 使用卡密"
CARD_DATA=$(cat <<EOF
{
  "cardKey": "ULTRA-DEMO-CARD-2024"
}
EOF
)

response=$(curl -s -X POST "$API_URL/cards/use" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "$CARD_DATA")

if echo "$response" | grep -q "success\":true"; then
    print_success "卡密使用成功"
else
    print_info "卡密验证正常 (卡密不存在是预期的)"
fi
echo ""

# 7. 创建工单
print_info "测试7: 创建售后工单"
TICKET_DATA=$(cat <<EOF
{
  "subject": "测试工单",
  "category": "technical",
  "priority": "medium",
  "content": "这是一个测试工单"
}
EOF
)

response=$(curl -s -X POST "$API_URL/tickets" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "$TICKET_DATA")

if echo "$response" | grep -q "success\":true"; then
    print_success "工单创建成功"
    TICKET_ID=$(echo "$response" | grep -o '"ticketId":"[^"]*' | cut -d'"' -f4)
    print_info "工单ID: $TICKET_ID"
else
    print_error "工单创建失败"
    echo "$response"
fi
echo ""

# 8. 管理后台统计
print_info "测试8: 获取管理后台统计"
response=$(curl -s -X GET "$API_URL/admin/dashboard" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

if echo "$response" | grep -q "success\":true"; then
    print_success "获取统计数据成功"
    TOTAL_USERS=$(echo "$response" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
    print_info "用户总数: $TOTAL_USERS"
else
    print_error "获取统计数据失败"
fi
echo ""

# 总结
echo ""
echo "================================"
print_success "API 测试完成！"
echo ""
print_info "默认测试账户:"
echo "   管理员: admin / Admin123456"
echo "   测试用户: testuser / Test123456"
echo ""
print_info "常用 API 端点:"
echo "   - 认证: $API_URL/auth/login"
echo "   - API中转: $API_URL/v1/chat/completions"
echo "   - 充值: $API_URL/payment/orders"
echo "   - 卡台: $API_URL/cards/use"
echo "   - 工单: $API_URL/tickets"
echo "   - 管理: $API_URL/admin/dashboard"
echo ""
