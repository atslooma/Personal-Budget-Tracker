using System.ComponentModel.DataAnnotations;

namespace PersonalBudgetTracker.API.DTOs
{
    // يُستخدم لإضافة معاملة وتعديلها
    public class CreateTransactionDto
    {
        // من بيسة واحدة (0.001) حتى 999,999,999.999 ريال
        [Required]
        [Range(typeof(decimal), "0.001", "999999999.999",
            ErrorMessage = "Amount must be between 0.001 and 999,999,999.999.")]
        public decimal Amount { get; set; }

        // Income أو Expense (تُقبل الأحرف الكبيرة والصغيرة)
        [Required]
        [MaxLength(20)]
        public string Type { get; set; } = string.Empty;

        [MaxLength(250)]
        public string Description { get; set; } = string.Empty;

        [Required]
        public DateTime Date { get; set; }

        [Required]
        public int CategoryId { get; set; }
    }
}
