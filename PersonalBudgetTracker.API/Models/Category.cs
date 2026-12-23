namespace PersonalBudgetTracker.API.Models
{
    public class Category
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? NameEn { get; set; } // اسم إنجليزي اختياري للفئات الخاصة (يُعرض في الواجهة الإنجليزية)
        public string Type { get; set; } = string.Empty;
        public string UserId { get; set; } = string.Empty;
        public string Icon { get; set; } = "🏷️"; // أيقونة التصنيف (إيموجي)
        public string? DefaultKey { get; set; } // للتصنيفات الافتراضية فقط (مثل food) لترجمة الاسم في الواجهة
    }
}
