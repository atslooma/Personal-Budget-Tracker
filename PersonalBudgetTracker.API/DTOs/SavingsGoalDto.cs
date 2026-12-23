namespace PersonalBudgetTracker.API.DTOs
{
    // ما يُرسل للواجهة عن الهدف، مع القيم المحسوبة
    public class SavingsGoalDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;
        public string? DefaultKey { get; set; }

        public decimal TargetAmount { get; set; }
        public decimal SavedAmount { get; set; }      // مجموع الإيداعات - السحوبات
        public decimal RemainingAmount { get; set; }  // لا يقل عن صفر
        public int Percentage { get; set; }           // من 0 إلى 100
        public bool IsCompleted { get; set; }

        public DateTime? TargetDate { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    // تفاصيل هدف واحد مع سجل الحركات
    public class SavingsGoalDetailsDto : SavingsGoalDto
    {
        public List<GoalContributionDto> Contributions { get; set; } = new();
    }

    public class GoalContributionDto
    {
        public int Id { get; set; }
        public decimal Amount { get; set; }  // موجب = إيداع، سالب = سحب
        public string Type { get; set; } = string.Empty; // Deposit / Withdraw
        public DateTime Date { get; set; }
        public string? Note { get; set; }
    }

    // بطاقة هدف مقترح لم يبدأه المستخدم بعد
    public class SuggestedGoalDto
    {
        public string DefaultKey { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;
    }
}
