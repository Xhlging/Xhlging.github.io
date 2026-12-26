/**
 * K-means 聚类算法 - 纯 JavaScript 实现
 * 支持 RGB 和 LAB 颜色空间
 */

class KMeans {
    /**
     * K-means 聚类构造函数
     * @param {number} k - 聚类数量
     * @param {number} maxIterations - 最大迭代次数，默认 200 次
     */
    constructor(k, maxIterations = 200) {
        this.k = k;                   // 聚类数
        this.maxIterations = maxIterations;  // 最大迭代次数
        this.centroids = [];          // 聚类中心
        this.labels = [];             // 每个数据点的簇标签
        this.converged = false;       // 是否已收敛
    }

    /**
     * 计算两点之间的欧几里得距离
     * @param {number[]} a - 第一个点 [r,g,b] 或 [l,a,b]
     * @param {number[]} b - 第二个点
     * @returns {number} 两点之间的距离
     */
    distance(a, b) {
        let sum = 0;
        for (let i = 0; i < a.length; i++) {
            const diff = a[i] - b[i];
            sum += diff * diff;
        }
        return Math.sqrt(sum);
    }

    /**
     * 初始化聚类中心：随机选择 k 个数据点作为初始中心
     * @param {number[][]} data - 颜色数据点数组
     */
    initializeCentroids(data) {
        // 随机打乱数据，选择前 k 个作为初始聚类中心
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        this.centroids = shuffled.slice(0, this.k);
    }

    /**
     * 将每个数据点分配到最近的聚类中心
     * @param {number[][]} data - 颜色数据点数组
     * @returns {number[]} 每个点所属的簇标签数组
     */
    assignClusters(data) {
        // 遍历所有数据点，找到距离最近的聚类中心
        return data.map(point => {
            let minDist = Infinity;  // 最小距离初始化为无穷大
            let label = 0;           // 默认标签
            for (let i = 0; i < this.k; i++) {
                const dist = this.distance(point, this.centroids[i]);
                if (dist < minDist) {
                    minDist = dist;
                    label = i;
                }
            }
            return label;
        });
    }

    /**
     * 根据分配的数据点计算新的聚类中心（均值）
     * @param {number[][]} data - 颜色数据点数组
     * @param {number[]} labels - 当前的簇分配结果
     * @returns {number[][]} 新的聚类中心
     */
    updateCentroids(data, labels) {
        const newCentroids = [];
        
        for (let i = 0; i < this.k; i++) {
            // 获取属于当前簇的所有数据点
            const clusterPoints = data.filter((_, idx) => labels[idx] === i);
            
            if (clusterPoints.length === 0) {
                // 空簇处理：随机选择一个数据点作为新的中心
                newCentroids.push(data[Math.floor(Math.random() * data.length)]);
                continue;
            }

            // 计算簇内所有点的均值作为新中心
            const mean = new Array(data[0].length).fill(0);
            for (const point of clusterPoints) {
                for (let j = 0; j < point.length; j++) {
                    mean[j] += point[j];
                }
            }
            for (let j = 0; j < mean.length; j++) {
                mean[j] /= clusterPoints.length;
            }
            newCentroids.push(mean);
        }

        return newCentroids;
    }

    /**
     * 检查聚类中心是否已收敛（不再显著变化）
     * @param {number[][]} oldCentroids - 旧的聚类中心
     * @param {number[][]} newCentroids - 新的聚类中心
     * @returns {boolean} 是否已收敛
     */
    hasConverged(oldCentroids, newCentroids) {
        // 检查所有聚类中心的变化是否小于阈值
        for (let i = 0; i < oldCentroids.length; i++) {
            if (this.distance(oldCentroids[i], newCentroids[i]) > 0.001) {
                return false;  // 存在变化较大的中心，未收敛
            }
        }
        return true;  // 所有中心变化都很小，已收敛
    }

    /**
     * 执行 K-means 聚类拟合
     * 迭代执行分配和更新步骤直到收敛或达到最大迭代次数
     * @param {number[][]} data - 颜色数据点数组
     * @param {function} onProgress - 进度回调函数，参数为 (当前迭代次数，最大迭代次数)
     * @returns {Object} 聚类结果，包含 centroids、labels、sizes 等
     */
    async fit(data, onProgress = null) {
        // 检查数据点数量是否足够
        if (data.length < this.k) {
            throw new Error(`数据点数量 (${data.length}) 少于聚类数 (${this.k})`);
        }

        // 初始化聚类中心
        this.initializeCentroids(data);
        
        // 迭代优化
        for (let iter = 0; iter < this.maxIterations; iter++) {
            // 步骤 1：将数据点分配到最近的聚类中心
            this.labels = this.assignClusters(data);
            
            // 步骤 2：根据新的分配计算聚类中心
            const newCentroids = this.updateCentroids(data, this.labels);
            
            // 报告进度
            if (onProgress) {
                onProgress(iter + 1, this.maxIterations);
            }

            // 检查是否收敛
            if (this.hasConverged(this.centroids, newCentroids)) {
                this.converged = true;
                this.centroids = newCentroids;
                console.log(`在第 ${iter + 1} 次迭代时收敛`);
                break;
            }

            this.centroids = newCentroids;

            // 每 5 次迭代让出主线程，避免 UI 阻塞
            if (iter % 5 === 0) {
                await new Promise(resolve => setTimeout(resolve, 0));
            }
        }

        // 返回聚类结果
        return this.getResult(data);
    }

    /**
     * 获取聚类结果，包含各簇的大小
     * @param {number[][]} data - 原始数据
     * @returns {Object} 包含聚类中心、标签和各簇大小的结果对象
     */
    getResult(data) {
        // 计算每个簇的大小（数据点数量）
        const sizes = new Array(this.k).fill(0);
        for (const label of this.labels) {
            sizes[label]++;
        }

        return {
            centroids: this.centroids,  // 聚类中心
            labels: this.labels,        // 每个数据点的簇标签
            sizes: sizes,               // 各簇的大小
            k: this.k,                  // 聚类数
            converged: this.converged   // 是否已收敛
        };
    }
}

// 导出供其他文件使用
window.KMeans = KMeans;