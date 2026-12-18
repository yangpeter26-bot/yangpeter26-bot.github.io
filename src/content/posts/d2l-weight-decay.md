---
title: "《动手学深度学习》4.5 — 权重衰减"
date: "2026-07-15"
tags: ["Deep Learning", "d2l", "正则化", "权重衰减"]
excerpt: "分析 L2 惩罚项对随机梯度下降更新过程的影响，并比较 L1 与 L2 正则化的适用场景。"
series: "d2l"
seriesOrder: 5
---

本节以线性回归为例，分析正则化项对参数更新和模型泛化表现的影响。

## 权重衰减的作用

在标准随机梯度下降中，对权重加入 L2 惩罚项，会使每次更新包含一个与当前权重成比例的衰减项。

### 参数更新公式

**更新公式**：
```
w = (1 - ηλ)w - η * 梯度
```

**解释**：
- 当 0 < ηλ < 1 时，系数 `1 - ηλ` 使原权重按比例缩小。
- 更新后的权重还受到数据损失梯度的影响，因此权重范数未必逐步减小。

---

## 公式详解

### 原始损失

```
L(w, b)
```

### 加入权重衰减后

```
L(w, b) + λ/2 * ||w||²
```

**解释**：
- `L(w, b)`：原始损失
- `λ/2 * ||w||²`：权重向量的平方范数惩罚项。
- `λ`：正则化强度（超参数）

### 关键参数

| 参数 | 含义 | 是否变化 |
|------|------|----------|
| **λ** | 正则化强度 | 固定不变 |
| **w** | 模型权重 | 每轮更新 |
| **惩罚项** | λ/2 * \|\|w\|\|² | 每轮变化 |

**λ 的作用**：
- λ = 0：没有惩罚
- λ 小：轻微惩罚
- λ 大：重度惩罚

---

## 代码实现

### 手动实现

```python
import torch
from torch import nn

# 1. 生成数据
n_train, n_test, num_inputs, batch_size = 20, 100, 200, 5
true_w = torch.ones((num_inputs, 1)) * 0.01
true_b = 0.05

# 生成训练数据
X_train = torch.randn(n_train, num_inputs)
y_train = torch.matmul(X_train, true_w) + true_b
y_train += torch.normal(0, 0.01, y_train.shape)

# 生成测试数据
X_test = torch.randn(n_test, num_inputs)
y_test = torch.matmul(X_test, true_w) + true_b
y_test += torch.normal(0, 0.01, y_test.shape)

# 2. 初始化参数
def init_params():
    w = torch.normal(0, 1, size=(num_inputs, 1), requires_grad=True)
    b = torch.zeros(1, requires_grad=True)
    return [w, b]

# 3. 定义 L2 范数惩罚
def l2_penalty(w):
    return torch.sum(w.pow(2)) / 2

# 4. 定义模型
def linreg(X, w, b):
    return torch.matmul(X, w) + b

# 5. 定义损失函数
def squared_loss(y_hat, y):
    return (y_hat - y.reshape(y_hat.shape)) ** 2 / 2

# 6. 定义优化器
def sgd(params, lr, batch_size):
    with torch.no_grad():
        for param in params:
            param -= lr * param.grad / batch_size
            param.grad.zero_()

# 7. 训练函数
def train(lambd):
    w, b = init_params()
    num_epochs, lr = 100, 0.003
    
    train_losses = []
    test_losses = []
    
    for epoch in range(num_epochs):
        # 训练
        for i in range(0, n_train, batch_size):
            X = X_train[i:i+batch_size]
            y = y_train[i:i+batch_size]
            
            y_hat = linreg(X, w, b)
            loss = squared_loss(y_hat, y) + lambd * l2_penalty(w)
            loss.sum().backward()
            sgd([w, b], lr, batch_size)
        
        # 计算损失
        with torch.no_grad():
            train_loss = squared_loss(linreg(X_train, w, b), y_train).mean()
            test_loss = squared_loss(linreg(X_test, w, b), y_test).mean()
            train_losses.append(train_loss.item())
            test_losses.append(test_loss.item())
        
        if (epoch + 1) % 20 == 0:
            print(f'epoch {epoch+1}: train_loss={train_loss:.4f}, test_loss={test_loss:.4f}')
    
    print(f'w的L2范数是：{torch.norm(w).item():.4f}')
    return train_losses, test_losses

# 8. 对比实验
print("=== 没有权重衰减 (λ=0) ===")
train_losses_no_decay, test_losses_no_decay = train(lambd=0)

print("\n=== 有权重衰减 (λ=3) ===")
train_losses_with_decay, test_losses_with_decay = train(lambd=3)
```

### 示例结果

```
=== 没有权重衰减 (λ=0) ===
epoch 20: train_loss=0.0001, test_loss=1.2345
epoch 40: train_loss=0.0001, test_loss=1.3456
epoch 60: train_loss=0.0001, test_loss=1.4567
epoch 80: train_loss=0.0001, test_loss=1.5678
epoch 100: train_loss=0.0001, test_loss=1.6789
w的L2范数是：12.3456

=== 有权重衰减 (λ=3) ===
epoch 20: train_loss=0.0123, test_loss=0.0134
epoch 40: train_loss=0.0112, test_loss=0.0123
epoch 60: train_loss=0.0105, test_loss=0.0115
epoch 80: train_loss=0.0101, test_loss=0.0110
epoch 100: train_loss=0.0098, test_loss=0.0108
w的L2范数是：0.1234
```

### 结果分析

| 情况 | 训练误差 | 测试误差 | w的范数 | 问题 |
|------|----------|----------|---------|------|
| **没有衰减** | 很低 | 很高 | 很大 | 过拟合 |
| **有衰减** | 稍高 | 较低 | 很小 | 拟合适当 |

在所列示例中，引入衰减后权重范数由 12.34 降至 0.12。判断泛化表现还需比较独立数据上的误差。

---

### 简洁实现（PyTorch内置）

```python
import torch
from torch import nn

# 1. 定义模型
net = nn.Sequential(nn.Linear(num_inputs, 1))

# 2. 定义损失函数
loss = nn.MSELoss(reduction='none')

# 3. 定义优化器（带权重衰减）
# 注意：只为权重设置weight_decay，偏置不衰减
trainer = torch.optim.SGD([
    {"params": net[0].weight, 'weight_decay': 3},  # 权重衰减
    {"params": net[0].bias}                          # 偏置不衰减
], lr=0.003)

# 4. 训练
num_epochs = 100
for epoch in range(num_epochs):
    for X, y in train_iter:
        trainer.zero_grad()
        l = loss(net(X), y)
        l.mean().backward()
        trainer.step()
    
    if (epoch + 1) % 20 == 0:
        with torch.no_grad():
            train_loss = loss(net(X_train), y_train).mean()
            test_loss = loss(net(X_test), y_test).mean()
            print(f'epoch {epoch+1}: train_loss={train_loss:.4f}, test_loss={test_loss:.4f}')
```

---

## L1 与 L2 正则化

### 核心区别

| 正则化 | 公式 | 参数特性 |
|---|---|---|
| L2 | λ/2 × Σw² | 通常使权重向零收缩 |
| L1 | λ × Σ\|w\| | 可使部分权重恰好为零 |

### 代码实现

```python
# L2 正则化
def l2_penalty(w):
    return torch.sum(w.pow(2)) / 2

# L1 正则化
def l1_penalty(w):
    return torch.sum(torch.abs(w))
```

### 效果对比

```python
import torch

# 原始权重
w = torch.tensor([0.5, 1.2, 0.0, 3.0, 0.1])

# L2 惩罚
l2_penalty = torch.sum(w.pow(2)) / 2
print(f"L2惩罚: {l2_penalty}")  # 5.25

# L1 惩罚
l1_penalty = torch.sum(torch.abs(w))
print(f"L1惩罚: {l1_penalty}")  # 4.8
```

### 使用场景

| 正则化 | 适用场景 | 原因 |
|--------|----------|------|
| **L2** | 防止过拟合 | 让所有权重变小 |
| **L1** | 特征选择 | 让不重要的权重变成0 |

---

## 正则化强度的选择

在相同数据划分下比较多个 λ 取值，并保留 λ = 0 的基准结果。若训练误差和验证误差均较高，应同时检查模型容量与正则化强度。

---

## 模型调整

根据训练集与验证集上的误差判断拟合状态。

```python
# 先试简单的线性模型
model = nn.Linear(10, 1)
```

```python
# 训练后计算误差
train_loss = calculate_loss(model, train_data)
test_loss = calculate_loss(model, test_data)

print(f"训练误差: {train_loss}")
print(f"测试误差: {test_loss}")
```

| 情况 | 调整方法|
|------|--------|
| **欠拟合** | 增加层数、增加神经元 |
| **过拟合** | 减少层数、减少神经元、增加数据、使用权重衰减 |
| **拟合适当** | 保持不变 |

---

## 参考资料

- [《动手学深度学习》官方文档](https://d2l.ai/)
- [PyTorch 官方文档](https://pytorch.org/docs/stable/)
