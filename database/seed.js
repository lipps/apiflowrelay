import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../backend/.env') });

import User from '../backend/src/models/User.js';
import UpstreamProvider from '../backend/src/models/UpstreamProvider.js';
import ApiKey from '../backend/src/models/ApiKey.js';

const providers = [
  {
    name: 'Azure OpenAI Primary',
    type: 'azure',
    status: 'active',
    priority: 1,
    weight: 5,
    config: {
      apiKey: process.env.AZURE_API_KEY || 'your-azure-api-key',
      endpoint: process.env.AZURE_ENDPOINT || 'https://your-resource.openai.azure.com/',
      model: 'gpt-4',
      maxTokens: 4096,
      timeout: 30000,
      retryAttempts: 3
    },
    pricing: {
      inputPerToken: 0.00003,
      outputPerToken: 0.00006,
      currency: 'USD'
    },
    stats: {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      successRate: 100,
      avgResponseTime: 0
    },
    isActive: true
  },
  {
    name: 'AWS Bedrock Secondary',
    type: 'aws',
    status: 'active',
    priority: 2,
    weight: 3,
    config: {
      apiKey: process.env.AWS_ACCESS_KEY_ID || 'your-aws-access-key',
      region: process.env.AWS_REGION || 'us-east-1',
      model: 'anthropic.claude-3-sonnet-20240229-v1:0',
      maxTokens: 4096,
      timeout: 30000,
      retryAttempts: 3
    },
    pricing: {
      inputPerToken: 0.000025,
      outputPerToken: 0.000075,
      currency: 'USD'
    },
    stats: {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      successRate: 100,
      avgResponseTime: 0
    },
    isActive: true
  },
  {
    name: 'Google Gemini Backup',
    type: 'gemini',
    status: 'active',
    priority: 3,
    weight: 2,
    config: {
      apiKey: process.env.GEMINI_API_KEY || 'your-gemini-api-key',
      model: 'gemini-pro',
      maxTokens: 4096,
      timeout: 30000,
      retryAttempts: 3
    },
    pricing: {
      inputPerToken: 0.00001,
      outputPerToken: 0.00002,
      currency: 'USD'
    },
    stats: {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      successRate: 100,
      avgResponseTime: 0
    },
    isActive: true
  }
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ultrathink');
    console.log('数据库连接成功');

    console.log('正在清理现有数据...');
    await User.deleteMany({});
    await UpstreamProvider.deleteMany({});
    await ApiKey.deleteMany({});

    console.log('正在创建管理员用户...');
    const adminUser = new User({
      username: 'admin',
      email: 'admin@ultrathink.com',
      password: 'Admin123456',
      role: 'admin',
      balance: 100000,
      isActive: true
    });
    await adminUser.save();
    console.log('✅ 管理员用户创建成功');
    console.log('   用户名: admin');
    console.log('   密码: Admin123456');

    console.log('正在创建测试用户...');
    const testUser = new User({
      username: 'testuser',
      email: 'test@ultrathink.com',
      password: 'Test123456',
      role: 'user',
      balance: 10000,
      isActive: true
    });
    await testUser.save();
    console.log('✅ 测试用户创建成功');
    console.log('   用户名: testuser');
    console.log('   密码: Test123456');

    console.log('正在创建API密钥...');
    const apiKey = new ApiKey({
      userId: testUser._id,
      name: '默认API密钥',
      status: 'active',
      permissions: ['chat', 'completion'],
      rateLimit: {
        requestsPerMinute: 60,
        requestsPerDay: 10000
      }
    });
    await apiKey.save();
    console.log('✅ API密钥创建成功');
    console.log('   密钥:', apiKey.key);

    console.log('正在创建上游渠道配置...');
    for (const providerData of providers) {
      const provider = new UpstreamProvider(providerData);
      await provider.save();
      console.log(`✅ ${providerData.name} 配置成功`);
    }

    console.log('\n🎉 数据库初始化完成！');
    console.log('\n📊 数据统计:');
    console.log(`   - 用户数量: ${await User.countDocuments()}`);
    console.log(`   - API密钥数量: ${await ApiKey.countDocuments()}`);
    console.log(`   - 上游渠道数量: ${await UpstreamProvider.countDocuments()}`);

    process.exit(0);
  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  }
}

seedDatabase();
