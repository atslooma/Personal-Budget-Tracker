namespace PersonalBudgetTracker.API.DTOs
{
    // ما يُعرض في صفحة الملف الشخصي (بدون كلمة المرور أو أي بيانات داخلية)
    public class ProfileDto
    {
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public int? Age { get; set; }
        public string? EmploymentStatus { get; set; }
        public string? CustomJobTitle { get; set; }
    }
}
