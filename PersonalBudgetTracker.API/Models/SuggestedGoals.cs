namespace PersonalBudgetTracker.API.Models
{
    // الأهداف المقترحة التي تظهر كبطاقات في صفحة الأهداف (لا تُنشأ تلقائيًا)
    public static class SuggestedGoals
    {
        public record SuggestedGoal(string Key, string Name, string Icon);

        public static readonly SuggestedGoal[] All =
        {
            new("travel",        "Travel",        "✈️"),
            new("entertainment", "Entertainment", "🎉"),
        };

        public static SuggestedGoal? Find(string? key) =>
            All.FirstOrDefault(g => string.Equals(g.Key, key?.Trim(), StringComparison.OrdinalIgnoreCase));
    }
}
