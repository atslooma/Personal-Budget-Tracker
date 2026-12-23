namespace PersonalBudgetTracker.API.Models
{
    // دفعة عضو لشهر معيّن من أشهر الجمعية
    public class CirclePayment
    {
        public int Id { get; set; }
        public int CircleMemberId { get; set; }
        public CircleMember? CircleMember { get; set; }

        public int MonthNumber { get; set; }   // 1 = شهر البداية
        public decimal Amount { get; set; }    // = قسط الجمعية وقت الدفع
        public DateTime PaidDate { get; set; }
    }
}
