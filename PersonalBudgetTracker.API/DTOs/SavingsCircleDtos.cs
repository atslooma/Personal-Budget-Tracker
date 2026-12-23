namespace PersonalBudgetTracker.API.DTOs
{
    // ملخص الجمعية في القائمة
    public class SavingsCircleSummaryDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public decimal MonthlyAmount { get; set; }
        public int MembersCount { get; set; }
        public decimal PayoutAmount { get; set; }       // القسط × عدد الأعضاء
        public DateTime StartMonth { get; set; }
        public int CurrentMonthNumber { get; set; }     // 0 = لم تبدأ بعد
        public int ReceivedCount { get; set; }          // عدد من استلموا
        public int LateCount { get; set; }              // دفعات متأخرة (بعد المهلة)
        public bool IsCompleted { get; set; }

        public DateTime? MyPayoutMonth { get; set; }    // شهر استلامي (إن كنت عضوًا)
        public bool MyPayoutReceived { get; set; }
        public decimal MyBalance { get; set; }          // دفعاتي - ما استلمته (سالب = متبقٍ علي)
    }

    // تفاصيل الجمعية
    public class SavingsCircleDetailsDto : SavingsCircleSummaryDto
    {
        public int PaymentDueDay { get; set; }
        public int GracePeriodDays { get; set; }
        public bool IsStructureLocked { get; set; }     // بعد أول دفعة أو استلام: القسط والعدد وشهر البداية مقفلة

        public decimal TotalCollected { get; set; }     // مجموع الدفعات المسجلة
        public decimal TotalPaidOut { get; set; }       // مجموع ما صُرف للمستلمين
        public decimal UncollectedAmount { get; set; }  // أقساط أشهر صُرفت ولم تُحصّل بعد

        public decimal MyPaid { get; set; }
        public decimal MyReceived { get; set; }

        public List<CircleMemberDto> Members { get; set; } = new();
        public List<CircleMonthDto> Months { get; set; } = new();

        // تحذيرات بعد العملية (مثل: استلام مع وجود أعضاء لم يدفعوا)
        public List<string> Warnings { get; set; } = new();
    }

    public class CircleMemberDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public int PayoutOrder { get; set; }
        public DateTime PayoutMonth { get; set; }
        public bool IsMe { get; set; }
        public DateTime? PayoutReceivedDate { get; set; }
        public bool IsLocked { get; set; }              // استلم مبلغه: بياناته مقفلة
        public int PaidMonthsCount { get; set; }
    }

    // شهر واحد من أشهر الجمعية مع حالة دفع كل عضو
    public class CircleMonthDto
    {
        public int MonthNumber { get; set; }
        public DateTime Month { get; set; }
        public DateTime DueDate { get; set; }
        public DateTime GraceEndDate { get; set; }
        public int RecipientMemberId { get; set; }
        public string RecipientName { get; set; } = string.Empty;
        public bool PayoutReceived { get; set; }        // صُرف مبلغ هذا الشهر: الشهر مقفل
        public int PaidCount { get; set; }
        public List<CirclePaymentStatusDto> Payments { get; set; } = new();
    }

    public class CirclePaymentStatusDto
    {
        public int MemberId { get; set; }
        public string MemberName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty; // Paid / Upcoming / Grace / Late
        public int? PaymentId { get; set; }
        public DateTime? PaidDate { get; set; }
    }
}
