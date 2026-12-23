using System.ComponentModel.DataAnnotations;

namespace PersonalBudgetTracker.API.DTOs
{
    // البيانات التي يستطيع المستخدم تعديلها في ملفه الشخصي
    public class UpdateProfileDto
    {
        [Required]
        [MaxLength(100)]
        public string FullName { get; set; } = string.Empty;

        [Range(10, 120)]
        public int? Age { get; set; }

        [MaxLength(20)]
        public string? EmploymentStatus { get; set; }

        [MaxLength(100)]
        public string? CustomJobTitle { get; set; }
    }
}
