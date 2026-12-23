namespace PersonalBudgetTracker.API.Models
{
    // التصنيفات التي تُنشأ تلقائيًا لكل مستخدم جديد
    // Key يُترجم في الواجهة (عربي/إنجليزي)، وName هو الاسم الاحتياطي بالإنجليزية
    public static class DefaultCategories
    {
        private record DefaultCategory(string Key, string Name, string Type, string Icon);

        private static readonly DefaultCategory[] All =
        {
            // دخل
            new("salary",        "Salary",         TransactionTypes.Income,  "💼"),
            new("freelance",     "Freelance",      TransactionTypes.Income,  "💻"),
            new("investment",    "Investment",     TransactionTypes.Income,  "📈"),
            new("other_income",  "Other Income",   TransactionTypes.Income,  "✨"),

            // مصروف
            new("food",          "Food",           TransactionTypes.Expense, "🍽️"),
            new("transport",     "Transport",      TransactionTypes.Expense, "🚗"),
            new("housing",       "Housing",        TransactionTypes.Expense, "🏠"),
            new("bills",         "Bills",          TransactionTypes.Expense, "💡"),
            new("shopping",      "Shopping",       TransactionTypes.Expense, "🛍️"),
            new("health",        "Health",         TransactionTypes.Expense, "🩺"),
            new("education",     "Education",      TransactionTypes.Expense, "📚"),
            new("entertainment", "Entertainment",  TransactionTypes.Expense, "🎬"),
            new("other_expense", "Other Expenses", TransactionTypes.Expense, "🧾"),
        };

        public static IEnumerable<Category> CreateFor(string userId) =>
            All.Select(d => new Category
            {
                UserId = userId,
                Name = d.Name,
                Type = d.Type,
                Icon = d.Icon,
                DefaultKey = d.Key
            });
    }
}
