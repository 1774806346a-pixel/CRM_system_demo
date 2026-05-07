# Repository Layout Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将仓库整理为根目录只保留 `README.md` 和 `crm-system/`，其余项目文件全部移动到 `crm-system/` 下。

**Architecture:** 保持 Git 仓库根目录不变，只调整工作树目录结构。通过一次性移动现有顶层文件和目录完成重组，并补充根 README 对新结构的说明。

**Tech Stack:** `Git`、`PowerShell`

---

### Task 1: Create Target Folder And Move Project Files

**Files:**
- Create: `crm-system/`
- Modify: `README.md`
- Move: top-level project files and directories except `.git`, `README.md`, `crm-system`

- [ ] Step 1: 创建目标目录 `crm-system/`。
- [ ] Step 2: 将根目录下除 `.git`、`README.md`、`crm-system` 之外的顶层文件和目录全部移动到 `crm-system/`。
- [ ] Step 3: 在根目录 `README.md` 增加一句说明，告知实际项目代码位于 `crm-system/`。
- [ ] Step 4: 运行 `git status --short`，确认移动结果被 Git 正确识别。
