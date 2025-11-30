import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin', 'support'], default: 'user' },
  balance: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const UpstreamProviderSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  type: { type: String, enum: ['aws', 'azure', 'gemini'], required: true },
  status: { type: String, enum: ['active', 'inactive', 'error'], default: 'active' },
  priority: { type: Number, default: 1 },
  weight: { type: Number, default: 1 },
  config: { type: Object },
  stats: { type: Object, default: {} },
  isActive: { type: Boolean, default: true }
});

async function initDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ultrathink');
    console.log('✅ 数据库连接成功');

    const User = mongoose.model('User', UserSchema);
    const UpstreamProvider = mongoose.model('UpstreamProvider', UpstreamProviderSchema);

    // 清理现有数据
    await User.deleteMany({});
    await UpstreamProvider.deleteMany({});
    console.log('✅ 清理现有数据完成');

    // 创建管理员用户
    const adminUser = new User({
      username: 'admin',
      email: 'admin@ultrathink.com',
      password: 'Admin123456',
      role: 'admin',
      balance: 100000
    });
    await adminUser.save();
    console.log('✅ 创建管理员用户: admin / Admin123456');

    // 创建测试用户
    const testUser = new User({
      username: 'testuser',
      email: 'test@ultrathink.com',
      password: 'Test123456',
      role: 'user',
      balance: 10000
    });
    await testUser.save();
    console.log('✅ 创建测试用户: testuser / Test123456');

    // 创建上游渠道配置
    const providers = [
      {
        name: 'Azure OpenAI Primary',
        type: 'azure',
        status: 'active',
        priority: 1,
        weight: 5,
        config: {
          model: 'gpt-4',
          maxTokens: 4096
        },
        stats: {
          totalRequests: 0,
          successRate: 100
        }
      },
      {
        name: 'AWS Bedrock Secondary',
        type: 'aws',
        status: 'active',
        priority: 2,
        weight: 3,
        config: {
          model: 'anthropic.claude-3-sonnet',
          maxTokens: 4096
        },
        stats: {
          totalRequests: 0,
          successRate: 100
        }
      },
      {
        name: 'Google Gemini Backup',
        type: 'gemini',
        status: 'active',
        priority: 3,
        weight: 2,
        config: {
          model: 'gemini-pro',
          maxTokens: 4096
        },
        stats: {
          totalRequests: 0,
          successRate: 100
        }
      }
    ];

    for (const providerData of providers) {
      const provider = new UpstreamProvider(providerData);
      await provider.save();
      console.log(`✅ 创建上游渠道: ${providerData.name}`);
    }

    console.log('\n🎉 数据库初始化完成！');
    console.log(`用户总数: ${await User.countDocuments()}`);
    console.log(`渠道总数: ${await UpstreamProvider.countDocuments()}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    process.exit(1);
  }
}

initDatabase();
