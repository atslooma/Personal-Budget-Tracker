namespace PersonalBudgetTracker.API.DTOs
{
    // كل أرقام الصفحة الرئيسية في رد واحد
    public class DashboardDto
    {
        public int Year { get; set; }   // الشهر المختار للنظرة الشهرية
        public int Month { get; set; }

        // بطاقة الرصيد
        public decimal CurrentBalance { get; set; }   // الدخل - المصروفات - رصيد الجمعيات
        public decimal ThisMonthNet { get; set; }     // صافي الشهر الحالي (دخل - مصروف)

        // الإجماليات (كل الفترات)
        public decimal TotalIncome { get; set; }
        public decimal TotalExpenses { get; set; }
        public int SavingsRate { get; set; }          // % من الدخل تم الاحتفاظ به

        public decimal GoalsSavedAmount { get; set; }
        public int GoalsCount { get; set; }

        public decimal CirclesBalance { get; set; }   // دفعاتي - ما استلمته (سالب = متبقٍ علي)
        public int CirclesCount { get; set; }
        public DateTime? NextCirclePayoutMonth { get; set; }
        public string? NextCirclePayoutCircleName { get; set; }

        // النظرة الشهرية والمصروفات حسب الفئة (للشهر المختار)
        public MonthlyOverviewDto Monthly { get; set; } = new();
        public List<CategoryExpenseDto> ExpensesByCategory { get; set; } = new();

        // بطاقات الاختصار
        public int CategoriesCount { get; set; }
        public int TransactionsCount { get; set; }

        // تقدّم الادخار
        public List<GoalProgressDto> Goals { get; set; } = new();
    }

    public class MonthlyOverviewDto
    {
        public decimal Income { get; set; }
        public decimal Expenses { get; set; }
        public decimal Net { get; set; }
        public decimal DailyAverageExpense { get; set; }
        public int DaysCounted { get; set; }            // الأيام التي قُسم عليها المتوسط
        public decimal PreviousMonthExpenses { get; set; }
        public int? ExpenseChangePercent { get; set; }   // سالب = أقل من الشهر الماضي، null = لا مصروفات في الشهر الماضي
    }

    public class CategoryExpenseDto
    {
        public int CategoryId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? NameEn { get; set; }
        public string Icon { get; set; } = string.Empty;
        public string? DefaultKey { get; set; }
        public decimal Amount { get; set; }
        public int Percentage { get; set; }             // من مصروفات الشهر
        public int TransactionsCount { get; set; }
    }

    public class GoalProgressDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Icon { get; set; } = string.Empty;
        public string? DefaultKey { get; set; }
        public decimal TargetAmount { get; set; }
        public decimal SavedAmount { get; set; }
        public int Percentage { get; set; }
    }
}
