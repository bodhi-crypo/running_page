# 个人跑步主页（Running Page）现代运动仪表盘升级方案

本文档用于对齐「个人跑步主页」UI/UX 美化与数据展示增强的设计方案与实施计划。核心目标是将现有原版 `running_page` 升级为 **Apple Fitness / Strava 质感的现代运动仪表盘**，优化深浅双主题、首页地图与列表交互、Summary 总结页，并基于现有 335 条跑步数据新增 **核心 KPI 概览卡、数据趋势图、个人最佳纪录（PR）榜单**，同时完整保留原有 Mapbox 轨迹动画、年份/城市筛选、URL Hash 单次定位、SVG 热力图点击联动与虚拟滚动能力。

## 1. 需求范围

1. **视觉风格**：现代运动仪表盘风（精致卡片容器、清晰数字层级、高可读深浅双主题）。
2. **整体视觉与配色**：
   - 重构设计 Token（背景/表面/次级表面/边框/强调色/语义色），使用等宽数字（`tabular-nums`）提升运动数据可读性。
   - 升级 Header 导航栏为吸顶毛玻璃顶栏，统一导航项激活态与主题切换按钮质感。
   - 保持 `src/static/site-metadata.ts` 现有站名、头像与链接配置不变。
3. **首页地图与跑步列表**：
   - **顶部核心 KPI 概览卡**：随当前选中年份/筛选联动，展示总跑量、总次数、平均配速、最长单次、最长连跑天数（及平均心率）。
   - **数据洞察区（可折叠或分标签）**：
     - 趋势图（Recharts）：月度跑量柱状图 + 配速/心率趋势折线图（基于当前筛选数据或全量数据）。
     - 个人最佳纪录（PR）卡：基于现有记录自动计算最长距离、最快配速（过滤极短距离噪点，如 ≥ 1 km）、单月最高跑量、最长连跑天数，点击可直接定位到对应跑步记录。
   - **Mapbox 地图升级**：圆角卡片容器 + 阴影边框，升级年份切换胶囊浮层（`RunMapButtons`）、标题徽章、开关灯控件与移动端高度适配。
   - **跑步列表（`RunTable`）升级**：增加搜索/快速排序指示、清晰表头、单行卡片/悬停/选中高亮态、配速与心率视觉标签、移动端横向滚动与信息层级优化。
   - **左侧年度统计（`YearsStat` / `YearStat`）与地点统计（`LocationStat`）**：卡片化展示，选中年份高亮，保留悬停加载年度 SVG 预览。
4. **Summary 总结页（`/summary`）**：
   - 升级顶部筛选工具栏（时间粒度 `Year / Month / Week / Day / Life`、运动类型、返回首页按钮）为统一分段控件（Segmented Control）风格。
   - 升级 `ActivityCard` 卡片排版与翻转态质感。
   - 美化 `ActivityChart`（圆角柱状图、渐变/主题色填充、简洁网格线与悬浮 Tooltip）。

## 2. 架构与页面布局方案

```mermaid
flowchart TD
    subgraph Layout["全局 Layout（吸顶毛玻璃 Header + 深浅双主题 Token）"]
        Header["Header：Logo + 导航激活态 + 深浅主题切换"]
    end

    subgraph Home["首页 / (src/pages/index.tsx)"]
        KPI["DashboardKpiBar：总跑量 / 次数 / 平均配速 / 最长单次 / 连跑"]
        MainGrid["主内容双栏布局 (lg:grid-cols-12)"]
        LeftCol["左侧栏 (4 cols)：YearsStat 卡片列表 / LocationStat"]
        RightCol["右侧主区 (8 cols)"]
        MapCard["RunMap 卡片：圆角容器 + 浮层年份胶囊 + 轨迹动画"]
        Insights["RunInsights：月度跑量与配速心率趋势图 + PR 个人最佳榜"]
        TableCard["RunTable 卡片：筛选/排序表头 + 交互高亮行 / Total SVGStat"]
    end

    subgraph Summary["总结页 /summary (src/components/ActivityList)"]
        Toolbar["分段式筛选栏：粒度切换 + 运动类型 + 返回首页"]
        CardGrid["虚拟滚动卡片网格：新版 ActivityCard + 美化 ActivityChart"]
    end

    Header --> Home
    Header --> Summary
    KPI --> MainGrid
    MainGrid --> LeftCol
    MainGrid --> RightCol
    RightCol --> MapCard
    RightCol --> Insights
    RightCol --> TableCard
```

### 2.1 视觉与主题 Token 设计

| Token 类别 | 深色模式（Dark，Apple Fitness 质感） | 浅色模式（Light，Strava / 现代运动仪表盘） |
| --- | --- | --- |
| 页面底色 `--color-bg` | `#0b0f14`（深炭黑蓝） | `#f5f7fa`（柔和冷灰白） |
| 卡片表面 `--color-surface` | `#141922`（带细微 `1px` 边框 `rgba(255,255,255,0.08)`） | `#ffffff`（柔和边框 `#e5e9f0` + 轻阴影） |
| 次级表面 `--color-surface-elevated` | `#1c2330` | `#eef2f7` |
| 主强调色 `--color-brand` | `#d4f73f`（电光青柠，延续运动基因且更高级） | `#fc4c02` 或 `#0284c7`（高对比运动活力橙/深海蓝，优先推荐 `#f9571c` 运动橙或 `#0ea5e9` 运动蓝，保持与浅色地图轨迹协调） |
| 辅助强调色（心率/配速） | 心率 `#fb7185` / 配速 `#38bdf8` / 里程 `#d4f73f` | 心率 `#e11d48` / 配速 `#0284c7` / 里程 `#ea580c` |
| 主文字 / 次级文字 | `#f3f6fa` / `#94a3b8` | `#0f172a` / `#64748b` |

> 注：所有数字指标统一使用 `font-variant-numeric: tabular-nums` 与 `IBM Plex Mono` / `IBM Plex Sans`，保证表格和 KPI 卡片严格对齐。

### 2.2 新增数据模块计算逻辑（纯前端派生，不改动数据结构）

新建轻量统计工具 `src/utils/runMetrics.ts`，基于 `activities` / `runs` 实时 `useMemo` 计算：

1. **KPI 汇总（跟随当前选中年份或 `Total`）**：
   - 总里程（km）、跑步次数、加权平均配速（按总距离/总配速时间，避免短距离拉偏）、最长单次距离、最长连续跑步天数、平均心率（仅统计有心率记录的活动）。
2. **个人最佳纪录 PR（全量或当前视图）**：
   - **最长距离**：`max(distance)`，点击触发 `locateActivity([run.run_id])`。
   - **最快配速**：在 `distance >= 1000m` 且 `average_speed > 0` 的记录中取最快配速，点击可定位该次跑步。
   - **单月最高跑量**：按 `YYYY-MM` 聚合后的最高月跑量及月份。
   - **最长连跑**：`max(streak)` 及对应日期。
   - **最佳 5K / 10K 均速参考**：分别筛选 `distance >= 5000m`、`distance >= 10000m` 中平均配速最快的一次（标注为「5K+ 最快均速」「10K+ 最快均速」，确保数据严谨准确）。
3. **趋势图表（`RunInsights`，基于 Recharts）**：
   - **月度跑量趋势**：单年视图展示 1–12 月柱状图；`Total` 视图展示近 12 个月或按年汇总柱状图。
   - **配速 & 心率趋势**：展示当前视图下最近 30 次有效跑步的配速（min/km）与平均心率（bpm）双轴折线图，直观呈现体能进步。

## 3. 任务拆分与验证计划

| 序号 | 任务 | 涉及文件 | 验证方式 |
| --- | --- | --- | --- |
| 1 | 建立现代运动仪表盘设计 Token 与双主题样式基础 | `src/styles/index.css`, `src/styles/mobile.css` | 切换深/浅主题，检查底色、卡片、边框、SVG 热力图颜色正常 |
| 2 | 升级全局 Header 与 Layout 布局容器 | `src/components/Header/*`, `src/components/Layout/index.tsx` | 检查吸顶毛玻璃、导航激活态、移动端响应与主题切换 |
| 3 | 实现指标聚合工具与 KPI 概览卡组件 | `src/utils/runMetrics.ts`（新增）, `src/components/DashboardKpi/index.tsx`（新增） | 切换年份/`Total`，核对总里程、次数、配速、连跑数值与 `YearStat` 一致 |
| 4 | 实现趋势图与 PR 个人最佳榜单组件 | `src/components/RunInsights/index.tsx`（新增） | 检查 Recharts 柱状图/折线图深浅色可读性，点击 PR 卡片能在地图高亮定位 |
| 5 | 美化首页左侧统计、Mapbox 地图容器与控件、跑步表格 | `src/pages/index.tsx`, `src/components/YearsStat/*`, `src/components/YearStat/*`, `src/components/Stat/*`, `src/components/LocationStat/*`, `src/components/RunMap/*`, `src/components/RunTable/*` | 验证地图缩放、年份切换、单条轨迹动画、URL Hash 定位、表格排序与搜索 |
| 6 | 美化 Summary 总结页筛选栏、卡片与图表 | `src/components/ActivityList/*` | 切换 Year/Month/Week/Day/Life、翻转 Day 卡片、检查虚拟滚动无错位 |
| 7 | 端到端构建与质量校验 | `pnpm run format`, `pnpm run lint`, `pnpm run build` + 本地页面目视核验 | TypeScript 编译、ESLint、生产构建全部通过，移动端/桌面端无布局溢出 |
