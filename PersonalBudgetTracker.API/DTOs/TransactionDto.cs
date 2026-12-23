namespace PersonalBudgetTracker.API.DTOs
{
    // ما يُرسل للواجهة عن المعاملة (بدون UserId)، مع بيانات التصنيف اللازمة للعرض
    public class TransactionDto
    {
        public int Id { get; set; }
        public decimal Amount { get; set; }
        public string Type { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime Date { get; set; }

        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string? CategoryNameEn { get; set; }
        public string CategoryIcon { get; set; } = string.Empty;
        public string? CategoryDefaultKey { get; set; } // للترجمة في الواجهة
    }
}
