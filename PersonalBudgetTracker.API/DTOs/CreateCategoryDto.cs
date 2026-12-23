using System.ComponentModel.DataAnnotations;

namespace PersonalBudgetTracker.API.DTOs
{
    public class CreateCategoryDto
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        // اختياري: الاسم بالإنجليزية
        [MaxLength(100)]
        public string? NameEn { get; set; }

        // Income أو Expense (تُقبل الأحرف الكبيرة والصغيرة)
        [Required]
        [MaxLength(20)]
        public string Type { get; set; } = string.Empty;

        // اختياري: إيموجي. إذا تُرك فارغًا تُستخدم الأيقونة الافتراضية 🏷️
        [MaxLength(50)]
        public string? Icon { get; set; }
    }
}
