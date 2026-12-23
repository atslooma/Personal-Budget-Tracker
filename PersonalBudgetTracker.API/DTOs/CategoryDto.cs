namespace PersonalBudgetTracker.API.DTOs
{
    // ما يُرسل للواجهة عن التصنيف (بدون UserId)
    public class CategoryDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? NameEn { get; set; }
        public string Type { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;

        // للتصنيفات الافتراضية فقط: الواجهة تترجمه حسب اللغة (null بعد أن يغيّر المستخدم الاسم)
        public string? DefaultKey { get; set; }

        // عدد المعاملات المرتبطة (التصنيف الذي عليه معاملات لا يُحذف)
        public int TransactionCount { get; set; }
    }
}
