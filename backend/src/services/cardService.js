import Card from '../models/Card.js';
import User from '../models/User.js';
import { v4 as uuidv4 } from 'uuid';

export class CardService {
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

  async useCard(cardKey, userId) {
    const card = await Card.findOne({ cardKey });

    if (!card) {
      throw new Error('卡密不存在');
    }

    if (card.status === 'used') {
      throw new Error('卡密已被使用');
    }

    if (card.status === 'expired' || card.expiresAt < new Date()) {
      throw new Error('卡密已过期');
    }

    card.status = 'used';
    card.usedBy = userId;
    card.usedAt = new Date();
    await card.save();

    const user = await User.findById(userId);
    user.balance += card.credits;
    user.updatedAt = new Date();
    await user.save();

    return {
      cardId: card.cardId,
      credits: card.credits,
      newBalance: user.balance
    };
  }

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

  async cleanExpiredCards() {
    const result = await Card.deleteMany({
      status: 'unused',
      expiresAt: { $lt: new Date() }
    });

    return result.deletedCount;
  }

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
