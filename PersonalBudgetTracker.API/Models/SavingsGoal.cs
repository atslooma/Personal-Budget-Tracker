namespace PersonalBudgetTracker.API.Models
{
    // هدف ادخاري (مثل السفر). المبلغ المدخر يُحسب من سجل الإيداعات ولا يُحفظ هنا
    public class SavingsGoal
    {
        public int Id { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = "🎯";
        public decimal TargetAmount { get; set; }
        public DateTime? TargetDate { get; set; }  // اختياري: موعد الوصول للهدف
        public string? DefaultKey { get; set; }    // للأهداف المقترحة فقط (travel / entertainment) لترجمة الاسم
        public DateTime CreatedAt { get; set; }

        public List<GoalContribution> Contributions { get; set; } = new();
    }
}
