# 💰 My Budget — Personal Budget Tracker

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
| 👤 User profile with employment status | ✅ | ✅ |
| 🎯 Savings goals with deposits, withdrawals and suggested goals | ✅ | ✅ |
| 🤝 Savings circles (tracking only, no money transfer) | ✅ | ✅ |
| 📱 Responsive layout: sidebar on desktop, bottom navigation on mobile | — | ✅ |
| 🙈 Hide amounts (privacy mode) | — | ✅ |

### 🤝 How savings circles work

- Each member pays the same monthly amount; one member receives the full pot each month, in payout order.
- Payments are due on a set day of the month (default 27) with a grace period (default 7 days). Each payment shows as Paid, Not due yet, In grace period or Late.
- A late member can be reminded with a ready-made WhatsApp message.
- After a member receives their payout, they are locked. The amount, start month and number of members are locked after the first payment.
- The circle balance (your payments minus what you received) is subtracted from your current balance on the dashboard.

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
  src/app/core/              API services, models, auth, guards, interceptor
  src/app/shared/            translations (AR/EN), pipes, dialogs, toasts, icons
  src/app/layout/            app shell (sidebar, top bar, bottom navigation)
  src/app/pages/             home, categories, transactions, goals (+ circles), profile, auth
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
- [x] Frontend: savings goals, savings circles, profile
- [ ] Change password from the profile page
- [ ] Screenshots

## 👩‍💻 Developer

**Atsloom Alamri** — Full Stack Developer
[LinkedIn](https://www.linkedin.com/in/atsloom-mohammed-a897b62a0)

---

<div dir="rtl">

# 💰 ميزانيتي — تطبيق إدارة الميزانية الشخصية

تطبيق ويب يساعد المستخدم على إدارة ميزانيته الشخصية: تسجيل الدخل والمصروفات، متابعة الإنفاق، وعرض ملخص واضح لوضعه المالي. يدعم اللغتين **العربية** و**الإنجليزية**.

## ✨ المميزات

- 🔐 إنشاء حساب وتسجيل دخول (JWT)
- 💵 تسجيل الدخل والمصروفات
- 🗂️ تصنيفات بأسماء عربية وإنجليزية
- 📊 بطاقات ملخص تعرض الإجماليات والرصيد
- 👤 الملف الشخصي مع الحالة الوظيفية
- 🎯 أهداف الادخار مع الإيداع والسحب وأهداف مقترحة
- 🤝 الجمعيات (للتسجيل والمتابعة فقط، بدون تحويل أموال): جدول الأشهر، حالة كل دفعة، تسجيل الاستلام بالدور، وتذكير المتأخرين عبر واتساب
- 🌐 واجهة بلغتين: عربي / إنجليزي
- 📱 تصميم متجاوب: قائمة جانبية على الكمبيوتر وشريط سفلي على الجوال
- 🙈 زر لإخفاء المبالغ

## 🚀 طريقة التشغيل

1. شغّل الـ API من Visual Studio (https)، أو بالأمر `dotnet run --launch-profile https` داخل مجلد `PersonalBudgetTracker.API`.
2. داخل مجلد `my-budget-client` شغّل `npm install` (أول مرة فقط) ثم `npm start`.
3. افتح http://localhost:4200

التفاصيل الكاملة (قاعدة البيانات ومفتاح JWT) في القسم الإنجليزي أعلاه.

## 🛠️ التقنيات المستخدمة

ASP.NET Core 8 Web API، Entity Framework Core، SQL Server، ASP.NET Core Identity مع JWT، Angular 21

## 👩‍💻 المطوّرة

**أتسلوم العمري**، مطوّرة Full Stack

</div>
