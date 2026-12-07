# `director.yaml` Quick Reference (v3)

## 3-Scene Beats
```yaml
beats:
  - id: explain-routing
    at: { seg: 1, phrase: "here is how it routes" }
    scene: scene_1
    cameraPunch: 1.08          # subtle punch-in across a jump cut when staying in scene_1
    widgets:
      - widget: dataFlow
        at: { seg: 1, phrase: "here is how it routes" }
        until: { seg: 2, phrase: "link connected", edge: end }
        props:
          title: "On-Demand Routing"
          direction: LR
          nodes:
            - { id: server, label: "llama-swap", icon: server, accent: accent }
            - { id: qwen,   label: "Qwen",       icon: cpu }
            - { id: flint,  label: "Flint",      icon: sparkles, accent: success }
          edges:
            - { id: e_qwen,  from: server, to: qwen,  label: "unloaded" }
            - { id: e_flint, from: server, to: flint, label: "active" }
          steps:
            - { at: { phrase: "on demand Qwen" }, states: { server: active, qwen: active, e_qwen: active } }
            - { at: { phrase: "going for Flint" }, states: { qwen: disabled, e_qwen: disabled, flint: active, e_flint: active } }
        source: llm
        rationale: "Visualizes stateful Qwen -> Flint swap."

  - id: terminal-demo
    at: { seg: 3, phrase: "let me show you" }
    scene: scene_2
    screenStyle: { backdrop: gradient, radius: 20, padding: 44 }
    zoom:
      - { at: { seg: 3, phrase: "brew install" }, target: [0.35, 0.42], scale: 1.55, hold: 4.5 }
    widgets:
      - widget: callout
        at: { seg: 3, phrase: "brew install" }
        hold: 5
        props:
          variant: command
          label: "Run in terminal"
          command: "brew tap mostlygeek/llama-swap && brew install llama-swap"
          position: bottomCenter
        source: human
        locked: true
```
