---
title: "《动手学深度学习》3.3 — 线性回归的简洁实现"
date: "2026-07-07"
tags: ["Deep Learning", "d2l"]
excerpt: "使用 PyTorch 的数据加载器、线性层和优化器实现线性回归，并与手动实现逐项比较。"
series: "d2l"
seriesOrder: 2
---

## 代码框 1：导入

```python
import numpy as np
import torch
from torch.utils import data
from d2l import torch as d2l
```

通过 `torch.utils.data` 组织数据集并按批次加载样本。

## 代码框 2：生成合成数据

```python
true_w = torch.tensor([2, -3.4])
true_b = 4.2
features, labels = d2l.synthetic_data(true_w, true_b, 1000)
```

沿用第 3.2 节的数据生成过程，依据 y = 2x₁ − 3.4x₂ + 4.2 生成 1,000 个样本并加入随机噪声。

## 代码框 3：用 DataLoader 取数据

```python
def load_array(data_arrays, batch_size, is_train=True):
    """构造一个PyTorch数据迭代器"""
    dataset = data.TensorDataset(*data_arrays)
    return data.DataLoader(dataset, batch_size, shuffle=is_train)
```

`TensorDataset` 把 features 和 labels 打包成数据集。`DataLoader` 自动分批、自动洗牌。

```python
batch_size = 10
data_iter = load_array((features, labels), batch_size)
```

`DataLoader` 负责打乱样本顺序并生成小批量数据，对应第 3.2 节手动实现的 `data_iter`。

## 代码框 4：定义模型

```python
from torch import nn

net = nn.Sequential(nn.Linear(2, 1))
```

`nn.Linear(2, 1)` = 全连接层，输入 2 个特征，输出 1 个值。等价于 3.2 节的 `X @ w + b`，但参数自动管理。

## 代码框 5：初始化参数

```python
net[0].weight.data.normal_(0, 0.01)
net[0].bias.data.fill_(0)
```

`net[0]` 表示第一层。`normal_(0, 0.01)` 使用均值为 0、标准差为 0.01 的正态分布原地初始化权重。

## 代码框 6：定义损失函数

```python
loss = nn.MSELoss()
```

`MSELoss` 默认对平方误差取平均值。第 3.2 节的实现则返回每个样本的平方误差的一半。

## 代码框 7：定义优化器

```python
trainer = torch.optim.SGD(net.parameters(), lr=0.03)
```

SGD 优化器管理网络参数。调用 `trainer.step()` 时，优化器依据当前梯度更新参数。

## 代码框 8：训练

```python
num_epochs = 3

for epoch in range(num_epochs):
    for X, y in data_iter:
        l = loss(net(X), y)          # 前向传播：算损失
        trainer.zero_grad()          # 清空梯度
        l.backward()                 # 反向传播：算梯度
        trainer.step()               # 更新参数
    l = loss(net(features), labels)  # 算整个数据集的损失
    print(f'epoch {epoch + 1}, loss {l:f}')
```

和 3.2 节对比：
- `net(X)` 直接使用线性层保存的权重和偏置。
- `trainer.zero_grad()` 替代 `param.grad.zero_()`
- `trainer.step()` 替代手动 `param -= lr * grad`

## 代码框 9：检验结果

```python
w = net[0].weight.data
print('w的估计误差：', true_w - w.reshape(true_w.shape))

b = net[0].bias.data
print('b的估计误差：', true_b - b)
```

将估计参数与生成数据时使用的参数比较，差值越接近零，估计结果越接近设定值。

## 手动实现与框架接口对照

| 组件 | 3.2 从零开始 | 3.3 简洁实现 |
|------|-------------|-------------|
| 数据加载 | 手写 data_iter | DataLoader |
| 模型 | 手写 X @ w + b | nn.Linear |
| 损失函数 | 手写 squared_loss | nn.MSELoss |
| 优化器 | 手写 sgd() | optim.SGD |
| 代码量 | ~29 行 | ~12 行 |

两种实现采用相同的线性模型，主要区别在于批次生成、参数管理与梯度更新的实现方式。
