using System.ComponentModel.DataAnnotations;

namespace PersonalBudgetTracker.API.DTOs
{
    // إيداع في هدف أو سحب منه
    public class CreateGoalContributionDto
    {
        // Deposit أو Withdraw
        [Required]
        [MaxLength(20)]
        public string Type { get; set; } = string.Empty;

        // المبلغ دائمًا موجب، والنوع يحدد هل هو إيداع أم سحب
        [Required]
        [Range(typeof(decimal), "0.001", "999999999.999",
            ErrorMessage = "Amount must be between 0.001 and 999,999,999.999.")]
        public decimal Amount { get; set; }

        [Required]
        public DateTime Date { get; set; }

        [MaxLength(250)]
        public string? Note { get; set; }
    }
}
