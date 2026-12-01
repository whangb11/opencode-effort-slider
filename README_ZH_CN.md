# OpenCode 思维强度滑条

[English](README.md) | [简体中文](README_ZH_CN.md)

> **声明：** 该项目不是 OpenCode 团队官方开发，且不存在隶属关系。

一个用于 OpenCode TUI 输入框底栏的鼠标滑条。它把当前模型支持的变体（例如
`low`、`medium`、`high` 等思维强度档位）渲染成一排可点击的方块，让你无需离开
输入框即可切换强度。

```text
▰▰▰▱ high
```

<img width="562" height="266" alt="Here should be a preview image." src="https://github.com/user-attachments/assets/d9f48144-a510-4bc0-b689-d66ec41b56f0" />

每个档位对应一个方块。从第一个方块到当前档位的方块均为填充状态，当前档位的名称
显示在右侧。

## 功能

- 每个档位一个方块，模型变体之前自动加入一个隐式的 `default` 档。
- 单击方块即可立即切换。
- 按住并拖动可预览档位；名称跟随指针变化，松开鼠标后提交选择。
- 选择 `default` 会清除变体，恢复模型自身的默认行为。
- 在无法发挥作用时自动隐藏：终端过窄、Shell 输入模式、未选择模型、没有变体，
  或当前变体不在列表中。
- 跟随 OpenCode 当前主题，填充部分使用主题的警告色。
- 无需任何插件专属配置。

## 环境要求

- 支持 V2 TUI 插件 API 的 OpenCode。
- 模型至少提供一个变体。许多供应商会在模型目录中提供思维强度变体，你也可以自行
  定义（见[配置变体](#配置变体)）。
- 终端需要上报鼠标事件。在 tmux 中请保持鼠标模式开启。
- 开发和测试需要 Node.js 22.6 或更高版本。

## 安装

这是一个本地 TUI 插件，没有服务端部分，也不需要发布到 npm。

### 使用部署脚本全局安装（Windows）

在仓库目录中运行：

```powershell
npm run deploy
```

脚本会把 `src/tui.tsx` 和 `src/slider.ts` 复制到
`%USERPROFILE%\.config\opencode\plugins\effort-slider`。如果目标目录已存在且
不像本插件，脚本会拒绝覆盖；脚本还会删除目标目录中遗留的 `package.json`，让
OpenCode 通过根目录的 `tui.tsx` 入口加载插件。

### 手动全局安装

Linux 和 macOS：

```sh
mkdir -p ~/.config/opencode/plugins/effort-slider
cp src/tui.tsx src/slider.ts ~/.config/opencode/plugins/effort-slider/
```

Windows PowerShell：

```powershell
$target = "$env:USERPROFILE\.config\opencode\plugins\effort-slider"
New-Item -ItemType Directory -Force $target | Out-Null
Copy-Item src\tui.tsx, src\slider.ts $target
```

如果设置了 `XDG_CONFIG_HOME`，目标目录应改为
`$XDG_CONFIG_HOME/opencode/plugins/effort-slider`。

不要向目标目录添加带 `exports` 字段的 `package.json`，否则 OpenCode 会通过该
字段解析插件，而不是使用根目录的 `tui.tsx`。部署脚本正是因此会删除已有的清单
文件。

### 项目内安装

把同样的两个文件复制到 `<项目>/.opencode/plugins/effort-slider/`。插件只在
该项目中加载。

### 从其他目录加载

如果希望把源码放在标准插件目录之外，可以把包含 `tui.tsx` 的目录加入
`opencode.json(c)` 的 `plugins`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./opencode-effort-slider/src"]
}
```

也支持绝对路径和 `file://` URL。

### 重新加载

安装完成后，在 TUI 中执行 `/reload` 或重启 `opencode`，然后打开会话并选择一个
带有变体的模型。

底栏应出现类似 `▰▰▱ low` 的滑条。如果没有显示，请检查[显示条件](#显示条件)
中的各项。

## 使用

- 第一个档位是 `default`，其后按服务端返回的顺序排列模型变体。
- 填充方块表示当前档位，右侧名称对应当前档位。
- 单击方块即可选择该档位。
- 按住并拖动可预览档位，名称会实时变化；松开鼠标后提交高亮的档位。
- 如果 OpenCode 拒绝该选择，会显示警告提示，原档位保持不变。

## 显示条件

只有同时满足以下条件时，滑条才会挂载：

| 条件                     | 结果   |
| ------------------------ | ------ |
| 终端宽度不少于 60 列     | 显示   |
| 输入模式为 `normal`      | 显示   |
| 已选择模型               | 显示   |
| 至少有一个可用变体       | 显示   |
| 当前变体是已知档位       | 显示   |

其他情况都会隐藏，包括 `shell` 输入模式，以及当前变体不在档位列表中的情况。

## 配置变体

滑条展示的是 `context.ui.model.variant.list()` 返回的内容。变体通常来自模型
目录，也可以在 `opencode.json(c)` 中定义或覆盖：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": {
          "settings": {
            "reasoningEffort": "medium"
          },
          "variants": [
            {
              "id": "fast",
              "settings": {
                "reasoningEffort": "low"
              }
            },
            {
              "id": "deep",
              "settings": {
                "reasoningEffort": "high",
                "reasoningSummary": "auto"
              }
            }
          ]
        }
      }
    }
  }
}
```

另一种方式是声明模型的推理能力，由 OpenCode 生成变体：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": {
          "capabilities": {
            "reasoning": {
              "supported": true,
              "effort": ["low", "medium", "high"]
            }
          }
        }
      }
    }
  }
}
```

插件会丢弃空白变体名和重复项，把字面量 `default` 映射为隐式默认档，并保持其余
变体的顺序。

## 开发

```sh
npm install
npm run check
```

| 命令                | 用途                                                  |
| ------------------- | ----------------------------------------------------- |
| `npm run typecheck` | 使用 `tsc --noEmit` 做 TypeScript 类型检查            |
| `npm test`          | 使用 `node --test --experimental-strip-types` 运行测试 |
| `npm run check`     | 类型检查加测试                                        |
| `npm run deploy`    | 把源码复制到全局插件目录（Windows）                   |

测试使用 Node 内置的测试运行器和类型剥离，直接导入 `src/slider.ts`，不需要构建
步骤。

### 目录结构

```text
src/
  slider.ts       纯滑条逻辑：档位、索引、显示条件、方块单元
  slider.test.ts  纯逻辑的单元测试
  tui.tsx         Solid 组件以及 prompt.footer 插槽注册
scripts/
  deploy.ps1      Windows PowerShell 全局部署脚本
```

### 工作原理

1. `Plugin.define` 以 `append` 方式把组件注册到 `prompt.footer` 插槽，插件 ID
   为 `effort-slider`。
2. 组件通过 `context.ui.model.current()` 和
   `context.ui.model.variant.list()` 响应式读取当前模型与变体。
3. `buildStops` 在最前面加入隐式默认档并规范化列表。
4. 鼠标按下、拖动和松开时，使用轨道的屏幕原点和宽度把终端绝对列坐标映射为档位
   索引。预览信号驱动填充方块和名称，松开时调用
   `context.ui.model.variant.set(value)`。
5. 名称区域按最宽档位名称预留宽度，因此预览较短名称时底栏不会重排，轨道也不会
   从指针下方移走。

### 测试说明

单元测试覆盖档位构建、默认值规范化、当前档位解析、宽度钳制与按比例映射、显示
条件以及方块填充。测试不渲染 TUI 组件；鼠标交互和布局需要在 OpenCode 中手动
验证。

## 已知限制

- 仅支持鼠标操作。插件没有新增快捷键，OpenCode 原有的变体切换方式仍然可用。
- 当前变体不受支持时的提示文案目前为中文硬编码。
- 滑条只有一行且不会换行。变体很多时会占用较多底栏横向空间。
- 终端必须上报鼠标事件，否则无法操作滑条。

## 许可证

以 Unlicense 协议发布至公有领域。参见 [LICENSE](LICENSE)。
