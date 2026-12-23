using System.ComponentModel.DataAnnotations;

namespace PersonalBudgetTracker.API.DTOs
{
    // إنشاء جمعية أو تعديلها (مع أعضائها في نفس الطلب)
    public class SaveSavingsCircleDto
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [Range(typeof(decimal), "0.001", "999999999.999",
            ErrorMessage = "Monthly amount must be between 0.001 and 999,999,999.999.")]
        public decimal MonthlyAmount { get; set; }

        // يكفي أي يوم في الشهر، ويُحفظ أول يوم فيه
        [Required]
        public DateTime StartMonth { get; set; }

        [Range(1, 28)]
        public int PaymentDueDay { get; set; } = 27;

        [Range(0, 30)]
        public int GracePeriodDays { get; set; } = 7;

        [Required]
        public List<CircleMemberInputDto> Members { get; set; } = new();
    }

    public class CircleMemberInputDto
    {
        // عند التعديل: رقم العضو الموجود. عند الإضافة: فارغ
        public int? Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? PhoneNumber { get; set; }

        [Range(1, 50)]
        public int PayoutOrder { get; set; }

        public bool IsMe { get; set; }
    }

    public class RecordCirclePaymentDto
    {
        [Required]
        public int MemberId { get; set; }

        [Range(1, 50)]
        public int MonthNumber { get; set; }

        [Required]
        public DateTime PaidDate { get; set; }
    }

    public class RecordCirclePayoutDto
    {
        [Required]
        public DateTime ReceivedDate { get; set; }
    }
}
