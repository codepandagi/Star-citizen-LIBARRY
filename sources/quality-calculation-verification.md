# 制造品质核验 · 2026-10-25
数据版本：4.10.2-LIVE.12881860；1617 份蓝图缓存。
分段曲线来自对应蓝图的 value_segments。同属性倍率相乘，相对于 initial_quality 的倍率归一化。
算法交叉核对：https://github.com/StarCitizenWiki/API/blob/develop/resources/js/blueprintTuning.js （interpolateSegments / getAggregateValues）。本地存留公开源码供溯源；实现独立编写。
5SA Rhada：1000Q 外壳耐久 150→180；护盾 3000×1.1×1.1=3630。装入 100i 后护盾由原装2160→3630。
已映射组件耐久、护盾容量、能源输出、冷却输出、量子速度与燃耗、武器伤害、雷达瞄准辅助距离。其他修正若基础字段缺失，仅展示倍率，不冒充最终成品数值。
飞船机动、信号、电容持续输出与工程资源分配没有完整重算模型；页面明确展示计算范围。仅为上述数据版本计算预览，并非游戏实测认证。
SCM参考站此次连接中断；未声称已核对其最新线上数据。
