namespace PersonalBudgetTracker.API.DTOs
{
    // معايير البحث والفلترة والترتيب في صفحة المعاملات (كلها اختيارية)
    public class TransactionQueryDto
    {
        public string? Type { get; set; }       // Income / Expense
        public string? Search { get; set; }     // يبحث في الوصف واسم التصنيف
        public int? CategoryId { get; set; }
        public DateTime? From { get; set; }     // من تاريخ (يشمله)
        public DateTime? To { get; set; }       // إلى تاريخ (يشمله)
        public string? SortBy { get; set; }     // date (الافتراضي) أو amount
        public string? SortDir { get; set; }    // desc (الافتراضي) أو asc
    }
}
