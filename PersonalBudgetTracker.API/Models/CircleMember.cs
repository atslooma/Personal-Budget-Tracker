namespace PersonalBudgetTracker.API.Models
{
    // عضو في الجمعية (اسم يكتبه المنشئ، لا يحتاج حسابًا في التطبيق)
    public class CircleMember
    {
        public int Id { get; set; }
        public int SavingsCircleId { get; set; }
        public SavingsCircle? SavingsCircle { get; set; }

        public string Name { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public int PayoutOrder { get; set; }              // دور الاستلام: 1 = شهر البداية
        public bool IsMe { get; set; }                    // هذا العضو هو صاحب الحساب
        public DateTime? PayoutReceivedDate { get; set; } // تاريخ استلامه (فارغ = لم يستلم)

        public List<CirclePayment> Payments { get; set; } = new();
    }
}
