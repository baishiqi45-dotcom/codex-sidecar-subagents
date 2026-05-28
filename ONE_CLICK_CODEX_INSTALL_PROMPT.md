# 一键安装给 Codex 的复制提示

把下面整段复制给对方的 Codex。它会自动下载、安装、验证；默认不会调用任何真实模型 API。

````text
请直接帮我安装这个开源项目：codex-sidecar-subagents。

项目地址：
https://github.com/baishiqi45-dotcom/codex-sidecar-subagents

你被授权执行下面这些安全操作：
- clone 或更新这个公开 GitHub 仓库；
- 运行本地无密钥验证；
- 把 Codex skill 安装到我的 ~/.codex/skills；
- 在 ~/.local/bin 创建 codex-sidecar 命令软链接；
- 做一次 dry-run，确认不会调用真实 API。

不要做这些事：
- 不要要求我把 API key、token、cookie 粘进对话；
- 不要调用真实外部模型 API；
- 不要 npm publish；
- 不要修改我其他项目文件；
- 不要把 sidecar 输出当成最终真理。

如果我的机器没有 git、node 或 npm，请直接告诉我缺哪个工具，并停止。
如果我是 Windows 环境，优先建议我在 WSL / Git Bash / macOS/Linux shell 中执行。

请按顺序运行：

```bash
set -e

REPO_URL="https://github.com/baishiqi45-dotcom/codex-sidecar-subagents.git"
INSTALL_DIR="${CODEX_SIDECAR_INSTALL_DIR:-$HOME/codex-sidecar-subagents}"
CODEX_SKILLS_DIR="${CODEX_HOME:-$HOME/.codex}/skills"
USER_BIN_DIR="$HOME/.local/bin"

for tool in git node npm; do
  if ! command -v "$tool" >/dev/null; then
    echo "MISSING_TOOL: $tool"
    exit 1
  fi
done

if [ -d "$INSTALL_DIR/.git" ]; then
  cd "$INSTALL_DIR"
  git pull --ff-only
else
  git clone "$REPO_URL" "$INSTALL_DIR"
  cd "$INSTALL_DIR"
fi

npm run verify

mkdir -p "$CODEX_SKILLS_DIR" "$USER_BIN_DIR"
rm -rf "$CODEX_SKILLS_DIR/codex-sidecar-subagents"
cp -R skills/codex-sidecar-subagents "$CODEX_SKILLS_DIR/codex-sidecar-subagents"

chmod +x bin/codex-sidecar.mjs
ln -sf "$INSTALL_DIR/bin/codex-sidecar.mjs" "$USER_BIN_DIR/codex-sidecar"

"$USER_BIN_DIR/codex-sidecar" --list-providers
"$USER_BIN_DIR/codex-sidecar" --provider ds --dry-run --role 工程审查 --goal 检查方案风险 --evidence README-DRAFT --task "请只找三个最高风险。" | sed -n '1,40p'

echo "INSTALL_OK"
echo "Repo: $INSTALL_DIR"
echo "Skill: $CODEX_SKILLS_DIR/codex-sidecar-subagents"
echo "CLI: $USER_BIN_DIR/codex-sidecar"
```

安装后，请用中文向我回报：
1. 是否看到 `INSTALL_OK`；
2. 仓库安装路径；
3. skill 安装路径；
4. `codex-sidecar --list-providers` 是否能列出 provider；
5. dry-run 是否生成了包含 role / goal / evidence / prohibited / stop condition 的任务包；
6. 如果 `$HOME/.local/bin` 不在 PATH，请告诉我需要把它加入 PATH，但不要擅自修改我的 shell 配置。

最后告诉我一句人话：
这个工具的作用是让 Codex 保持主执行，把外部模型当作只读顾问，各司其职。
````

## 给人看的超短版

只要把上面的提示复制给 Codex，它会做这几件事：

```text
下载仓库 -> 跑 npm run verify -> 安装 Codex skill -> 创建 codex-sidecar 命令 -> dry-run 验证
```
