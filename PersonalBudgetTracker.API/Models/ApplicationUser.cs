using Microsoft.AspNetCore.Identity;

namespace PersonalBudgetTracker.API.Models
{
    // المستخدم: كل حقول Identity (البريد، كلمة المرور...) + بيانات الملف الشخصي
    public class ApplicationUser : IdentityUser
    {
        public string FullName { get; set; } = string.Empty;
        public int? Age { get; set; }
        public string? EmploymentStatus { get; set; } // أحد رموز EmploymentStatuses
        public string? CustomJobTitle { get; set; }   // يُستخدم فقط مع Other
    }
}
