/**
 * 颜色空间转换工具
 * 提供 RGB 与 LAB 颜色空间之间的转换函数
 */

const ColorUtils = {
    /**
     * 将 RGB 颜色转换为 LAB 颜色空间
     * @param {number} r - 红色通道 (0-255)
     * @param {number} g - 绿色通道 (0-255)
     * @param {number} b - 蓝色通道 (0-255)
     * @returns {number[]} [L, a, b] - LAB 颜色值
     */
    rgbToLab(r, g, b) {
        // 归一化 RGB 值到 0-1 范围
        let R = r / 255;
        let G = g / 255;
        let B = b / 255;

        // 应用伽马校正（将 sRGB 转换为线性 RGB）
        R = R > 0.04045 ? Math.pow((R + 0.055) / 1.055, 2.4) : R / 12.92;
        G = G > 0.04045 ? Math.pow((G + 0.055) / 1.055, 2.4) : G / 12.92;
        B = B > 0.04045 ? Math.pow((B + 0.055) / 1.055, 2.4) : B / 12.92;

        // RGB 转换为 XYZ（使用 D65 标准光源）
        const X = R * 0.4124564 + G * 0.3575761 + B * 0.1804375;
        const Y = R * 0.2126729 + G * 0.7151522 + B * 0.0721750;
        const Z = R * 0.0193339 + G * 0.1191920 + B * 0.9503041;

        // XYZ 转换为 LAB（使用 D65 标准白点参考）
        const Xn = 0.95047;  // 标准白点 X 值
        const Yn = 1.00000;  // 标准白点 Y 值
        const Zn = 1.08883;  // 标准白点 Z 值

        const x = X / Xn;
        const y = Y / Yn;
        const z = Z / Zn;

        // 辅助函数：计算 LAB 的非线性变换
        const f = t => t > 0.008856 ? Math.pow(t, 1/3) : (7.787 * t) + (16 / 116);

        const L = (116 * f(y)) - 16;      // 明度 (0-100)
        const a = 500 * (f(x) - f(y));    // 绿 - 红轴
        const b_val = 200 * (f(y) - f(z)); // 蓝 - 黄轴

        return [L, a, b_val];
    },

    /**
     * 将 LAB 颜色转换为 RGB 颜色空间
     * @param {number} L - 明度 (0-100)
     * @param {number} a - 绿 - 红轴坐标
     * @param {number} b - 蓝 - 黄轴坐标
     * @returns {number[]} [R, G, B] - RGB 颜色值 (0-255)
     */
    labToRgb(L, a, b) {
        // LAB 转换为 XYZ
        const Yn = 1.00000;
        const Xn = 0.95047;
        const Zn = 1.08883;

        const y = Yn * Math.pow((L + 16) / 116, 3);
        const x = Xn * Math.pow((L + 16) / 116 + a / 500, 3);
        const z = Zn * Math.pow((L + 16) / 116 - b / 200, 3);

        // XYZ 转换为 RGB
        let R = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
        let G = x * -0.9692660 + y * 1.8760108 + z * 0.0415560;
        let B = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

        // 应用伽马校正并限制在 0-255 范围内
        const gamma = c => {
            c = c > 0.0031308 ? 1.055 * Math.pow(c, 1/2.4) - 0.055 : 12.92 * c;
            return Math.round(Math.max(0, Math.min(255, c * 255)));
        };

        return [gamma(R), gamma(G), gamma(B)];
    },

    /**
     * 将 RGB 颜色数组批量转换为 LAB 颜色空间
     * @param {number[][]} rgbArray - RGB 颜色数组，每项为 [r, g, b]
     * @returns {number[][]} LAB 颜色数组，每项为 [L, a, b]
     */
    rgbArrayToLab(rgbArray) {
        return rgbArray.map(([r, g, b]) => this.rgbToLab(r, g, b));
    },

    /**
     * 将 LAB 聚类中心转换回 RGB 用于显示
     * @param {number[]} lab - LAB 颜色值 [L, a, b]
     * @returns {number[]} RGB 颜色值 [r, g, b]
     */
    labCentroidToRgb(lab) {
        return this.labToRgb(lab[0], lab[1], lab[2]);
    },

    /**
     * 将 RGB 颜色格式化为 CSS 颜色字符串
     * @param {number[]} rgb - RGB 颜色值 [r, g, b]
     * @returns {string} CSS rgb() 格式的颜色字符串
     */
    rgbToCss(rgb) {
        return `rgb(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])})`;
    },

    /**
     * 计算颜色和谐度评分（简单启发式算法）
     * 通过计算颜色之间的亮度差异来评估配色和谐度
     * @param {number[][]} colors - RGB 颜色数组
     * @returns {number} 和谐度评分 (0-100)
     */
    calculateHarmonyScore(colors) {
        if (colors.length < 2) return 100;  // 单个颜色认为是完全和谐

        let totalContrast = 0;
        let count = 0;

        // 计算所有颜色对之间的对比度
        for (let i = 0; i < colors.length; i++) {
            for (let j = i + 1; j < colors.length; j++) {
                const [r1, g1, b1] = colors[i];
                const [r2, g2, b2] = colors[j];
                
                // 计算感知亮度差异（使用亮度公式）
                const L1 = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
                const L2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2;
                const brightnessDiff = Math.abs(L1 - L2);
                
                totalContrast += brightnessDiff;
                count++;
            }
        }

        const avgContrast = totalContrast / count;
        // 良好的对比度通常在 50-150 之间，以 100 为中心
        const score = Math.max(0, Math.min(100, 100 - Math.abs(avgContrast - 100)));
        return Math.round(score);
    }
};

// 导出供其他文件使用
window.ColorUtils = ColorUtils;