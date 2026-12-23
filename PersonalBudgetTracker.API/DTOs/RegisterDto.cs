using System.ComponentModel.DataAnnotations;

namespace PersonalBudgetTracker.API.DTOs
{
    public class RegisterDto  // يستقبل بيانات التسجيل من المستخدم
    {
        [Required]
        [EmailAddress]
        [MaxLength(256)]
        public string Email { get; set; } = string.Empty;

        [Required]
        public string Password { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string FullName { get; set; } = string.Empty;

        [Range(10, 120)]
        public int? Age { get; set; }

        [MaxLength(20)]
        public string? EmploymentStatus { get; set; } // Employee, Retired, Freelancer, JobSeeker, Student, Homemaker, Other

        [MaxLength(100)]
        public string? CustomJobTitle { get; set; }   // إلزامي فقط مع Other
    }
}
