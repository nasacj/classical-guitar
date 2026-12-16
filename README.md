# 古典吉他笔记

一边学一边写的古典吉他学习笔记：乐理、指板、练习曲分析和学习记录。

网址：https://nasacj.github.io/classical-guitar/

- 调号指板（互动工具）：https://nasacj.github.io/classical-guitar/keys/

## 怎么改

页面源文件在 `src/`，改完后运行：

```
python3 tools/build.py
```

它把 `src/` 生成到 `docs/`，GitHub Pages 发布的就是 `docs/`。

- 章节页：`src/<名字>.html`，第一行写 `<!-- 标题 | 一句话简介 -->`，再在 `tools/build.py` 的 `NAV` 里加一行。
- 独立工具页：放在自己的文件夹里，如 `src/keys/index.html`，原样复制，网址是 `/keys/`。
- 样式：`src/assets/style.css`。

纯静态页面，不需要服务器。

## 声音采样出处

`src/keys/samples/` 里的尼龙弦古典吉他采样来自 Freesound 上 quartertone 的
[classicalguitar multisampled](https://freesound.org/people/quartertone/packs/11573/)，
经 [nbrosowsky/tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments)（`samples/guitar-nylon/`）整理，
授权为 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。
原仓库里的 `D5.mp3` 实测音高是 D♯5，这里改名为 `Ds5.mp3`，内容未改动。
