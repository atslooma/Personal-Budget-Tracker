namespace PersonalBudgetTracker.API.DTOs
{
    public class LoginDto
    {
        public string Email { get; set; } = string.Empty;

        public string Password { get; set; } = string.Empty;
    }
}

//عندما يرسل المستخدم البريد وكلمة المرور إلى الـ API، هذا الـ DTO يستقبل البيانات.