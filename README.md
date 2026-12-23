# 💰 My Budget — Personal Budget Tracker

> 🚧 **Work in progress** — the core budget screens are in place; savings goals, savings circles and profile screens are still to come.

A web application that helps users manage their personal budget: record income and expenses, track spending, and see a clear summary of their finances. It supports both **Arabic (RTL)** and **English (LTR)**.

---

## ✨ Features

| Feature | API | Frontend |
|---------|:---:|:--------:|
| 🔐 Registration and login (JWT) | ✅ | ✅ |
| 💵 Income and expense transactions | ✅ | ✅ |
| 🗂️ Categories with Arabic and English names | ✅ | ✅ |
| 📊 Dashboard with summary cards | ✅ | ✅ |
| 🌐 Arabic (RTL) / English (LTR) | — | ✅ |
| 👤 User profile with employment status | ✅ | 🚧 |
| 🎯 Savings goals | ✅ | 🚧 |
| 🤝 Savings circles (tracking only, no money transfer) | ✅ | 🚧 |

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | ASP.NET Core 8 Web API |
| ORM | Entity Framework Core |
| Database | SQL Server |
| Authentication | ASP.NET Core Identity + JWT |
| Frontend | Angular 21 |

## 📁 Project Structure

```
PersonalBudgetTracker.API/   ASP.NET Core Web API (controllers, models, EF Core migrations)
my-budget-client/            Angular frontend
```

## 🚀 Getting Started

**Requirements:** .NET 8 SDK, SQL Server, Node.js (a version supported by Angular 21), and the EF Core CLI (`dotnet tool install --global dotnet-ef --version 8.*`).

**1. API**

If your SQL Server is a named instance, first update `DefaultConnection` in `appsettings.json`.

```bash
cd PersonalBudgetTracker.API
dotnet user-secrets init
dotnet user-secrets set "Jwt:Key" "<your own random key, at least 32 characters>"
dotnet ef database update
dotnet run --launch-profile https
```

**2. Frontend**

```bash
cd my-budget-client
npm install
npm start
```

Then open http://localhost:4200. Requests to `/api` are forwarded to https://localhost:7209.

## 📌 Status

- [x] Project setup
- [x] Backend API
- [x] Frontend: login, dashboard, categories, transactions
- [ ] Frontend: savings goals, savings circles, profile
- [ ] Screenshots

## 👩‍💻 Developer

**Atsloom Alamri** — Full Stack Developer
[LinkedIn](https://www.linkedin.com/in/atsloom-mohammed-a897b62a0)

---

<div dir="rtl">

# 💰 ميزانيتي — تطبيق إدارة الميزانية الشخصية

> 🚧 **قيد التطوير**: الشاشات الأساسية جاهزة، وما زالت شاشات أهداف الادخار والجمعيات والملف الشخصي قيد العمل.

تطبيق ويب يساعد المستخدم على إدارة ميزانيته الشخصية: تسجيل الدخل والمصروفات، متابعة الإنفاق، وعرض ملخص واضح لوضعه المالي. يدعم اللغتين **العربية** و**الإنجليزية**.

## ✨ المميزات

**جاهزة:**

- 🔐 إنشاء حساب وتسجيل دخول (JWT)
- 💵 تسجيل الدخل والمصروفات
- 🗂️ تصنيفات بأسماء عربية وإنجليزية
- 📊 بطاقات ملخص تعرض الإجماليات والرصيد
- 🌐 واجهة بلغتين: عربي / إنجليزي

**جاهزة في الـ API، وشاشاتها قيد العمل:**

- 👤 الملف الشخصي مع الحالة الوظيفية
- 🎯 أهداف الادخار
- 🤝 الجمعيات (للتسجيل والمتابعة فقط، بدون تحويل أموال)

## 🛠️ التقنيات المستخدمة

ASP.NET Core 8 Web API، Entity Framework Core، SQL Server، ASP.NET Core Identity مع JWT، Angular

## 👩‍💻 المطوّرة

**أتسلوم العمري**، مطوّرة Full Stack

</div>
