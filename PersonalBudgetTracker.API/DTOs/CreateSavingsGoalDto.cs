using System.ComponentModel.DataAnnotations;

namespace PersonalBudgetTracker.API.DTOs
{
    // لإنشاء هدف وتعديله
    public class CreateSavingsGoalDto
    {
        // اختياري عند بدء هدف مقترح (يُستخدم الاسم الافتراضي)، وإلزامي غير ذلك
        [MaxLength(100)]
        public string? Name { get; set; }

        [MaxLength(50)]
        public string? Icon { get; set; }

        [Required]
        [Range(typeof(decimal), "0.001", "999999999.999",
            ErrorMessage = "Target amount must be between 0.001 and 999,999,999.999.")]
        public decimal TargetAmount { get; set; }

        public DateTime? TargetDate { get; set; }

        // لبدء هدف مقترح: travel أو entertainment (يُتجاهل عند التعديل)
        [MaxLength(50)]
        public string? DefaultKey { get; set; }
    }
}
