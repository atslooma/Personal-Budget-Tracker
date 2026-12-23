namespace PersonalBudgetTracker.API.Models
{
    // حركة على هدف ادخاري: موجب = إيداع، سالب = سحب
    public class GoalContribution
    {
        public int Id { get; set; }
        public int SavingsGoalId { get; set; }
        public SavingsGoal? SavingsGoal { get; set; }
        public decimal Amount { get; set; }
        public DateTime Date { get; set; }
        public string? Note { get; set; }
    }
}
