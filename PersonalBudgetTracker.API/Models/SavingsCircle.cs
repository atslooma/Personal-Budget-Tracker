namespace PersonalBudgetTracker.API.Models
{
    // جمعية ادخار: كل عضو يدفع قسطًا شهريًا، وكل شهر يستلم عضو واحد المبلغ كاملًا
    // التطبيق يسجّل ويتابع فقط، ولا يحوّل أموالًا
    public class SavingsCircle
    {
        public int Id { get; set; }
        public string UserId { get; set; } = string.Empty;   // منشئ الجمعية
        public string Name { get; set; } = string.Empty;
        public decimal MonthlyAmount { get; set; }           // قسط كل عضو شهريًا
        public DateTime StartMonth { get; set; }             // أول يوم في شهر البداية
        public int PaymentDueDay { get; set; } = 27;         // موعد الدفع في كل شهر
        public int GracePeriodDays { get; set; } = 7;        // مهلة الالتزام بعد موعد الدفع
        public DateTime CreatedAt { get; set; }

        public List<CircleMember> Members { get; set; } = new();
    }
}
