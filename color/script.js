/**
 * 主应用程序逻辑
 * 包含图片加载、颜色聚类、可视化图表和 AI 分析功能
 */

// 全局状态
// currentImage: 当前加载的图片对象
// currentPixels: 当前图片的像素数据数组
// clusteringResult: K-means 聚类结果（包含聚类中心、各类大小等）
// chartInstance: ECharts 图表实例
let currentImage = null;
let currentPixels = null;
let clusteringResult = null;
let chartInstance = null;

// DOM 元素引用
const imageSelector = document.getElementById('imageSelector');
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const kSlider = document.getElementById('kSlider');
const kValue = document.getElementById('kValue');
const colorSpaceSelect = document.getElementById('colorSpace');
const chartTypeSelect = document.getElementById('chartType');
const analyzeBtn = document.getElementById('analyzeBtn');
const aiBtn = document.getElementById('aiBtn');
const imageCanvas = document.getElementById('imageCanvas');
const imageInfo = document.getElementById('imageInfo');
const chartContainer = document.getElementById('chartContainer');
const aiResult = document.getElementById('aiResult');
const aiContent = document.getElementById('aiContent');
const loading = document.getElementById('loading');
const loadingText = document.getElementById('loadingText');

/**
 * 初始化 ECharts 图表实例
 * 如果已存在实例则先销毁再重新创建
 */
function initChart() {
    if (chartInstance) {
        chartInstance.dispose();
    }
    chartInstance = echarts.init(chartContainer, null, {
        renderer: 'canvas',
        backgroundColor: '#4e598c'
    });
}

/**
 * 显示加载提示层
 * @param {string} text - 加载提示文字，默认为'处理中...'
 */
function showLoading(text = '处理中...') {
    loadingText.textContent = text;
    loading.style.display = 'flex';
}

/**
 * 隐藏加载提示层
 */
function hideLoading() {
    loading.style.display = 'none';
}

/**
 * 从 URL 加载图片
 * @param {string} url - 图片 URL 地址
 */
async function loadImageFromUrl(url) {
    showLoading('加载图片...');
    try {
        // 加载图片 -> 显示图片 -> 提取像素
        const img = await loadImage(url);
        currentImage = img;
        displayImage(img);
        extractPixels();
        hideLoading();
    } catch (error) {
        hideLoading();
        alert('图片加载失败：' + error.message);
    }
}

/**
 * 从本地文件加载图片
 * 使用 FileReader 将文件读取为 DataURL 格式
 * @param {File} file - 用户选择的文件对象
 */
function loadImageFromFile(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
        showLoading('加载图片...');
        try {
            const img = await loadImage(e.target.result);
            currentImage = img;
            displayImage(img);
            extractPixels();
            hideLoading();
        } catch (error) {
            hideLoading();
            alert('图片加载失败：' + error.message);
        }
    };
    reader.readAsDataURL(file);
}

/**
 * 加载图片的辅助函数
 * 封装 Image 对象的加载逻辑，返回 Promise
 * @param {string} src - 图片源地址
 * @returns {Promise<HTMLImageElement>} 加载完成的图片对象
 */
function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';  // 允许跨域访问
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('图片加载失败'));
        img.src = src;
    });
}

/**
 * 将图片绘制到画布上显示
 * 自动缩放图片以适应画布区域（最大 500x400）
 * @param {HTMLImageElement} img - 图片对象
 */
function displayImage(img) {
    const ctx = imageCanvas.getContext('2d');
    const maxWidth = 500;
    const maxHeight = 400;
    
    let width = img.width;
    let height = img.height;
    
    // 按比例缩放，确保图片能放入显示区域
    if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.floor(width * ratio);
        height = Math.floor(height * ratio);
    }
    
    // 设置画布尺寸并绘制图片
    imageCanvas.width = width;
    imageCanvas.height = height;
    ctx.drawImage(img, 0, 0, width, height);
    
    imageInfo.textContent = `尺寸：${img.width} × ${img.height} 像素`;
}

/**
 * 从画布提取像素颜色数据
 * 遍历画布上的每个像素，提取 RGB 值
 * 跳过透明度较低的像素（alpha < 128）
 */
function extractPixels() {
    if (!imageCanvas.width || !imageCanvas.height) {
        console.error('Canvas has no dimensions');
        return;
    }
    
    const ctx = imageCanvas.getContext('2d');
    // 获取图像像素数据：imageData.data 是 RGBA 数组，每 4 个值表示一个像素
    const imageData = ctx.getImageData(0, 0, imageCanvas.width, imageCanvas.height);
    const data = imageData.data;
    
    // 采样像素点（step=1 表示不采样，遍历所有像素）
    const pixels = [];
    const step = 1;
    
    for (let y = 0; y < imageCanvas.height; y += step) {
        for (let x = 0; x < imageCanvas.width; x += step) {
            // 计算像素在 imageData.data 数组中的索引
            const idx = (y * imageCanvas.width + x) * 4;
            const r = data[idx];       // 红色通道
            const g = data[idx + 1];   // 绿色通道
            const b = data[idx + 2];   // 蓝色通道
            const a = data[idx + 3];   // 透明度通道
            
            // 跳过透明度较低的像素（只保留不透明的像素）
            if (a > 128) {
                pixels.push([r, g, b]);  // 只保存 RGB 值
            }
        }
    }
    
    currentPixels = pixels;
    console.log(`提取 ${pixels.length} 个像素点`);
}

/**
 * 执行 K-means 颜色聚类分析
 * 1. 获取用户选择的聚类数 K 和颜色空间
 * 2. 如需 LAB 空间则先转换颜色
 * 3. 运行 K-means 算法
 * 4. 将聚类结果转换回 RGB 用于显示
 * 5. 渲染图表并重建图片
 */
async function performClustering() {
    console.log('开始聚类...');
    console.log('像素数量:', currentPixels ? currentPixels.length : 'null');
    console.log('图片状态:', currentImage ? 'loaded' : 'null');
    console.log('画布尺寸:', imageCanvas.width, 'x', imageCanvas.height);
    
    if (!currentPixels || currentPixels.length === 0) {
        console.error('没有可用的像素数据');
        alert('请先加载图片');
        return;
    }
    
    // 获取用户设置的聚类数 K 和颜色空间
    const k = parseInt(kSlider.value);
    const colorSpace = colorSpaceSelect.value;
    
    showLoading(`K-means 聚类 (K=${k}, ${colorSpace}空间)...`);
    
    // 准备数据：如果使用 LAB 颜色空间，需要先转换
    let data = currentPixels;
    if (colorSpace === 'LAB') {
        console.log('转换到 LAB 颜色空间...');
        data = ColorUtils.rgbArrayToLab(currentPixels);
    }
    
    // 创建 K-means 实例并执行聚类
    const kmeans = new KMeans(k, 50);
    
    try {
        console.log('执行 K-means 拟合...');
        const result = await kmeans.fit(data, (iter, max) => {
            loadingText.textContent = `聚类中... 迭代 ${iter}/${max}`;
        });
        
        // 将聚类中心转换回 RGB 格式用于显示
        let displayCentroids = result.centroids;
        if (colorSpace === 'LAB') {
            // LAB 格式需要转换回 RGB
            displayCentroids = result.centroids.map(lab => 
                ColorUtils.labCentroidToRgb(lab)
            );
        }
        
        // 保存聚类结果
        clusteringResult = {
            centroids: displayCentroids,    // 聚类中心（RGB 格式）
            sizes: result.sizes,            // 每个簇的像素数量
            k: k,                           // 聚类数
            colorSpace: colorSpace,         // 使用的颜色空间
            labels: result.labels           // 每个像素的簇标签，用于图片重建
        };
        
        renderChart();
        reconstructImage();  // 重建图片展示对比效果
        hideLoading();
    } catch (error) {
        hideLoading();
        alert('聚类失败：' + error.message);
    }
}

/**
 * 渲染聚类结果的可视化图表
 * 支持饼图和柱状图两种展示方式
 * 图表展示每个聚类的颜色、像素数量和占比
 */
function renderChart() {
    console.log('渲染图表...');
    console.log('聚类结果:', clusteringResult);
    console.log('图表类型选择器:', chartTypeSelect);
    console.log('图表类型:', chartTypeSelect.value);
    
    if (!clusteringResult) {
        console.error('没有聚类结果');
        return;
    }
    
    initChart();
    
    // 解构聚类结果
    const { centroids, sizes, k, colorSpace } = clusteringResult;
    const chartType = chartTypeSelect.value;
    
    console.log('图表类型:', chartType);
    console.log('聚类中心数量:', centroids.length);
    console.log('各簇大小:', sizes);
    
    // 计算总像素数和各簇占比
    const totalPixels = sizes.reduce((a, b) => a + b, 0);
    const percentages = sizes.map(s => ((s / totalPixels) * 100).toFixed(1));
    
    console.log('总像素数:', totalPixels);
    console.log('各簇占比:', percentages);
    
    // 构建图表数据系列
    const seriesData = centroids.map((color, i) => {
        const rgbStr = ColorUtils.rgbToCss(color);
        const item = {
            name:  `${i + 1}`,
            // 饼图显示百分比，柱状图显示实际数量
            value: chartType === 'pie' ? percentages[i] : sizes[i],
            itemStyle: { color: rgbStr }  // 设置颜色样式
        };
        console.log(`系列项 ${i}:`, item);
        return item;
    });
    
    // 配置图表选项
    const option = {
        // 标题配置
        title: {
            text: `聚类结果 (K=${k}, ${colorSpace})`,
            left: 'center',
            textStyle: { color: '#f9c784' }
        },
        // 提示框配置
        tooltip: {
            formatter: params => {
                const color = centroids[params.dataIndex];
                const rgb = `rgb(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])})`;
                const count = sizes[params.dataIndex];
                const pct = percentages[params.dataIndex];
                return `${params.name}<br/>颜色：${rgb}<br/>像素数：${count}<br/>占比：${pct}%`;
            },
            backgroundColor: 'rgba(58, 65, 102, 0.9)',
            borderColor: '#f9c784',
            textStyle: {
                color: '#ffffff'
            }
        },
        // 柱状图的 X 轴配置
        xAxis: chartType === 'bar' ? {
            type: 'category',
            data: seriesData.map(item => item.name),
            axisLabel: {
                color: '#f9c784'  
            },
            axisLine: {
                lineStyle: {
                    color: '#6b72a8'
                }
            }
        } : undefined,
        // 柱状图的 Y 轴配置
        yAxis: chartType === 'bar' ? {
            type: 'value',
            axisLabel: {
                color: '#f9c784'
            },
            axisLine: {
                lineStyle: {
                    color: '#6b72a8'
                }
            },
            splitLine: {
                lineStyle: {
                    color: '#3a4166'
                }
            }
        } : undefined,
        // 数据系列配置
        series: [{
            type: chartType,
            data: seriesData,
            radius: chartType === 'pie' ? ['30%', '60%'] : undefined,  // 饼图半径
            barWidth: chartType === 'bar' ? '60%' : undefined,         // 柱状图宽度
            label: {
                show: chartType === 'pie',  // 只在饼图显示标签，柱状图不显示
                formatter: chartType === 'pie' ? '{b}: {c}%' : '{b}',
                color: '#e0e0e0'
            }
        }]
    };
    
    console.log('图表配置创建完成:', option);
    console.log('chartInstance:', chartInstance);
    console.log('chartInstance.setOption:', typeof chartInstance.setOption);
    
    // 验证实例是否正确初始化
    if (!chartInstance || typeof chartInstance.setOption !== 'function') {
        console.error('ECharts 实例初始化失败');
        alert('图表初始化失败，请刷新页面重试');
        return;
    }
    
    console.log('调用 setOption...');
    try {
        chartInstance.setOption(option);
        console.log('图表渲染成功!');
    } catch (error) {
        console.error('ECharts setOption 错误:', error);
        console.error('错误堆栈:', error.stack);
        alert('图表渲染失败：' + error.message);
    }
}

/**
 * 使用聚类结果重建图片
 * 将原图片的每个像素替换为最近的聚类中心颜色
 * 实现图片的颜色简化和量化效果展示
 * 
 * 算法流程：
 * 1. 创建对比展示区域（原图 vs 重建图）
 * 2. 建立采样像素到聚类标签的映射表
 * 3. 对于重建图的每个像素，找到对应的聚类标签
 * 4. 用聚类中心颜色替换原像素颜色
 */
function reconstructImage() {
    if (!clusteringResult || !currentPixels) {
        return;
    }
    
    const { centroids, labels } = clusteringResult;
    const k = centroids.length;
    
    // 显示对比区域
    const comparisonSection = document.getElementById('comparisonSection');
    comparisonSection.style.display = 'block';
    document.getElementById('reconstructK').textContent = k;
    document.getElementById('colorCount').textContent = k;
    
    // 绘制原图（较大版本用于对比）
    const originalCanvas = document.getElementById('originalCanvas');
    const origCtx = originalCanvas.getContext('2d');
    
    // 使用较大尺寸以便更好可视化
    const maxWidth = 800;
    const maxHeight = 500;
    let width = currentImage.width;
    let height = currentImage.height;
    
    // 按比例缩放
    if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.floor(width * ratio);
        height = Math.floor(height * ratio);
    }
    
    originalCanvas.width = width;
    originalCanvas.height = height;
    
    // 从主画布绘制原图
    origCtx.drawImage(imageCanvas, 0, 0, width, height);
    
    // 使用聚类中心重建图片
    const reconstructCanvas = document.getElementById('reconstructCanvas');
    const reconCtx = reconstructCanvas.getContext('2d');
    
    reconstructCanvas.width = width;
    reconstructCanvas.height = height;
    
    // 创建空白图像数据
    const imageData = reconCtx.createImageData(width, height);
    const data = imageData.data;
    
    // 获取原图完整像素数据
    const fullImageData = imageCanvas.getContext('2d').getImageData(0, 0, imageCanvas.width, imageCanvas.height);
    const fullData = fullImageData.data;
    
    // 聚类时使用的采样步长
    const step = 1;
    
    // 建立采样像素位置到聚类标签的映射
    // 键："x,y"（采样坐标），值：聚类标签
    const labelMap = new Map();
    let sampledIdx = 0;
    
    for (let y = 0; y < imageCanvas.height; y += step) {
        for (let x = 0; x < imageCanvas.width; x += step) {
            const idx = (y * imageCanvas.width + x) * 4;
            const a = fullData[idx + 3];
            
            // 只映射不透明像素
            if (a > 128) {
                const key = `${x},${y}`;
                labelMap.set(key, labels[sampledIdx]);
                sampledIdx++;
            }
        }
    }
    
    // 遍历重建画布的每个像素，映射回原图找到对应的聚类标签
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            // 将缩放后的坐标映射回原图坐标
            const origX = Math.floor(x * (imageCanvas.width / width));
            const origY = Math.floor(y * (imageCanvas.height / height));
            
            // 找到最近的采样像素
            const sampledX = Math.floor(origX / step) * step;
            const sampledY = Math.floor(origY / step) * step;
            
            // 获取该像素的聚类标签
            const key = `${sampledX},${sampledY}`;
            let clusterLabel = labelMap.get(key);
            
            // 边界情况处理：如果找不到标签，默认使用第一个聚类
            if (clusterLabel === undefined) {
                clusterLabel = 0;
            }
            
            // 获取对应聚类的中心颜色
            const centroid = centroids[clusterLabel];
            
            // 设置像素颜色（RGBA）
            const idx = (y * width + x) * 4;
            data[idx] = centroid[0];     // R - 红色通道
            data[idx + 1] = centroid[1]; // G - 绿色通道
            data[idx + 2] = centroid[2]; // B - 蓝色通道
            data[idx + 3] = 255;         // A - 透明度（完全不透明）
        }
    }
    
    // 将处理后的图像数据绘制到画布
    reconCtx.putImageData(imageData, 0, 0);
    console.log('图片重建完成!');
}

/**
 * AI 颜色和谐度分析
 * 调用 DeepSeek API，让 AI 分析聚类得到的主色的和谐度
 * 分析内容包括：和谐度判断、配色风格识别、适用场景建议、和谐度评分
 */
// ========== 事件监听器 ==========
// 图片 URL 选择器变化事件
imageSelector.addEventListener('change', (e) => {
    if (e.target.value) {
        loadImageFromUrl(e.target.value);
    }
});

// 上传按钮点击事件：触发文件选择
uploadBtn.addEventListener('click', () => {
    fileInput.click();
});

// 文件选择变化事件
fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        loadImageFromFile(e.target.files[0]);
        imageSelector.value = ''; // 清空下拉选择
    }
});

// K 值滑块变化事件：更新显示值
kSlider.addEventListener('input', (e) => {
    kValue.textContent = e.target.value;
});

// 分析按钮点击事件：执行聚类
analyzeBtn.addEventListener('click', performClustering);

// AI 分析按钮点击事件：分析和谐度

// 图表类型选择变化事件：重新渲染图表
chartTypeSelect.addEventListener('change', () => {
    if (clusteringResult) {
        renderChart();
    }
});

// ========== 初始化 ==========
// 初始化图表
initChart();

// 窗口大小变化时自适应调整图表
window.addEventListener('resize', () => {
    chartInstance && chartInstance.resize();
});

console.log('ColorScope 色彩分析工具已就绪');