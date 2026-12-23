namespace PersonalBudgetTracker.API.Models
{
    // الرموز الثابتة للمسمى الوظيفي (تُترجم في الواجهة حسب اللغة)
    public static class EmploymentStatuses
    {
        public const string Employee = "Employee";     // موظف
        public const string Retired = "Retired";       // متقاعد
        public const string Freelancer = "Freelancer"; // أعمال حرة
        public const string JobSeeker = "JobSeeker";   // باحث عن عمل
        public const string Student = "Student";       // جامعي
        public const string Homemaker = "Homemaker";   // ربة أسرة
        public const string Other = "Other";           // أخرى (يكتب المستخدم المسمى بنفسه)

        public static readonly string[] All =
        {
            Employee, Retired, Freelancer, JobSeeker, Student, Homemaker, Other
        };

        // يُرجع رسالة خطأ، أو null إذا كانت القيم صحيحة
        public static string? Validate(string? status, string? customJobTitle)
        {
            if (string.IsNullOrWhiteSpace(status))
                return null; // الحقل اختياري

            if (!All.Contains(status))
                return "Invalid employment status.";

            if (status == Other && string.IsNullOrWhiteSpace(customJobTitle))
                return "Custom job title is required when employment status is Other.";

            return null;
        }

        // الحالة الفارغة تُحفظ null
        public static string? NormalizeStatus(string? status) =>
            string.IsNullOrWhiteSpace(status) ? null : status;

        // النص الحر يُحفظ فقط مع "Other"
        public static string? NormalizeCustomTitle(string? status, string? customJobTitle) =>
            status == Other ? customJobTitle?.Trim() : null;
    }
}
