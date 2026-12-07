# COROS 活动反馈：官方资料核查

截至 2026-12-07，COROS 将训练备注与主观用力程度（RPE）作为不同的活动反馈。官方已公开说明，经用户授权的 COROS MCP 可以查询已完成活动的反馈与备注；但公开说明没有明确承诺返回 RPE，也未列出备注的具体类型或返回格式。

## 1. 活动结束后记录什么

- **训练备注（Training Notes / Training Log）**是自由内容，可记录训练感受、补给或恢复情况。带麦克风的手表可在活动结束后录制语音备注；2026 年 1 月更新后，可以直接从活动摘要页开始录音，无须先选 RPE。来源：[训练备注与 RPE 帮助页](https://support.coros.com/hc/en-us/articles/43054305787924-Log-Training-Notes-and-RPE-with-Your-Voice)、[2026 年 1 月功能更新](https://coros.com/ca/stories/coros-metrics/january-2026)。
- **RPE** 是运动者选择的主观用力程度，即「这次活动有多吃力」。它是单独的评级，不是备注文字，也不等同于备注里描述的感受。[2022 年 6 月更新](https://support.coros.com/hc/en-us/articles/7364774462740-June-2022-Update)分别列出 Training Log 和 Rate of Perceived Exertion；[训练备注与 RPE 帮助页](https://support.coros.com/hc/en-us/articles/43054305787924-Log-Training-Notes-and-RPE-with-Your-Voice)也将选择 RPE 与录制备注分开描述。
- **手写或手动键入的活动级备注**：本次未找到明确说明录入方式的 COROS 公开文档，不能据此断言支持或不支持。[Adventure Journal](https://coros.com/uk/stories/latest-news/Adventure-Journal)确实支持为路线上的位置标记添加文字或语音，但这不是整条活动的训练备注。

## 2. 用户授权后，接口公开承诺什么

| 渠道 | 已公开说明 | 未确认 |
| --- | --- | --- |
| **COROS MCP** | [开发者接入说明](https://support.coros.com/hc/en-us/articles/53181619102996-Build-on-COROS-MCP)说明无需申请，用户通过 OAuth 2.0 授权自己的数据。[官方更新日志](https://coros.com/stories/coros-metrics/mcp-testing)的 2026-06-22「Workout Data」条目明确写道：「Query workout feedback and notes logged by the athlete」。 | 未给出对应的返回字段或数据结构，未明确把 RPE 列为可读字段，也未说明备注是手动文字、语音转写还是原始音频。不能仅凭 `feedback` 认定含 RPE。 |
| **Partner API** | [Partner API Access](https://support.coros.com/hc/en-us/articles/53181766856724-Partner-API-Access)及[申请说明](https://support.coros.com/hc/en-us/articles/17085887816340-Submit-an-API-Application)描述了需申请的合作伙伴接入，包括多用户 OAuth、Webhook 和双向同步。 | 所查公开资料未提供已完成活动的响应结构，不能确认 Partner API 是否返回备注或 RPE；MCP 的公告不等同于 Partner API 的字段承诺。 |

范围：仅查阅可公开访问的 COROS 第一方页面或其索引摘录；帮助中心部分页面未能直接读取全文。未访问用户账户、未调用实时 MCP 或合作伙伴接口，未验证实际响应。
