# Vue3 移动端长视频播放页性能优化实验工程

这是一个用于模拟“腾讯视频 H5 长视频播放页”的基础实验工程。重点不是视觉还原，而是保留广告、正片首帧、资源调度、低端机降级、大列表和性能指标采集这些可继续优化的业务结构。

## 启动

```bash
npm install
npm run dev
```

默认访问：

```text
http://localhost:5173/?vid=mock_vid_10086&cid=mock_cid_20001&from=feed&autoplay=1&episode=1
```

低端机模拟：

```text
http://localhost:5173/?forceLowEnd=1&from=feed&autoplay=1&episode=1
```

首帧优化 A/B 对比：

```text
优化版：http://localhost:5173/?mode=optimized&from=feed&autoplay=1&episode=1
未优化版：http://localhost:5173/?mode=baseline&from=feed&autoplay=1&episode=1
```

当前统一使用正常压测规模，避免极限 DOM 和头像图片请求导致浏览器反复刷新卡死。

控制台会打印：

```text
[VideoPage.vue] first_frame_optimization_mode
[VideoPage.vue] lcp_optimization_mode
[useVideoFirstFrame.ts] first_frame_target_result
[usePerformanceMetrics.ts] lcp_target_result
```

## 已模拟的性能压力

- Feed 跳转参数读取：`vid`、`cid`、`from`、`autoplay`、`episode`、`forceLowEnd`
- 前贴片广告流程：loading、playing、倒计时、ended，开发环境默认 6 秒，业务语义保留 60 秒
- 正片真实首帧语义链路：`prepareMainVideo()`、`preloadFirstSegment()`、`decodeFirstFrame()`、`showRealFirstFrame()`
- 资源调度器：广告、正片首段、后续分片、评论、剧集、推荐、图片等任务优先级
- 剧集列表：模拟 1000 条横向列表
- 评论区：普通 DOM 渲染，用于观察长列表压力；正常压测默认 500 条，低端机 120 条
- 推荐区：正常压测默认 30 条，低端机 12 条，图片固定比例占位
- 性能面板：LCP、CLS、FCP、mock 首帧、DOM 节点数、JS heap、网络状态、低端机状态、调度队列

## 首帧优化对比

最主要的优化是围绕“广告结束后能不能尽快看到正片第一帧”做调度：

- 广告期间预加载正片首段：没有这个优化，广告结束后才开始请求首段、解封装、解码，用户会看到更长黑屏或 loading。
- 广告快结束时提升正片首段优先级：没有这个优化，正片首段会和评论、推荐、图片等资源竞争，可能排队。
- 评论/推荐延后加载：没有这个优化，低价值内容会抢首帧关键链路的带宽和主线程。
- 低端机降级：没有这个优化，低端安卓机更容易出现长任务、内存上涨和首帧延迟。

`mode=optimized` 会启用这些策略，`mode=baseline` 会模拟不做这些优化的版本。

## LCP 优化对比

页面 LCP 目标是 `< 1.5s`。当前工程用首屏 VIP banner 作为核心 LCP 候选内容，做了两种模式：

- `mode=optimized`：首屏大图立即渲染，设置 `loading="eager"`、`fetchpriority="high"`，并动态插入 preload；图片声明 width/height，容器固定高度。
- `mode=baseline`：模拟未优化场景，首屏大图延迟 1800ms 插入，弱化首屏资源优先级，评论/推荐也更早参与竞争。

做优化的区别：

- LCP 图片更早开始下载和解码。
- 首屏布局更稳定，图片回来后不容易造成布局跳动。
- 评论、推荐、图片等非关键资源不会抢首屏关键路径。
- 控制台会输出 `lcp_target_result`，展示实际 LCP 距离 `< 1.5s` 快/慢多少。

不做优化的影响：

- LCP 候选元素出现更晚。
- 首屏大图可能被低优先级处理。
- 大列表和推荐资源更容易抢主线程与网络。
- LCP 更容易超过 1.5s，且 CLS 风险更高。

## 当前还未优化的问题

- 评论区仍是普通长列表渲染，会造成大量 DOM 节点
- 剧集列表未做横向虚拟滚动
- 资源调度器只是基础模拟，还没有真实网络优先级或抢占能力
- 图片仅使用 `loading="lazy"` 和尺寸占位，未做更细的加载窗口控制
- 低端机模式只做了延迟加载和减少数据量，内存回收策略还未完善
- 播放器是 mock video，没有真实 buffer、卡顿率和解码指标

## 后续优化方向

1. 评论区虚拟列表
2. 剧集列表虚拟滚动
3. 广告与正片资源调度优化
4. 正片首段预加载策略
5. 低端机内存控制
6. 图片懒加载与尺寸占位
7. LCP / CLS 指标优化
8. 播放器 buffer 控制
9. 卡顿率监控
10. 上报性能指标到 Node 服务

## 目录结构

```text
src/
  main.ts
  App.vue
  pages/VideoPage.vue
  components/
    VideoPlayer.vue
    AdPlayer.vue
    EpisodeList.vue
    CommentList.vue
    RecommendList.vue
    PerformancePanel.vue
  composables/
    usePerformanceMetrics.ts
    useLowEndDevice.ts
    useVideoFirstFrame.ts
    useResourceScheduler.ts
  services/
    mockApi.ts
    resourceScheduler.ts
  types/
    video.ts
    performance.ts
    scheduler.ts
  utils/
    sleep.ts
    createMockData.ts
```
