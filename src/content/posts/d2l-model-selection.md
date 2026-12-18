---
title: "《动手学深度学习》4.1 — 模型选择、欠拟合和过拟合"
date: "2026-07-14"
tags: ["Deep Learning", "d2l", "机器学习"]
excerpt: "通过多项式拟合实验比较欠拟合与过拟合，讨论验证集和 K 折交叉验证在模型选择中的作用。"
series: "d2l"
seriesOrder: 4
---

以多项式拟合为例，比较不同复杂度模型在训练集和未见样本上的表现，并说明如何使用验证集选择模型。

## 训练误差与泛化误差

### 训练误差

训练误差是模型在训练样本上的平均损失。

```python
# 计算训练误差
train_loss = loss(model(X_train), y_train)
```

### 泛化误差

泛化误差是模型在同一数据分布下对新样本的期望损失。独立测试集上的平均损失可用于估计该值。

```python
# 计算泛化误差（用测试集近似）
test_loss = loss(model(X_test), y_test)
```

训练误差反映样本内的拟合程度。评价模型在新数据上的表现，还需考察泛化误差。

---

## 三种情况：欠拟合、过拟合、拟合适当

### 欠拟合（模型容量不足）

**特征**：
- 训练误差：**高**
- 泛化误差：**高**
- 差距：**小**

**例子**：用一条直线去拟合曲线数据。

```
数据点：  * * * * *
模型：    ———————  （一条直线）
```

**原因**：
- 模型容量不足
- 参数数量不足
- 学不会数据中的规律

**解决方案**：
- 增加模型复杂度
- 增加层数或神经元
- 使用更复杂的模型

### 过拟合（模型复杂度过高）

**特征**：
- 训练误差：**低**
- 泛化误差：**高**
- 差距：**大**

**例子**：用20阶多项式去拟合10个点。

```
数据点：  * * * * *
模型：    ∿∿∿∿∿∿∿  （波浪线，穿过每个点）
```

**原因**：
- 模型复杂度过高
- 参数数量过多
- 训练样本不足
- 训练轮次过多

**解决方案**：
- 减少模型复杂度
- 增加训练数据
- 使用正则化（权重衰减、Dropout）
- 早停（Early Stopping）

### 拟合适当（理想情况）

**特征**：
- 训练误差：**低**
- 泛化误差：**低**
- 差距：**小**

**例子**：用合适的曲线拟合数据。

```
数据点：  * * * * *
模型：    ~~~~~~~  （平滑曲线，大致穿过点）
```

### 三种情况对比表

| 情况 | 训练误差 | 泛化误差 | 差距 | 问题 | 解决方案 |
|------|----------|----------|------|------|----------|
| **欠拟合** | 高 | 高 | 小 | 模型容量不足 | 增加复杂度 |
| **过拟合** | 低 | 高 | 大 | 模型复杂度过高 | 减少复杂度、增加数据 |
| **拟合适当** | 低 | 低 | 小 | 误差较低 | 保持不变 |

---

## 模型选择与数据划分

### 候选模型

假设有3个模型：
- 模型A：简单（1层）
- 模型B：中等（2层）
- 模型C：复杂（5层）

### 测试集参与模型选择的影响

```
1. 用测试集评估模型A → 90分
2. 用测试集评估模型B → 92分
3. 用测试集评估模型C → 95分
4. 选模型C！
```

反复依据测试结果调整模型，会使最终评估受到选择过程的影响，可能高估模型在新数据上的表现。

### 验证集的用途

训练集用于拟合参数，验证集用于比较候选模型。模型及超参数确定后，再使用独立测试集进行最终评估。

```
全部数据
├── 训练集（60%）：用来学习
├── 验证集（20%）：用来选模型
└── 测试集（20%）：最终评估
```

```
1. 用训练集训练所有模型
2. 用验证集评估所有模型
3. 选验证集表现最好的模型
4. 用测试集最终评估
```

### 代码演示

```python
import torch
from torch import nn

# 1. 准备数据
X = torch.randn(1000, 10)
y = torch.randn(1000, 1)

# 2. 分割数据
X_train, y_train = X[:600], y[:600]
X_val, y_val = X[600:800], y[600:800]
X_test, y_test = X[800:], y[800:]

# 3. 定义三个不同复杂度的模型
model_simple = nn.Linear(10, 1)  # 简单模型

model_medium = nn.Sequential(
    nn.Linear(10, 64),
    nn.ReLU(),
    nn.Linear(64, 1)
)  # 中等模型

model_complex = nn.Sequential(
    nn.Linear(10, 256),
    nn.ReLU(),
    nn.Linear(256, 128),
    nn.ReLU(),
    nn.Linear(128, 1)
)  # 复杂模型

# 4. 训练函数
def train_model(model, X_train, y_train, epochs=100):
    optimizer = torch.optim.SGD(model.parameters(), lr=0.01)
    loss_fn = nn.MSELoss()
    
    for epoch in range(epochs):
        y_pred = model(X_train)
        loss = loss_fn(y_pred, y_train)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    
    return model

# 5. 评估函数
def evaluate_model(model, X, y):
    with torch.no_grad():
        y_pred = model(X)
        loss = nn.MSELoss()(y_pred, y)
    return loss.item()

# 6. 训练并评估所有模型
models = {
    '简单模型': model_simple,
    '中等模型': model_medium,
    '复杂模型': model_complex
}

results = {}

for name, model in models.items():
    # 训练
    train_model(model, X_train, y_train)
    
    # 评估训练集
    train_loss = evaluate_model(model, X_train, y_train)
    
    # 评估验证集
    val_loss = evaluate_model(model, X_val, y_val)
    
    # 记录结果
    results[name] = {
        'train_loss': train_loss,
        'val_loss': val_loss
    }
    
    print(f"{name}:")
    print(f"  训练误差: {train_loss:.4f}")
    print(f"  验证误差: {val_loss:.4f}")
    print()

# 7. 选择最好的模型
best_model = min(results, key=lambda x: results[x]['val_loss'])
print(f"最好的模型是: {best_model}")

# 8. 用测试集最终评估
test_loss = evaluate_model(models[best_model], X_test, y_test)
print(f"测试误差: {test_loss:.4f}")
```

### 运行结果示例

```
简单模型:
  训练误差: 1.2345
  验证误差: 1.3456

中等模型:
  训练误差: 0.8765
  验证误差: 0.9876

复杂模型:
  训练误差: 0.1234
  验证误差: 1.5678  ← 验证误差很高，过拟合了！

最好的模型是: 中等模型
测试误差: 1.0234
```

---

## K 折交叉验证

### 小样本条件下的误差估计

以包含 100 个样本的数据集为例。
- 总共只有100个样本
- 分成训练集60、验证集20、测试集20
- 当验证集仅含 20 个样本时，估计结果可能对划分方式较为敏感。

可在保留独立测试集的前提下，对其余数据采用 K 折交叉验证。

### 步骤

以 5 折交叉验证为例，每次使用其中 4 折训练，剩余 1 折验证。

```
数据：[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

第1折：训练[2-10]，验证[1]
第2折：训练[1,3-10]，验证[2]
第3折：训练[1-2,4-10]，验证[3]
第4折：训练[1-3,5-10]，验证[4]
第5折：训练[1-4,6-10]，验证[5]
```

将 5 次验证误差取平均，作为该配置的评估结果。

```
最终验证误差 = (第1折 + 第2折 + 第3折 + 第4折 + 第5折) / 5
```

### 代码演示

```python
import torch
from torch import nn
from sklearn.model_selection import KFold

# 1. 准备数据
X = torch.randn(100, 10)
y = torch.randn(100, 1)

# 2. 定义模型
def create_model():
    return nn.Sequential(
        nn.Linear(10, 64),
        nn.ReLU(),
        nn.Linear(64, 1)
    )

# 3. 训练函数
def train_model(model, X_train, y_train, epochs=100):
    optimizer = torch.optim.SGD(model.parameters(), lr=0.01)
    loss_fn = nn.MSELoss()
    
    for epoch in range(epochs):
        y_pred = model(X_train)
        loss = loss_fn(y_pred, y_train)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    
    return model

# 4. 评估函数
def evaluate_model(model, X, y):
    with torch.no_grad():
        y_pred = model(X)
        loss = nn.MSELoss()(y_pred, y)
    return loss.item()

# 5. K折交叉验证
k = 5
kf = KFold(n_splits=k, shuffle=True, random_state=42)

val_losses = []

for fold, (train_idx, val_idx) in enumerate(kf.split(X)):
    print(f"第{fold+1}折:")
    
    # 分割数据
    X_train, y_train = X[train_idx], y[train_idx]
    X_val, y_val = X[val_idx], y[val_idx]
    
    # 创建并训练模型
    model = create_model()
    train_model(model, X_train, y_train)
    
    # 评估
    val_loss = evaluate_model(model, X_val, y_val)
    val_losses.append(val_loss)
    
    print(f"  验证误差: {val_loss:.4f}")

# 6. 计算平均验证误差
avg_val_loss = sum(val_losses) / len(val_losses)
print(f"\n平均验证误差: {avg_val_loss:.4f}")
```

### 运行结果示例

```
第1折:
  验证误差: 1.2345
第2折:
  验证误差: 1.3456
第3折:
  验证误差: 1.1234
第4折:
  验证误差: 1.4567
第5折:
  验证误差: 1.2345

平均验证误差: 1.2789
```

---

## 模型复杂度和数据量的关系

### 核心原则

| 数据量 | 模型复杂度 | 原因 |
|--------|------------|------|
| **数据少** | 用简单模型 | 避免过拟合 |
| **数据多** | 可以用复杂模型 | 有足够的数据支撑 |

### 代码演示

```python
import torch
from torch import nn

# 1. 生成不同数量的数据
data_sizes = [50, 200, 1000]

for size in data_sizes:
    print(f"\n数据量: {size}")
    
    # 生成数据
    X = torch.randn(size, 10)
    y = torch.randn(size, 1)
    
    # 分割数据
    train_size = int(size * 0.8)
    X_train, y_train = X[:train_size], y[:train_size]
    X_test, y_test = X[train_size:], y[train_size:]
    
    # 定义复杂模型
    model = nn.Sequential(
        nn.Linear(10, 256),
        nn.ReLU(),
        nn.Linear(256, 128),
        nn.ReLU(),
        nn.Linear(128, 1)
    )
    
    # 训练
    optimizer = torch.optim.SGD(model.parameters(), lr=0.01)
    loss_fn = nn.MSELoss()
    
    for epoch in range(100):
        y_pred = model(X_train)
        loss = loss_fn(y_pred, y_train)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    
    # 评估
    with torch.no_grad():
        train_loss = loss_fn(model(X_train), y_train).item()
        test_loss = loss_fn(model(X_test), y_test).item()
    
    print(f"  训练误差: {train_loss:.4f}")
    print(f"  测试误差: {test_loss:.4f}")
    print(f"  差距: {abs(train_loss - test_loss):.4f}")
```

### 运行结果示例

```
数据量: 50
  训练误差: 0.1234
  测试误差: 1.5678  ← 差距大，过拟合！

数据量: 200
  训练误差: 0.2345
  测试误差: 0.8765  ← 差距变小

数据量: 1000
  训练误差: 0.3456
  测试误差: 0.5678  ← 差距很小，不过拟合！
```

---

## 代码演示：完整示例

### 用多项式拟合演示欠拟合和过拟合

```python
import torch
from torch import nn
import matplotlib.pyplot as plt

# 1. 生成数据（真实关系：y = 2x + 1 + 噪声）
torch.manual_seed(42)
x = torch.linspace(0, 10, 20).reshape(-1, 1)
y = 2 * x + 1 + torch.randn_like(x) * 2

# 2. 定义三种模型
# 模型1：欠拟合（常数模型，只能预测一个值）
class UnderfitModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.b = nn.Parameter(torch.tensor(0.0))
    
    def forward(self, x):
        return self.b  # 只返回常数

# 模型2：刚刚好（线性模型）
class GoodModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.w = nn.Parameter(torch.tensor(0.0))
        self.b = nn.Parameter(torch.tensor(0.0))
    
    def forward(self, x):
        return self.w * x + self.b

# 模型3：过拟合（高阶多项式）
class OverfitModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.linear = nn.Linear(10, 1)  # 10个特征
    
    def forward(self, x):
        # 把x变成高阶多项式特征
        x_poly = torch.cat([x**i for i in range(10)], dim=1)
        return self.linear(x_poly)

# 3. 训练函数
def train_model(model, x, y, epochs=1000, lr=0.01):
    optimizer = torch.optim.SGD(model.parameters(), lr=lr)
    loss_fn = nn.MSELoss()
    
    for epoch in range(epochs):
        y_pred = model(x)
        loss = loss_fn(y_pred, y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    
    return model(x).detach()

# 4. 训练三个模型
y_pred_underfit = train_model(UnderfitModel(), x, y)
y_pred_good = train_model(GoodModel(), x, y)
y_pred_overfit = train_model(OverfitModel(), x, y, epochs=5000)

# 5. 画图对比
fig, axes = plt.subplots(1, 3, figsize=(15, 4))

axes[0].scatter(x.numpy(), y.numpy(), label='真实数据')
axes[0].plot(x.numpy(), y_pred_underfit.numpy(), 'r-', label='欠拟合')
axes[0].set_title('欠拟合（模型太简单）')
axes[0].legend()

axes[1].scatter(x.numpy(), y.numpy(), label='真实数据')
axes[1].plot(x.numpy(), y_pred_good.numpy(), 'g-', label='刚刚好')
axes[1].set_title('刚刚好（模型合适）')
axes[1].legend()

axes[2].scatter(x.numpy(), y.numpy(), label='真实数据')
axes[2].plot(x.numpy(), y_pred_overfit.numpy(), 'r-', label='过拟合')
axes[2].set_title('过拟合（模型太复杂）')
axes[2].legend()

plt.show()
```

### 运行结果

三幅图分别对应以下拟合状态。

| 图 | 模型 | 效果 |
|---|------|------|
| 左图 | 欠拟合 | 拟合曲线未能反映样本的主要趋势 |
| **中图** | 拟合适当 | 绿线大致穿过数据点 |
| 右图 | 过拟合 | 拟合曲线在样本点附近出现较大波动 |

---

## 模型调整与评估

先建立基准模型，再根据训练误差与验证误差的差异调整模型复杂度。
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
| **过拟合** | 减少层数、减少神经元、增加数据 |
| **拟合适当** | 保持不变 |

### 评估原则

模型选择结束前应保留独立测试集。比较模型时，应采用相同的数据划分与评价指标。

---

## 参考资料

- [《动手学深度学习》官方文档](https://d2l.ai/)
- [PyTorch 官方文档](https://pytorch.org/docs/stable/)
