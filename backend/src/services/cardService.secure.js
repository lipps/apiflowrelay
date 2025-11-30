import Card from '../models/Card.js';
import User from '../models/User.js';
import { v4 as uuidv4 } from 'uuid';
import mongoose from 'mongoose';

// ============================================
// 🔒 修复漏洞2: 卡密并发安全加固
// ============================================
// 变更:
// 1. 使用findOneAndUpdate原子操作替代find+save
// 2. MongoDB事务保证一致性
// 3. 乐观锁防并发充值
// 4. 添加唯一性约束检查
// ============================================

export class CardService {
  /**
   * 生成卡密 (保持原逻辑)
   */
  async generateCards(batchId, type, amount, credits, quantity, expiresInDays = 30) {
    const cards = [];
    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

    for (let i = 0; i < quantity; i++) {
      const cardKey = this.generateCardKey();
      cards.push({
        cardKey,
        type,
        amount,
        credits,
        batchId,
        expiresAt
      });
    }

    await Card.insertMany(cards);

    return {
      batchId,
      type,
      amount,
      credits,
      quantity,
      expiresAt,
      cards: cards.map(c => ({
        cardId: c.cardKey,
        cardKey: c.cardKey
      }))
    };
  }

  /**
   * 生成卡密密钥 (保持原逻辑)
   */
  generateCardKey() {
    const prefix = 'ULTRA';
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';

    for (let i = 0; i < 20; i++) {
      if (i > 0 && i % 4 === 0) {
        result += '-';
      }
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return `${prefix}-${result}`;
  }

  /**
   * 使用卡密 (安全加固版)
   * 修复: 原子操作 + MongoDB事务 + 乐观锁
   *
   * 原漏洞:
   * - const card = await Card.findOne({ cardKey });
   * - if (card.status === 'used') throw Error;  ← 竞态窗口
   * - card.status = 'used'; await card.save();  ← 非原子操作
   *
   * 攻击场景:
   * T0: 请求A读取card (status=unused) ✓
   * T1: 请求B读取card (status=unused) ✓  ← 都通过检查
   * T2: 请求A充值1000元 ✓
   * T3: 请求B充值1000元 ✓  ← 重复充值!
   *
   * 修复方案:
   * 使用findOneAndUpdate原子操作 + MongoDB事务
   */
  async useCard(cardKey, userId) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 1. 原子操作: 查找并更新卡密状态 (仅当status=unused且未过期)
      const card = await Card.findOneAndUpdate(
        {
          cardKey,
          status: 'unused',           // ← 原子检查状态
          expiresAt: { $gt: new Date() }  // ← 原子检查过期时间
        },
        {
          $set: {
            status: 'used',
            usedBy: userId,
            usedAt: new Date(),
            updatedAt: new Date()
          }
        },
        {
          new: true,      // 返回更新后的文档
          session         // 使用事务
        }
      );

      // 2. 卡密验证失败处理
      if (!card) {
        // 进一步检查失败原因
        const existingCard = await Card.findOne({ cardKey }).session(session);

        await session.abortTransaction();

        if (!existingCard) {
          throw new Error('卡密不存在');
        }
        if (existingCard.status === 'used') {
          throw new Error(`卡密已被使用 (使用时间: ${existingCard.usedAt?.toLocaleString('zh-CN')})`);
        }
        if (existingCard.status === 'expired' || existingCard.expiresAt < new Date()) {
          throw new Error(`卡密已过期 (过期时间: ${existingCard.expiresAt.toLocaleString('zh-CN')})`);
        }

        throw new Error('卡密状态异常或已被占用');
      }

      // 3. 原子更新用户余额 (使用$inc操作符)
      const user = await User.findByIdAndUpdate(
        userId,
        {
          $inc: { balance: card.credits },
          $set: { updatedAt: new Date() }
        },
        {
          new: true,
          session
        }
      );

      if (!user) {
        await session.abortTransaction();
        throw new Error('用户不存在');
      }

      // 4. 提交事务
      await session.commitTransaction();

      return {
        cardId: card.cardId,
        cardKey: card.cardKey,
        credits: card.credits,
        newBalance: user.balance,
        usedAt: card.usedAt
      };

    } catch (error) {
      // 事务回滚
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * 批量获取卡密 (保持原逻辑)
   */
  async getCardsByBatch(batchId, status, page = 1, limit = 10) {
    const query = { batchId };
    if (status) query.status = status;

    const cards = await Card.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Card.countDocuments(query);

    return {
      cards,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * 获取用户使用的卡密 (保持原逻辑)
   */
  async getUserCards(userId, page = 1, limit = 10) {
    const cards = await Card.find({ usedBy: userId })
      .sort({ usedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await Card.countDocuments({ usedBy: userId });

    return {
      cards,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * 清理过期卡密 (保持原逻辑)
   */
  async cleanExpiredCards() {
    const result = await Card.deleteMany({
      status: 'unused',
      expiresAt: { $lt: new Date() }
    });

    return result.deletedCount;
  }

  /**
   * 获取卡密统计 (保持原逻辑)
   */
  async getCardStats() {
    const stats = await Card.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalCredits: { $sum: '$credits' }
        }
      }
    ]);

    return stats.reduce((acc, stat) => {
      acc[stat._id] = {
        count: stat.count,
        totalCredits: stat.totalCredits
      };
      return acc;
    }, {});
  }
}

export default new CardService();
