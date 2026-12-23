namespace PersonalBudgetTracker.API.Models
{
    // نوعا العمليات والتصنيفات: دخل أو مصروف
    public static class TransactionTypes
    {
        public const string Income = "Income";
        public const string Expense = "Expense";

        // يحوّل "expense" أو " EXPENSE " إلى "Expense"، ويُرجع null إذا كانت القيمة غير صالحة
        public static string? Normalize(string? value)
        {
            var trimmed = value?.Trim();

            if (string.Equals(trimmed, Income, StringComparison.OrdinalIgnoreCase))
                return Income;

            if (string.Equals(trimmed, Expense, StringComparison.OrdinalIgnoreCase))
                return Expense;

            return null;
        }
    }
}
