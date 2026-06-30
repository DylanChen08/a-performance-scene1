# 多指标硬目标实现说明

本项目现在统一实现了 4 个性能硬目标的采集、目标判断、控制台输出和 A/B 对比。

## 访问方式

优化版：

```text
http://localhost:5173/?mode=optimized&from=feed&autoplay=1&episode=1
```

未优化版：

```text
http://localhost:5173/?mode=baseline&from=feed&autoplay=1&episode=1
```

## 1. 视频正片首帧 < 800ms

实现文件：

- `src/composables/useVideoFirstFrame.ts`
- `src/pages/VideoPage.vue`
- `src/components/VideoPlayer.vue`

统计口径：

```text
首帧耗时 = 正片触发播放时间 - 第一帧真实视频画面渲染确认时间
```

工程实现：

- 广告结束后调用 `startFirstFrameTrace()` 记录播放触发时间。
- 正片播放器用 `data-main-video` 标记真实 video 元素。
- 优先使用 `requestVideoFrameCallback` 作为首帧确认点。
- 当前工程是 mock video，如果没有真实帧回调，会走 mock fallback，并在控制台说明。

控制台日志：

```text
[useVideoFirstFrame.ts] first_frame_target_result
```

输出内容包括：

- 目标：`< 800ms`
- 实际耗时
- 达标 / 未达标
- 距离目标快 / 慢多少

优化版做了什么：

- 广告期间提前 prepare / preload / decode 正片首段。
- 广告倒计时接近结束时提升正片首段优先级。
- 评论和推荐延后，避免抢首帧关键链路。

不做会怎样：

- 广告结束后才开始准备正片首段。
- 首帧更容易被首段下载、解码和低优资源竞争拖慢。
- 用户更容易看到黑屏或 loading。

## 2. 页面 LCP < 1.5s

实现文件：

- `src/composables/usePerformanceMetrics.ts`
- `src/pages/VideoPage.vue`

统计口径：

```text
LCP = 浏览器 largest-contentful-paint 观测到的最大内容绘制时间
```

工程实现：

- 使用 `PerformanceObserver` 监听 `largest-contentful-paint`。
- 首屏 VIP banner 作为核心 LCP 候选内容。
- 优化版对首屏 banner 设置 `loading="eager"`、`fetchpriority="high"`，并动态插入 preload。
- baseline 模式延迟插入首屏 banner，用来模拟未优化 LCP 的场景。

控制台日志：

```text
[usePerformanceMetrics.ts] lcp_target_result
```

输出内容包括：

- 目标：`< 1500ms`
- 实际 LCP
- 达标 / 未达标
- 距离目标快 / 慢多少
- 当前 LCP candidate

优化版做了什么：

- 首屏大图提前加载。
- 首屏容器固定高度。
- 图片声明 width / height。
- 非关键内容延后，降低主线程和网络竞争。

不做会怎样：

- LCP 候选元素更晚出现。
- 图片优先级更低。
- 首屏渲染容易被评论、推荐、图片请求干扰。

## 3. 播放卡顿率 < 1%

实现文件：

- `src/composables/usePlaybackStutter.ts`
- `src/pages/VideoPage.vue`
- `src/types/performance.ts`
- `src/components/PerformancePanel.vue`

统计口径：

```text
播放卡顿率 = 卡顿总时长 / 播放观察时长
```

工程实现：

- 正片进入 `playing` 后启动 `usePlaybackStutter()`。
- 每秒采样一次播放观察窗口。
- 优化版模拟轻微卡顿，目标上保持低于 1%。
- baseline 模式模拟更频繁的 waiting/stalled，卡顿率更容易超过 1%。
- 性能面板展示当前卡顿率。

控制台日志：

```text
[usePlaybackStutter.ts] stutter_target_result
```

输出内容包括：

- 目标：`< 1%`
- 实际卡顿率
- 达标 / 未达标
- 距离目标高 / 低多少
- 卡顿总时长
- 播放观察时长

说明：

当前项目没有真实视频源，所以卡顿率是 mock 采样模型。真实工程应接入：

- `waiting`
- `stalled`
- `playing`
- `timeupdate`
- `requestVideoFrameCallback`
- buffer 状态

不做会怎样：

- 只能看到首帧快不快。
- 无法判断后续播放是否流畅。
- 可能出现首帧达标但播放过程中频繁卡顿的情况。

## 4. CLS ≤ 0.08

实现文件：

- `src/composables/usePerformanceMetrics.ts`
- `src/components/PerformancePanel.vue`
- `src/styles.css`

统计口径：

```text
CLS = 浏览器 layout-shift 累计值，排除 hadRecentInput 的用户输入场景
```

工程实现：

- 使用 `PerformanceObserver` 监听 `layout-shift`。
- 每次发生布局位移时累计 CLS。
- 页面加载后会输出一次 snapshot 目标结果，即使没有 layout-shift 也能看到当前 CLS 是否达标。
- 性能面板展示实时 CLS。

控制台日志：

```text
[usePerformanceMetrics.ts] cls_target_result
```

输出内容包括：

- 目标：`≤ 0.08`
- 当前 CLS
- 达标 / 未达标
- 距离目标高 / 低多少

优化版做了什么：

- 播放器固定 16:9 区域。
- 广告全屏覆盖，不挤压页面布局。
- VIP banner 固定高度。
- 推荐图片设置固定比例。
- 评论骨架预留首屏高度。

不做会怎样：

- 图片、广告、评论异步回来后会推动页面。
- CLS 更容易超过 0.08。
- 用户会感受到明显页面跳动。

## 控制台日志总览

```text
[VideoPage.vue] first_frame_optimization_mode
[VideoPage.vue] lcp_optimization_mode
[useVideoFirstFrame.ts] first_frame_target_result
[usePerformanceMetrics.ts] lcp_target_result
[usePerformanceMetrics.ts] cls_target_result
[usePlaybackStutter.ts] stutter_target_result
```

## 兜底上报层

实现文件：

- `src/services/performanceReporter.ts`
- `src/types/reporter.ts`
- `src/main.ts`

已经加入 3 个机制：

### 1. queue 缓冲

`writeQueue`：

- 普通指标先进入 `writeQueue`。
- 达到批量阈值或定时器触发时再批量发送。
- 避免每个指标都立刻请求 Node。

`retryQueue`：

- `writeQueue` 发送失败后，指标进入 `retryQueue`。
- 每条重试任务包含 `attempts` 和 `retryAt`。
- 定时扫描到期任务，再批量重试。

### 2. 失败重试

失败后不会立即丢弃：

- 最大重试次数：`3`
- 重试退避：`1000ms -> 2000ms -> 4000ms`，最高不超过 `15000ms`
- 超过最大次数后丢弃，并累计 `droppedCount`

页面隐藏或关闭时：

- 使用 `navigator.sendBeacon` 做最后一次兜底发送。

### 3. 限流

为了避免刷爆 Node：

- 全局限制：`10s` 内最多 `3` 次请求。
- 单批最多发送 `8` 条指标。
- `writeQueue` 最大 `60` 条。
- `retryQueue` 最大 `60` 条。
- 播放卡顿率虽然每秒计算，但上报本地节流为 `5s` 一次。

控制台日志：

```text
[performanceReporter.ts] reporter_start
[performanceReporter.ts] enqueue_writeQueue
[performanceReporter.ts] writeQueue_flush_success
[performanceReporter.ts] writeQueue_flush_failed_push_retryQueue
[performanceReporter.ts] retryQueue_flush_success
[performanceReporter.ts] retry_drop
[performanceReporter.ts] beacon_flush
```

当前预留上报接口：

```text
/api/performance/report
```

如果本地没有 Node 接口，发送会失败并进入 `retryQueue`，这正好可以观察兜底逻辑。

## 当前限制

- 视频是 mock video，不是真实 CDN + MSE + 解码链路。
- 首帧和卡顿率目前保留工程语义，真实上线需要接入真实播放器事件。
- baseline 是模拟未优化行为，用于学习对比，不代表真实线上故障。
