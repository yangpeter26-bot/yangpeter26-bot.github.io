---
title: "《动手学深度学习》3.2 — 线性回归的从零实现"
date: "2026-06-23"
tags: ["Deep Learning", "d2l"]
excerpt: "以合成数据为例，说明线性回归的参数初始化、平方损失计算及小批量随机梯度下降过程。"
series: "d2l"
seriesOrder: 1
---

本节根据《动手学深度学习》第 3.2 节实现线性回归，依次介绍样本生成、模型定义、梯度计算与参数更新。

## 代码框 1：导入

```python
%matplotlib inline                    # 让画图显示在 Jupyter 里
import random                         # 用来打乱数据顺序
import torch                          # 深度学习核心库
from d2l import torch as d2l          # 书自带工具包
```

## 代码框 2：生成合成数据

```python
def synthetic_data(w, b, num_examples):
```

根据给定权重和偏置生成特征矩阵与标签。

```python
    X = torch.normal(0, 1, (num_examples, len(w)))
```

`torch.normal(均值, 标准差, 形状)` — 生成随机数。这里生成均值 0、标准差 1 的随机数，形状是 (1000 行, 2 列)，即 1000 条数据，每条有 2 个特征。

```python
    y = X @ w + b
```

`X @ w` 计算各样本特征向量与权重向量的点积。

```python
    y += torch.normal(0, 0.01, y.shape)
```

在标签中加入随机噪声，以模拟观测误差。

```python
    return X, y.reshape((-1, 1))
```

返回 X 和 y。`.reshape((-1, 1))` 把 y 变成 (1000, 1) 的列向量。

```python
true_w = torch.tensor([4.0, -3.0])     # 真正的权重（我们假装不知道）
true_b = 2.0                            # 真正的偏置（我们假装不知道）
X, y = synthetic_data(true_w, true_b, 1000)  # 造1000条数据
print(f'X: {X.shape}, y: {y.shape}')   # X是(1000,2), y是(1000,1)
```

## 代码框 3：取数据

```python
def data_iter(X, y, batch_size):
```

每次迭代从训练集中选取一个小批量。

```python
    n = len(X)                          # 总共有多少条数据（1000）
    indices = list(range(n))            # [0, 1, 2, 3, ..., 999]
    random.shuffle(indices)             # 打乱顺序，像洗牌
```

```python
    for i in range(0, n, batch_size):   # 从0开始，每次跳batch_size步
```

`range(0, 1000, 10)` = 0, 10, 20, 30, ..., 990，每次取 10 条。

```python
        batch_idx = torch.tensor(
            indices[i: i + batch_size])     # 取第i到第i+10个下标
```

`indices[0:10]` 取随机排列后的前 10 个索引。

```python
        yield X[batch_idx], y[batch_idx]    # 返回这一批的X和y
```

生成器通过 `yield` 返回当前批次，下次迭代时从暂停处继续执行。

```python
batch_size = 10       # 每批10条
```

## 代码框 4：初始化参数

```python
w = torch.normal(0, 0.01, size=(2, 1), requires_grad=True)
```

权重初始化为接近零的随机列向量，形状为 (2, 1)。设置 `requires_grad=True` 后，PyTorch 会跟踪相关运算以计算梯度。

```python
b = torch.zeros(1, requires_grad=True)
```

偏置初始化为 0，并启用梯度计算。

## 代码框 5：定义模型

```python
def linreg(X, w, b):
    return X @ w + b
```

线性模型通过 `X @ w + b` 计算预测值。

## 代码框 6：定义损失函数

```python
def squared_loss(y_pred, y):
    return ((y_pred - y) ** 2) / 2
```

单个样本的损失定义为预测值与观测值之差的平方除以 2。

## 代码框 7：定义更新函数

```python
def sgd(params, lr):
```

sgd = 随机梯度下降，params 是要更新的参数（w 和 b）。

```python
    with torch.no_grad():
```

手动更新参数时关闭梯度跟踪，避免将更新操作纳入计算图。

```python
        for param in params:
            param -= lr * param.grad
```

每个参数 = 原值 − 学习率 × 梯度。`param.grad` = 之前 `backward()` 自动算好的梯度。

```python
            param.grad.zero_()
```

每批更新后将梯度清零，避免与下一批的梯度累加。

```python
lr = 0.03           # 学习率：每次调整的步长
```

## 代码框 8：训练

```python
num_epochs = 3      # 把全部数据看3遍
```

一个训练轮次（epoch）对应对训练集的一次完整遍历。

```python
for epoch in range(num_epochs):
```

本例训练 3 轮，每批包含 10 个样本。

```python
    for X_batch, y_batch in data_iter(X, y, batch_size):
```

```python
        loss = squared_loss(linreg(X_batch, w, b), y_batch)
```

1. `linreg(数据, w, b)` → 用当前的 w, b 预测
2. `squared_loss(预测, 真实)` → 算误差

```python
        loss.sum().backward()
```

`loss.sum()` 汇总批次损失，`backward()` 计算损失对权重和偏置的梯度。

```python
        sgd([w, b], lr)
```

用梯度更新 w 和 b。

```python
    with torch.no_grad():
        total_loss = squared_loss(linreg(X, w, b), y)
        print(f'第 {epoch+1} 轮, 总损失: {total_loss.mean():.4f}')
```

每轮结束后，在完整训练集上计算损失，观察收敛情况。

```python
print(f'\n训练出的 w: {w.tolist()}, 真实的 w: {true_w.tolist()}')
print(f'训练出的 b: {b.item():.4f},  真实的 b: {true_b}')
```

训练结束后，比较估计参数与数据生成参数。

## 流程图

```
造数据 (w=4, b=-3, 但我们不知道)
   ↓
随便猜 w≈0, b=0
   ↓
拿10条数据
   ↓
预测 → 算误差 → backward算梯度 → 调 w,b  ← 重复，误差越来越小
   ↓
3轮后：w≈[4, -3], b≈2  ← 从数据中学到了正确答案！
```
