/**
 * 高精度数学运算工具
 *
 * 修复边缘情况:
 * 1. ✅ 避免浮点数精度问题
 * 2. ✅ 使用整数运算 (以"厘"为单位)
 * 3. ✅ 财务级精确计算
 *
 * 原理:
 * - 将金额放大 1,000,000 倍存储为整数
 * - 所有运算使用整数
 * - 最后除以 1,000,000 得到结果
 */

// 精度倍数 (1,000,000 = 保留 6 位小数)
const PRECISION = 1000000;

class PrecisionMath {
  /**
   * 将浮点数转换为整数 (放大)
   *
   * @param {number} num - 浮点数
   * @returns {bigint} 整数
   */
  static toInteger(num) {
    if (typeof num !== 'number') {
      throw new TypeError(`Expected number, got ${typeof num}`);
    }

    if (!Number.isFinite(num)) {
      throw new RangeError(`Number must be finite, got ${num}`);
    }

    // 使用 BigInt 避免大数溢出
    return BigInt(Math.round(num * PRECISION));
  }

  /**
   * 将整数转换为浮点数 (缩小)
   *
   * @param {bigint} int - 整数
   * @returns {number} 浮点数
   */
  static toFloat(int) {
    if (typeof int === 'number') {
      int = BigInt(int);
    }

    return Number(int) / PRECISION;
  }

  /**
   * 高精度加法
   *
   * @param {number} a
   * @param {number} b
   * @returns {number}
   */
  static add(a, b) {
    const intA = this.toInteger(a);
    const intB = this.toInteger(b);
    return this.toFloat(intA + intB);
  }

  /**
   * 高精度减法
   *
   * @param {number} a
   * @param {number} b
   * @returns {number}
   */
  static subtract(a, b) {
    const intA = this.toInteger(a);
    const intB = this.toInteger(b);
    return this.toFloat(intA - intB);
  }

  /**
   * 高精度乘法
   *
   * @param {number} a
   * @param {number} b
   * @returns {number}
   */
  static multiply(a, b) {
    const intA = this.toInteger(a);
    const intB = this.toInteger(b);

    // 乘法需要除以 PRECISION (因为两个都放大了)
    const result = (intA * intB) / BigInt(PRECISION);
    return this.toFloat(result);
  }

  /**
   * 高精度除法
   *
   * @param {number} a
   * @param {number} b
   * @returns {number}
   */
  static divide(a, b) {
    if (b === 0) {
      throw new Error('Division by zero');
    }

    const intA = this.toInteger(a);
    const intB = this.toInteger(b);

    // 除法需要乘以 PRECISION (保持精度)
    const result = (intA * BigInt(PRECISION)) / intB;
    return this.toFloat(result);
  }

  /**
   * 高精度求和 (数组)
   *
   * @param {number[]} numbers
   * @returns {number}
   */
  static sum(numbers) {
    let total = 0n; // BigInt

    for (const num of numbers) {
      total += this.toInteger(num);
    }

    return this.toFloat(total);
  }

  /**
   * 格式化为货币 (保留指定小数位)
   *
   * @param {number} num - 数值
   * @param {number} decimals - 小数位数 (默认 6)
   * @returns {string}
   */
  static toFixed(num, decimals = 6) {
    const int = this.toInteger(num);
    const float = this.toFloat(int);
    return float.toFixed(decimals);
  }

  /**
   * 比较两个数是否相等
   *
   * @param {number} a
   * @param {number} b
   * @param {number} tolerance - 容差 (默认 0)
   * @returns {boolean}
   */
  static equals(a, b, tolerance = 0) {
    const intA = this.toInteger(a);
    const intB = this.toInteger(b);
    const intTolerance = this.toInteger(tolerance);

    const diff = intA > intB ? intA - intB : intB - intA;
    return diff <= intTolerance;
  }

  /**
   * 四舍五入到指定小数位
   *
   * @param {number} num
   * @param {number} decimals
   * @returns {number}
   */
  static round(num, decimals = 6) {
    const multiplier = Math.pow(10, decimals);
    return Math.round(num * multiplier) / multiplier;
  }
}

/**
 * 成本计算器 (使用高精度运算)
 */
class CostCalculator {
  /**
   * 计算 Token 成本 (高精度版本)
   *
   * @param {number} inputTokens - 输入 token 数量
   * @param {number} outputTokens - 输出 token 数量
   * @param {Object} pricing - 定价信息
   * @returns {number} 总成本
   */
  static calculateTokenCost(inputTokens, outputTokens, pricing) {
    // 边缘情况验证
    if (typeof inputTokens !== 'number' || typeof outputTokens !== 'number') {
      throw new TypeError('Token counts must be numbers');
    }

    if (inputTokens < 0 || outputTokens < 0) {
      throw new RangeError('Token counts cannot be negative');
    }

    if (!pricing || typeof pricing !== 'object') {
      throw new TypeError('Pricing must be an object');
    }

    const inputCostPerToken = pricing.inputPerToken || 0;
    const outputCostPerToken = pricing.outputPerToken || 0;

    if (typeof inputCostPerToken !== 'number' || typeof outputCostPerToken !== 'number') {
      throw new TypeError('Pricing values must be numbers');
    }

    // ✅ 使用高精度计算
    const inputCost = PrecisionMath.multiply(inputTokens, inputCostPerToken);
    const outputCost = PrecisionMath.multiply(outputTokens, outputCostPerToken);
    const totalCost = PrecisionMath.add(inputCost, outputCost);

    // 验证结果
    if (!Number.isFinite(totalCost) || totalCost < 0) {
      throw new RangeError(`Invalid cost calculated: ${totalCost}`);
    }

    return totalCost;
  }

  /**
   * 批量计算成本 (用于统计)
   *
   * @param {Array} requests - 请求数组
   * @returns {Object} 统计结果
   */
  static calculateBatchCost(requests) {
    const costs = requests.map(req =>
      this.calculateTokenCost(req.inputTokens, req.outputTokens, req.pricing)
    );

    // 使用高精度求和
    const totalCost = PrecisionMath.sum(costs);

    return {
      totalCost,
      avgCost: PrecisionMath.divide(totalCost, requests.length),
      minCost: Math.min(...costs),
      maxCost: Math.max(...costs),
      count: requests.length
    };
  }

  /**
   * 成本对比 (用于测试)
   *
   * @param {number} inputTokens
   * @param {number} outputTokens
   * @param {Object} pricing
   * @returns {Object} 对比结果
   */
  static compareCostCalculations(inputTokens, outputTokens, pricing) {
    // ❌ 原始的简单平均方法
    const wrongCostPerToken = (pricing.inputPerToken + pricing.outputPerToken) / 2;
    const wrongCost = (inputTokens + outputTokens) * wrongCostPerToken;

    // ❌ 第一次修复的浮点数方法
    const floatInputCost = inputTokens * pricing.inputPerToken;
    const floatOutputCost = outputTokens * pricing.outputPerToken;
    const floatCost = floatInputCost + floatOutputCost;

    // ✅ 最终的高精度方法
    const precisionCost = this.calculateTokenCost(inputTokens, outputTokens, pricing);

    return {
      wrong: {
        method: '简单平均 (错误)',
        cost: wrongCost,
        error: PrecisionMath.divide(Math.abs(precisionCost - wrongCost), precisionCost) * 100
      },
      float: {
        method: '浮点数 (有精度问题)',
        cost: floatCost,
        error: PrecisionMath.divide(Math.abs(precisionCost - floatCost), precisionCost) * 100
      },
      precision: {
        method: '高精度整数 (正确)',
        cost: precisionCost,
        error: 0
      },
      improvement: {
        wrongVsPrecision: `${((precisionCost - wrongCost) / precisionCost * 100).toFixed(2)}%`,
        floatVsPrecision: `${Math.abs((precisionCost - floatCost) / precisionCost * 100).toFixed(8)}%`
      }
    };
  }
}

/**
 * 演示函数
 */
function demonstratePrecision() {
  console.log('\n' + '='.repeat(60));
  console.log('高精度计算演示');
  console.log('='.repeat(60) + '\n');

  // 1. 经典浮点数问题
  console.log('1. 经典浮点数问题:');
  console.log(`   ❌ 原生 JS: 0.1 + 0.2 = ${0.1 + 0.2}`);
  console.log(`   ✅ 高精度: 0.1 + 0.2 = ${PrecisionMath.add(0.1, 0.2)}`);

  // 2. 累加问题
  console.log('\n2. 累加精度问题:');
  let nativeSum = 0;
  const numbers = Array(1000).fill(0.000015);

  for (const num of numbers) {
    nativeSum += num;
  }

  const precisionSum = PrecisionMath.sum(numbers);

  console.log(`   ❌ 原生累加: ${nativeSum.toFixed(8)}`);
  console.log(`   ✅ 高精度累加: ${precisionSum.toFixed(8)}`);
  console.log(`   💰 误差: ${Math.abs(precisionSum - nativeSum).toFixed(10)}`);

  // 3. Token 成本计算对比
  console.log('\n3. Token 成本计算对比:');

  const pricing = {
    inputPerToken: 0.000003,
    outputPerToken: 0.000015
  };

  const comparison = CostCalculator.compareCostCalculations(100, 1000, pricing);

  console.log(`   ❌ ${comparison.wrong.method}: $${comparison.wrong.cost.toFixed(8)} (误差 ${comparison.wrong.error.toFixed(2)}%)`);
  console.log(`   ⚠️  ${comparison.float.method}: $${comparison.float.cost.toFixed(8)} (误差 ${comparison.float.error.toFixed(8)}%)`);
  console.log(`   ✅ ${comparison.precision.method}: $${comparison.precision.cost.toFixed(8)} (误差 ${comparison.precision.error}%)`);

  console.log('\n' + '='.repeat(60) + '\n');
}

export { PrecisionMath, CostCalculator, demonstratePrecision };
export default CostCalculator;
