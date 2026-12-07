# 跑步备注同步设计

首页在选中有反馈的跑步时，在日志行下方和单次路线图下方展示 `FIELD NOTE`。备注默认公开，以纯文本展示并保留换行。备注同步不改动 FIT 导入、SQLite 活动库或 `activities.json` 的结构。

```mermaid
flowchart LR
    A[每日高驰同步] --> B[FIT 导入]
    A --> C[高驰活动详情]
    B --> D[(data.db)] --> E[activities.json]
    C --> F[run_notes.json]
    F --> G[按 run_id 匹配]
    E --> G
    G --> H[日志与路线图注]
```

1. [每日工作流](../.github/workflows/run_data_sync.yml)先同步 FIT，再运行[备注脚本](../run_page/coros_notes_sync.py)。两个步骤复用现有高驰凭据，不依赖 MCP 会话。
2. 备注脚本回查最近 14 天。明确返回空备注时删除对应记录，窗口之外的记录保留。只在查询全部成功后替换备注文件；失败不阻断 FIT 产物提交。
3. 站点按活动开始时间生成的毫秒 `run_id` 精确匹配。无匹配时不展示；对应活动后续入库时可直接匹配已保存的备注。

手动回查可从仓库根目录运行 `python run_page/coros_notes_sync.py --since YYYY-MM-DD`。日期按 UTC+8 零点起算。设置工作流使用的同名环境变量后，加 `--dry-run` 可只核对数量、不修改文件。

备注字段见[数据接口](api.md)。
