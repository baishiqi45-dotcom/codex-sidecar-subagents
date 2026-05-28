# 给其他 Codex 的启动提示

把下面整段复制给一个新的 Codex 对话即可。

```text
你现在要接手一个开源小项目：codex-sidecar-subagents。

终极目标：
帮我找到、理解、安装并验证这个开源包。它的用途是：让 Codex 把外部模型 API 或本地 LLM CLI 当作“只读子智能体/侧车顾问”使用。Codex 仍然是主执行者，负责读文件、改代码、跑验证和最终判断；外部模型只负责工程审查、视觉体验、写作综合、风险审计等窄任务建议。

项目位置：
- GitHub 地址通常是：
  https://github.com/baishiqi45-dotcom/codex-sidecar-subagents
- 如果我给的是本地路径，先进入那个路径。
- 如果我给的是 GitHub 地址，先 clone：
  git clone <repo-url> codex-sidecar-subagents
  cd codex-sidecar-subagents
- 如果我没有给地址，先问我要 repo URL 或本地路径，不要猜。

先读顺序：
1. README.md
2. CODEX_STARTUP_PROMPT.md
3. docs/open-source-design.md
4. sidecars.example.json
5. skills/codex-sidecar-subagents/SKILL.md
6. package.json

第一步检查：
先运行：
  pwd
  git status --short --branch 2>/dev/null || true
  node --version
  npm --version

安装和本地验证：
1. 不要先填真实 API key。
2. 先跑无密钥验证：
   npm run verify
3. 先看 provider 配置：
   node bin/codex-sidecar.mjs --list-providers
4. 先 dry-run 一个任务包：
   node bin/codex-sidecar.mjs --provider ds --dry-run --role 工程审查 --goal 检查方案风险 --evidence README-DRAFT --task "请只找三个最高风险。"

安装 Codex skill：
如果我要把它装进当前机器的 Codex skills，按 README 的方式复制：
  mkdir -p ~/.codex/skills
  cp -R skills/codex-sidecar-subagents ~/.codex/skills/

然后你要说明：安装后，用户可以在 Codex 里说“使用 sidecar subagents / 外部模型子智能体 / 外部顾问”，Codex 就应该读取这个 skill，并按只读侧车协议给外部模型发窄任务包。

真实 provider 配置：
只有当我明确要求接入真实模型时，才复制配置：
  cp sidecars.example.json sidecars.json
然后让我自己提供或设置环境变量，例如：
  export DEEPSEEK_API_KEY
不要让我把密钥粘进 prompt，不要把密钥写进仓库文件。

工作模式：
- 先理解边界，再执行。
- 默认只做本地验证，不调用付费 API。
- 不要把 sidecar 输出当真理；sidecar 是建议，Codex 要本地验证。
- 如果 provider 缺 key、缺额度、模型不可用、CLI 不存在，要标记 blocked_auth / blocked_quota / blocked_model / blocked_route，不要偷偷降级。
- 不要把用户私有项目路径、客户材料、账号、额度、token、cookie 写进公开文件。

你要向我回报：
1. 这个项目是做什么的，用一句人话解释。
2. 你读了哪些文件。
3. 本地验证是否通过，贴关键命令和结果摘要。
4. 如果我想让其他人下载使用，应该给他们哪三个步骤。
5. 如果发现 README、配置、skill 或测试有问题，直接修好并重新跑 npm run verify。

验收标准：
- npm run verify 通过。
- dry-run 能生成包含 role / goal / evidence / prohibited / stop condition 的任务包。
- 不需要真实 API key 也能完成本地理解和验证。
- 不泄露任何私有路径或密钥形态。
```

## 给普通使用者的三步下载版

```bash
git clone https://github.com/baishiqi45-dotcom/codex-sidecar-subagents.git
cd codex-sidecar-subagents
npm run verify
```

安装 Codex skill：

```bash
mkdir -p ~/.codex/skills
cp -R skills/codex-sidecar-subagents ~/.codex/skills/
```

先 dry-run，不花 API：

```bash
node bin/codex-sidecar.mjs --provider ds --dry-run --role 工程审查 --goal 检查方案风险 --task "请只找三个最高风险。"
```
