# JSON.cn JSON 工具研究

调研日期为 2026-12-23。本文只使用 JSON.cn 的公开页面、页面引用的官方静态脚本和仓库当前源码作为证据。页面与脚本是在本日直接请求得到的，脚本文件可能随站点更新。未对登录后的功能、广告平台的内部数据流和浏览器扩展行为作额外推断。

## 结论摘要

- JSON.cn 把 JSON 解析、验证、格式化、压缩、编辑和 XML 互转放在首页，同时把压缩转义、树形编辑、排序、JSONPath、YAML、SQL、Java 等任务拆成独立页面。首页的 `meta description` 也明确列出这些核心能力。[首页 HTML](https://www.json.cn/) · [首页导航与元数据](https://www.json.cn/jsononline/)
- 首页是一个双栏工作台。左侧是 `#json-src` 输入框，右侧是 `#json-target` 格式化结果，中间分隔条可以拖动。源码提供实时键入解析、4 空格格式化、可编辑结果、压缩、XML 互转、行号、折叠、复制、保存、示例和全屏。[首页标记](https://www.json.cn/) · [首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)
- 主要转换在浏览器脚本中完成。首页的格式化、压缩、XML 转换、复制和保存代码均直接调用 `jsonlint`、`JSONFormat`、`$.json2xml`、`Blob` 或 `saveAs`。用户主动使用分享或 URL 导入时会产生额外网络行为。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)
- JSON.cn 的隐私声明写明会收集访问日志、IP、URL、浏览器和设备信息，定位功能开启时可能处理位置，并且“临时 JSON 数据”分享会上传服务器，保存 1 小时后自动清除。这个声明与“格式化在浏览器脚本中完成”是两个不同层次，需要分别呈现。[隐私保护声明](https://www.json.cn/privacy.html)
- 调研时 mini-tools 的 JSON 工具只有一个 `CodeTransformer`。本轮改造已换成 `JsonTool` 双栏工作区，增加实时状态、示例、保存、排序键、错误位置、大整数保真和独立结果复制。尚未实现 XML、行号、折叠、JSONPath、树形编辑或转换页面。[当前 JSON 实现](../components/betool/devText/JsonTool.tsx) · [JSON 核心函数](../components/betool/devText/json-tools.ts) · [当前测试](../tests/betool-dev-text.test.tsx)

## 1. 首页核心交互

### 1.1 双栏编辑器和工具条

首页 HTML 的工作区由 `#dragParent`、左侧 `#json-src`、分隔条 `#dragEle`、右侧 `#json-target` 组成。右侧顶部按钮的标题依次包括“压缩”“转XML”“显示行号”“清空”“保存”“复制”“折叠”和“示例”，另有“全屏”按钮与勾选状态为真的“保留转义”开关。右侧空状态文案是“可点击键值进行编辑”。[首页工作区标记](https://www.json.cn/)

官方脚本在初始化时聚焦左侧文本框并启用 `autosize`。分隔条为横向拖动，左侧区域限制在 200 像素到总宽度减去 400 像素之间。全屏按钮切换 `format-fullscreen`，按 Escape 会退出。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

### 1.2 实时格式化、错误状态和可编辑结果

`#json-src` 的 `keyup` 事件会先去除首尾空白。输入非空时，脚本会隐藏空状态文案，并调用 `jsonlint.parse` 验证，再以 `new JSONFormat(parseContent, 4)` 生成 4 空格缩进的 HTML 结果。输入为空时，结果被清空，空状态文案重新显示。解析失败时，异常对象被写入右侧结果并使用橙色加粗样式。XML 外观的输入会先调用 `$.xml2json`，失败文案为“解析错误：”加异常消息。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

结果区的键值支持编辑。脚本在结果区键入后移除 HTML 标签和行号辅助文本，把文本写回 `#json-src`，再次用 `jsonlint.parse` 解析并更新当前 JSON。这个路径在源码中没有与按钮操作相同的错误边界，因此编辑成无效 JSON 时应在浏览器中单独回归。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

调研时 mini-tools 只有按钮触发操作。当前 `JsonTool` 保留“校验/格式化”“压缩”“转义”“去转义”，增加“排序键”“示例”“保存”和独立的格式化结果区。运行期间输入框只读，异常消息放入 `Failure` 组件。[当前操作实现](../components/betool/devText/JsonTool.tsx) · [当前运行与错误处理](../components/betool/devText/json-tools.ts) · [当前控件实现](../components/betool/devText/controls.tsx)

### 1.3 压缩、转义、XML 和辅助操作

首页“压缩”是切换按钮。第一次点击使用当前解析后的字符串，移除字符串外的空白并保留字符串内部空白，然后在结果区显示压缩内容。再次点击会调用键入处理，恢复格式化结果。首页“转XML”使用 `$.json2xml(current_content)` 生成一个可编辑的 XML 文本框，再次点击切回 JSON。XML 转换的 `catch` 为空，因此这条路径的失败不会产生专门的错误文案。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

“显示行号”在左右区域显示与滚动同步的行号。结果树的“折叠”会反向点击节点上的加号或减号。复制按钮先展开所有折叠节点再交给 ClipboardJS，保存按钮将结果封装为 `application/json` Blob 并下载为 `format.<timestamp>.json`。示例按钮填入包含中文、转义、HTML 字符和超大整数的 JSON。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

“保留转义”开关处于选中状态时，脚本在解析前把反斜杠和转义双引号再次加倍。这个开关改变解析输入，不能简单等同于“格式化后保留原始字符”。[首页标记](https://www.json.cn/) · [首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

当前 mini-tools 的转义操作是 `JSON.stringify(source).slice(1, -1)`，去转义操作把输入按 JSON 字符串解析并要求结果是字符串。当前控件有复制状态文案“已复制”和复制失败提示，复制按钮在没有结果时禁用。[当前 JSON 操作](../components/betool/devText/JsonTool.tsx) · [当前复制控件](../components/betool/devText/controls.tsx#L67-L84)

## 2. 专用页面和功能边界

JSON.cn 首页之外的页面把不同任务拆开。下表只记录页面标记和官方脚本能够直接确认的行为。

| 页面 | 可见交互 | 官方源码证据 | 与当前 mini-tools 的差异 |
| --- | --- | --- | --- |
| [JSON 压缩转义](https://www.json.cn/jsonzip/) | CodeMirror 编辑器，显示行号和折叠。按钮包括“压缩并转义”“压缩”“格式化”“转义”“去除转义”“Unicode转中文”“中文转Unicode”“中文符号转英文符号”“来个Demo”“清空”“复制”“下载”。 | [页面标记](https://www.json.cn/jsonzip/) · [jsonzip.js](https://static.json.cn/r/tpl/json/jsonzip/js/jsonzip.js) | 当前只有 4 个 JSON 操作，没有 Unicode、中文标点、示例或下载按钮，也使用普通 textarea。 |
| [JSON 在线编辑器](https://www.json.cn/jsonedit/) | 左侧格式化文本和右侧树形编辑器并排。按钮是“解析JSON”“保存修改”“保存到本地”。`toForm` 把格式化数据送入树编辑器，`toJSON` 把树编辑器送回格式化区。 | [页面标记](https://www.json.cn/jsonedit/) · [app.js](https://static.json.cn/r/tpl/json/jsonedit/style/app.js) · [jsonedit_gen.js](https://static.json.cn/r/tpl/json/jsonedit/style/jsonedit_gen.js) | 当前结果直接原地替换输入，没有树形编辑器和双向同步。 |
| [JSON 排序](https://www.json.cn/jsonsort/) | 两个 JSONEditor 区域，支持“代码升序”“代码降序”、左右两侧下载和复制、清空、拖动分栏。排序脚本递归排序对象键，基础类型数组使用 JavaScript 默认排序。 | [页面标记](https://www.json.cn/jsonsort/) · [jsoneditorapp.min.js](https://static.json.cn/r/tpl/json/jsonsort/style/jsoneditorapp.min.js) | 当前没有键排序和独立的左右结果。 |
| [JSONPath](https://www.json.cn/jsonpath/) | JSONPath 输入框支持回车查询，另有粘贴、示例、清空、复制和“转表格”。输入和只读输出均为 CodeMirror，输出默认 JSON 2 空格缩进。 | [页面标记](https://www.json.cn/jsonpath/) · [index.js](https://static.json.cn/r/tpl/json/jsonpath/js/index.js) | 当前没有路径查询、只读结果区或表格展平。 |
| [XML-JSON 互转](https://www.json.cn/xml2json/) | 两个 CodeMirror 区域，提供“JSON转XML”“XML转JSON”、示例、清空、复制和下载按钮，并有“转义编码”开关。JSON 转 XML 先用 jsonlint 校验，再用 `XML.ObjTree` 输出。 | [页面标记](https://www.json.cn/xml2json/) · [json2xml.js](https://static.json.cn/r/tpl/json/json2xml/js/json2xml.js) | 当前 JSON 页面没有 XML 转换。 |
| [JSON-YAML 互转](https://www.json.cn/json2yaml/) | 双编辑器支持 JSON 转 YAML、YAML 转 JSON、示例、清空、双向复制和双向下载，并链接到 YAML 编辑器。转换使用 `jsyaml.dump` 和 `jsyaml.load`。 | [页面标记](https://www.json.cn/json2yaml/) · [json2yamlgen.js](https://static.json.cn/r/tpl/backend/yaml-editor/js/json2yamlgen.js) | 当前没有 YAML 输入输出。 |
| [JSON 转 SQL](https://www.json.cn/json2sql/) | “转换”将顶层字符串、数字和布尔字段映射到 `CREATE TABLE generic` 的 `TEXT`、`FLOAT/INT`、`BOOLEAN`。缺少 `id` 时自动增加自增主键。错误显示“转换失败”和“处理失败：”。 | [页面标记](https://www.json.cn/json2sql/) · [json2sql_gen.js](https://static.json.cn/r/tpl/json/json2sql/js/json2sql_gen.js) | 当前没有 JSON 到 SQL。 |
| [JSON 转 Java 实体](https://www.json.cn/json2java/) | 可输入 Class 和 Package，生成两个只读代码区，支持示例、清空、下载。生成前检查 JSON 字段是否出现 Java 关键字，并用 JSZip 打包下载。 | [页面标记](https://www.json.cn/json2java/) · [json2javagen.js](https://static.json.cn/r/tpl/json/json2java/js/json2javagen.js) | 当前没有代码生成、Class/Package 参数或 ZIP 下载。 |

## 3. 错误提示和空状态

### 3.1 首页

首页输入为空时只清理右侧结果并恢复“可点击键值进行编辑”，源码没有 toast。JSON 解析失败时直接显示异常对象。XML 输入转换失败时使用“解析错误：”前缀。首页的 XML 按钮转换失败分支为空，属于可观察的反馈缺口。[首页标记](https://www.json.cn/) · [首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

### 3.2 专用页的具体文案

- JSON 压缩转义页在格式化失败时显示“格式化失败：`<message>`”，空内容格式化时显示“内容为空”。复制为空显示“复制失败，内容为空”，下载为空显示“暂无数据可以保存”。[jsonzip.js](https://static.json.cn/r/tpl/json/jsonzip/js/jsonzip.js)
- JSONPath 查询捕获输入 JSON、路径查询和表格展平的异常，清空输出后调用 `msgError(error.message)`。剪贴板为空显示“剪贴板是空的”，读取失败显示“读取剪贴板失败: ”加异常。[index.js](https://static.json.cn/r/tpl/json/jsonpath/js/index.js)
- XML 转 JSON 页把 JSON 解析成功显示为“正确的JSON!”，JSON 失败时把 jsonlint 异常写入 `jsonlintResult`。JSON 转 XML 的复制为空显示“复制失败，内容为空”。页面虽包含下载按钮，官方脚本中的两个下载事件处理器目前是注释代码，是否有公共脚本补充处理需要浏览器回归。[json2xml.js](https://static.json.cn/r/tpl/json/json2xml/js/json2xml.js) · [XML-JSON 页面标记](https://www.json.cn/xml2json/)
- YAML 页成功时在校验区显示“操作成功”，YAML 失败时显示“yaml错误：”加异常。键入式 YAML 编辑器的空输入提示是“yamld代码不能为空”，其中 `yamld` 是源码中的原文。[json2yamlgen.js](https://static.json.cn/r/tpl/backend/yaml-editor/js/json2yamlgen.js)
- JSON 转 SQL 为空显示“请输入json数据”，解析或转换异常显示“转换失败”和“处理失败：`<message>`”。JSON 转 Java 的关键字冲突提示为“要转换的JSON字符中出现了Java关键字:”，无效 JSON 提示为“json格式错误”，生成异常提示为“生成错误：”。[json2sql_gen.js](https://static.json.cn/r/tpl/json/json2sql/js/json2sql_gen.js) · [json2javagen.js](https://static.json.cn/r/tpl/json/json2java/js/json2javagen.js)

当前 mini-tools 将异常转换为带行列位置的中文消息，并在 `Failure` 中使用 `role="alert"`。测试覆盖 JSON 错误定位、格式化、排序、示例工作区和大整数保真。[当前错误处理](../components/betool/devText/json-tools.ts) · [Failure 控件](../components/betool/devText/controls.tsx#L87-L89) · [当前测试](../tests/betool-dev-text.test.tsx)

## 4. 隐私、存储和联网行为

### 4.1 JSON.cn 官方公开声明

JSON.cn 的隐私声明明确列出以下项目。

| 项目 | 官方声明 | 一手来源 |
| --- | --- | --- |
| 日志 | 服务器会记录使用情况、IP、访问 URL、浏览器类型和语言、访问日期、时间和时长。 | [隐私保护声明](https://www.json.cn/privacy.html) |
| 设备与位置 | 声明列出硬件型号、操作系统版本、设备配置、唯一设备标识符、网络设备硬件地址 MAC、浏览器、电信运营商和语言。开启浏览器定位并使用相关服务时可能处理位置，也会使用 IP 获取位置。 | [隐私保护声明](https://www.json.cn/privacy.html) |
| 临时 JSON 分享 | 分享服务会把 JSON 上传服务器，临时保存 1 小时后自动清除，并提供立即删除。声明要求不要用分享功能传输敏感数据。 | [隐私保护声明](https://www.json.cn/privacy.html) |
| 日志用途 | 声明称会将访问日志用于大数据分析、训练模型和攻击防护，也可能用于内容推荐。 | [隐私保护声明](https://www.json.cn/privacy.html) |

这张表复述官方政策文字，没有把“声明收集”改写成已通过抓包验证的字段清单。

### 4.2 从公开脚本确认的网络边界

- 首页 HTML 直接引用 `static.json.cn` 的 CSS 和脚本、`cdn.wwads.cn` 广告脚本以及 Google AdSense 脚本。打开页面会因此产生资源和广告请求，即使用户只在浏览器本地格式化 JSON。[首页 HTML](https://www.json.cn/)
- 首页格式化脚本在 URL hash 存在 `url` 参数时调用 `fetch(hashParams.url)`，读取远程响应文本并放入编辑器。请求失败会显示“请求JSON出错，状态码：...”或“请求JSON出错，请检查请求地址”。这是用户明确通过 URL 导入时触发的跨域/远程请求。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)
- 首页格式化脚本在 URL hash 存在 `share` 参数时 POST 到 `/index.php?is_ajax=1&s=api&app=blog&c=tran&m=read_share&sign=...`，再把服务端返回的 JSON 内容放入编辑器。这个分享读取路径与隐私声明中的临时分享上传相互印证，但公开脚本未包含写入分享的按钮实现。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111) · [隐私保护声明](https://www.json.cn/privacy.html)
- 首页的格式化、压缩、复制和保存路径本身没有把编辑器内容发给接口。保存使用 `Blob` 和 `saveAs`，压缩与解析直接运行于页面脚本中。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)
- 通用站点脚本把最近访问的工具路径、标题和图标写入浏览器 `localStorage` 的 `history-cache-20`，最多保留 20 条。收藏功能在登录后向 `/JsonApi/user/usercenter/is_fava` 和 `/JsonApi/user/usercenter/fava` 发送 POST，并使用登录 cookie 中的 access token。[站点主脚本](https://static.json.cn/r/js/main.js) · [通用脚本](https://static.json.cn/r/vendor/js/global.js)

### 4.3 与当前 mini-tools 的隐私承诺比较

当前隐私页写明工具输入、上传文件和生成结果由浏览器在本机处理，只对视频流明确说明浏览器会连接播放地址及清单资源。JSON 操作源码使用 `JSON.parse`、`JSON.stringify` 和本地依赖，没有 JSON 上传接口或 `fetch` 调用。[当前隐私页](../app/(betool-tools)/privacy/page.tsx) · [当前 JSON 实现](../components/betool/devText/code-tools.tsx)

当前仓库的隐私页和源码支持“JSON 默认本地处理”的表述。它没有实现 JSON.cn 的临时分享、远程 URL 导入、账户收藏或访问历史，因此不应沿用 JSON.cn 的分享模式而不增加明确警告。

## 5. 对当前实现的功能对照

| 维度 | JSON.cn 公开实现 | 当前 mini-tools | 可验证的改进方向 |
| --- | --- | --- | --- |
| 输入与结果 | 首页双栏，结果树可编辑，专用页有双编辑器、只读输出或树形视图。 | 已改为输入与格式化结果双栏，结果独立复制和保存。 | 后续评估行号、折叠和树形编辑，先保持两个文本区的可复制性。 |
| 格式化 | 实时键入解析，首页 4 空格，压缩按钮可切换回格式化。 | 实时校验，格式化结果独立显示，支持 2 或 4 空格、压缩和排序键。 | 后续可增加压缩/格式化模式切换和行号，避免一次引入重型编辑器。 |
| 转义 | 首页有保留转义开关，独立页有转义、去转义、Unicode 和中文符号转换。 | 有 JSON 字符串转义和去转义。 | 增加转义语义说明，避免用户把 JSON 字符串转义和 Unicode 转换混为一项。 |
| 结构化辅助 | 首页行号、折叠、可编辑键值、XML，另有 JSONPath、排序、树编辑。 | 普通无行号 textarea，没有结构化查询或树编辑。 | 优先补错误位置和可复制结果，再评估行号、折叠、JSONPath 等较重交互。 |
| 转换 | XML、YAML、SQL、Java 实体等均有独立入口，很多页面提供复制和下载。 | 目录里没有这些 JSON 转换入口。 | 先将高频转换作为独立工具路由，保持每个方向的输入、输出、清空、复制和错误状态。 |
| 反馈 | 页面使用 toast、校验区和原始 parser error，部分空状态只清空结果。 | 有实时有效状态、空输入状态、带行列的 alert 和大整数测试。 | 继续补非法字符串转义、重复键和大文件性能用例。 |
| 隐私与联网 | 转换脚本主要在浏览器运行，但广告、站点历史、登录收藏、远程 URL 导入和临时分享会联网。 | JSON 源码没有上传和远程请求，隐私页承诺本机处理。 | 保持默认离线处理。任何 URL 导入、分享或统计功能都应在界面和隐私页单独披露。 |

## 6. 建议的验收用例

这些用例来自上面的公开行为与当前测试缺口，不改变当前产品要求。

1. 用空字符串、`{`、重复逗号、错误字符串转义和包含大整数的 JSON 分别执行格式化，确认错误提示可读，成功结果不静默丢失数据。[首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111) · [当前 JSON 实现](../components/betool/devText/code-tools.tsx)
2. 验证格式化、压缩、转义、去转义的往返，特别检查字符串内部空格、反斜杠、双引号、中文和换行。[jsonzip.js](https://static.json.cn/r/tpl/json/jsonzip/js/jsonzip.js) · [当前测试](../tests/betool-dev-text.test.tsx#L46-L57)
3. 如增加 XML，分别验证 JSON→XML、XML→JSON、非法 XML、XML 实体和空输入，并给转换失败保留可见提示。[json2xml.js](https://static.json.cn/r/tpl/json/json2xml/js/json2xml.js)
4. 如增加 JSONPath，验证无效 JSON、无效路径、空结果、数组展平和“转表格”，并确认输出只读。[index.js](https://static.json.cn/r/tpl/json/jsonpath/js/index.js)
5. 在浏览器网络面板确认 JSON 默认操作没有上传请求。若加入远程 URL、分享、统计或收藏，分别记录目标域名、触发动作和隐私文案。[当前隐私页](../app/(betool-tools)/privacy/page.tsx) · [首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)

## 一手来源索引

- [JSON.cn 首页](https://www.json.cn/)
- [JSON 在线解析页](https://www.json.cn/jsononline/)
- [首页格式化脚本](https://static.json.cn/r/vendor/libs/format/json-format.js?202608121111)
- [首页内置 jsonlint 与 FileSaver 脚本](https://static.json.cn/r/vendor/libs/json-format/json-format.js?202608121111)
- [JSON 压缩转义页](https://www.json.cn/jsonzip/) · [jsonzip.js](https://static.json.cn/r/tpl/json/jsonzip/js/jsonzip.js)
- [JSON 编辑器页](https://www.json.cn/jsonedit/) · [app.js](https://static.json.cn/r/tpl/json/jsonedit/style/app.js) · [jsonedit_gen.js](https://static.json.cn/r/tpl/json/jsonedit/style/jsonedit_gen.js)
- [JSON 排序页](https://www.json.cn/jsonsort/) · [jsoneditorapp.min.js](https://static.json.cn/r/tpl/json/jsonsort/style/jsoneditorapp.min.js)
- [JSONPath 页](https://www.json.cn/jsonpath/) · [index.js](https://static.json.cn/r/tpl/json/jsonpath/js/index.js)
- [XML-JSON 互转页](https://www.json.cn/xml2json/) · [json2xml.js](https://static.json.cn/r/tpl/json/json2xml/js/json2xml.js)
- [JSON-YAML 互转页](https://www.json.cn/json2yaml/) · [json2yamlgen.js](https://static.json.cn/r/tpl/backend/yaml-editor/js/json2yamlgen.js)
- [JSON 转 SQL 页](https://www.json.cn/json2sql/) · [json2sql_gen.js](https://static.json.cn/r/tpl/json/json2sql/js/json2sql_gen.js)
- [JSON 转 Java 页](https://www.json.cn/json2java/) · [json2javagen.js](https://static.json.cn/r/tpl/json/json2java/js/json2javagen.js)
- [隐私保护声明](https://www.json.cn/privacy.html)
- [JSON.cn 站点主脚本](https://static.json.cn/r/js/main.js) · [通用脚本](https://static.json.cn/r/vendor/js/global.js)
