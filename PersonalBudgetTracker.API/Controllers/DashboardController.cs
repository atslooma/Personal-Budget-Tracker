using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBudgetTracker.API.Data;
using PersonalBudgetTracker.API.DTOs;
using PersonalBudgetTracker.API.Models;
using System.Security.Claims;

namespace PersonalBudgetTracker.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // كل الأرقام محسوبة من بيانات المستخدم الحالي فقط
    public class DashboardController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DashboardController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Dashboard?year=2026&month=12  (بدونهما = الشهر الحالي)
        [HttpGet]
        public async Task<IActionResult> GetDashboard([FromQuery] int? year, [FromQuery] int? month)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var today = DateTime.Today;
            var selectedYear = year ?? today.Year;
            var selectedMonth = month ?? today.Month;

            if (selectedYear < 2000 || selectedYear > 2100 || selectedMonth < 1 || selectedMonth > 12)
                return BadRequest("Invalid year or month.");

            var monthStart = new DateTime(selectedYear, selectedMonth, 1);
            var monthEnd = monthStart.AddMonths(1);
            var previousStart = monthStart.AddMonths(-1);
            var currentMonthStart = new DateTime(today.Year, today.Month, 1);

            var transactions = _context.Transactions.Where(t => t.UserId == userId);

            // ===== الإجماليات =====
            var totalIncome = await SumAsync(transactions, TransactionTypes.Income, null, null);
            var totalExpenses = await SumAsync(transactions, TransactionTypes.Expense, null, null);

            // ===== الشهر المختار والشهر السابق والشهر الحالي =====
            var monthIncome = await SumAsync(transactions, TransactionTypes.Income, monthStart, monthEnd);
            var monthExpenses = await SumAsync(transactions, TransactionTypes.Expense, monthStart, monthEnd);
            var previousExpenses = await SumAsync(transactions, TransactionTypes.Expense, previousStart, monthStart);

            var thisMonthNet =
                await SumAsync(transactions, TransactionTypes.Income, currentMonthStart, currentMonthStart.AddMonths(1)) -
                await SumAsync(transactions, TransactionTypes.Expense, currentMonthStart, currentMonthStart.AddMonths(1));

            // متوسط الإنفاق اليومي: الشهر الحالي ÷ الأيام التي مرت، الشهر الماضي ÷ كل أيامه، المستقبل = 0
            var daysCounted = monthStart == currentMonthStart ? today.Day
                            : monthStart < currentMonthStart ? DateTime.DaysInMonth(selectedYear, selectedMonth)
                            : 0;

            // ===== المصروفات حسب الفئة (الشهر المختار) =====
            var byCategory = await transactions
                .Where(t => t.Type == TransactionTypes.Expense && t.Date >= monthStart && t.Date < monthEnd)
                .GroupBy(t => new { t.CategoryId, t.Category!.Name, t.Category.NameEn, t.Category.Icon, t.Category.DefaultKey })
                .Select(g => new
                {
                    g.Key.CategoryId,
                    g.Key.Name,
                    g.Key.NameEn,
                    g.Key.Icon,
                    g.Key.DefaultKey,
                    Amount = g.Sum(t => t.Amount),
                    Count = g.Count()
                })
                .OrderByDescending(x => x.Amount)
                .ToListAsync();

            // ===== الأهداف =====
            var goals = await _context.SavingsGoals
                .Where(g => g.UserId == userId)
                .OrderBy(g => g.CreatedAt)
                .Select(g => new
                {
                    g.Id,
                    g.Name,
                    g.Icon,
                    g.DefaultKey,
                    g.TargetAmount,
                    Saved = g.Contributions.Sum(c => (decimal?)c.Amount) ?? 0
                })
                .ToListAsync();

            // ===== الجمعيات (عضو "أنا" فقط) =====
            var myCircleMembers = await _context.CircleMembers
                .Where(m => m.IsMe && m.SavingsCircle!.UserId == userId)
                .Select(m => new
                {
                    CircleName = m.SavingsCircle!.Name,
                    m.SavingsCircle.MonthlyAmount,
                    m.SavingsCircle.StartMonth,
                    MembersCount = m.SavingsCircle.Members.Count,
                    m.PayoutOrder,
                    m.PayoutReceivedDate,
                    Paid = m.Payments.Sum(p => (decimal?)p.Amount) ?? 0
                })
                .ToListAsync();

            var circlesPaid = myCircleMembers.Sum(m => m.Paid);
            var circlesReceived = myCircleMembers
                .Where(m => m.PayoutReceivedDate != null)
                .Sum(m => m.MonthlyAmount * m.MembersCount);
            var circlesBalance = circlesPaid - circlesReceived;

            var nextPayout = myCircleMembers
                .Where(m => m.PayoutReceivedDate == null)
                .Select(m => new { m.CircleName, Month = m.StartMonth.AddMonths(m.PayoutOrder - 1) })
                .OrderBy(m => m.Month)
                .FirstOrDefault();

            // ===== تجميع الرد =====
            var dto = new DashboardDto
            {
                Year = selectedYear,
                Month = selectedMonth,

                CurrentBalance = totalIncome - totalExpenses - circlesBalance,
                ThisMonthNet = thisMonthNet,

                TotalIncome = totalIncome,
                TotalExpenses = totalExpenses,
                SavingsRate = totalIncome > 0
                    ? (int)Math.Floor(Math.Max(totalIncome - totalExpenses, 0) / totalIncome * 100)
                    : 0,

                GoalsSavedAmount = goals.Sum(g => g.Saved),
                GoalsCount = goals.Count,

                CirclesBalance = circlesBalance,
                CirclesCount = await _context.SavingsCircles.CountAsync(c => c.UserId == userId),
                NextCirclePayoutMonth = nextPayout?.Month,
                NextCirclePayoutCircleName = nextPayout?.CircleName,

                Monthly = new MonthlyOverviewDto
                {
                    Income = monthIncome,
                    Expenses = monthExpenses,
                    Net = monthIncome - monthExpenses,
                    DaysCounted = daysCounted,
                    DailyAverageExpense = daysCounted > 0 ? Math.Round(monthExpenses / daysCounted, 3) : 0,
                    PreviousMonthExpenses = previousExpenses,
                    // لا مقارنة لشهر مستقبلي (لم يبدأ بعد) أو إذا لم توجد مصروفات في الشهر الماضي
                    ExpenseChangePercent = previousExpenses > 0 && monthStart <= currentMonthStart
                        ? (int)Math.Round((monthExpenses - previousExpenses) / previousExpenses * 100)
                        : null
                },

                ExpensesByCategory = byCategory.Select(c => new CategoryExpenseDto
                {
                    CategoryId = c.CategoryId,
                    Name = c.Name,
                    NameEn = c.NameEn,
                    Icon = c.Icon,
                    DefaultKey = c.DefaultKey,
                    Amount = c.Amount,
                    Percentage = monthExpenses > 0 ? (int)Math.Round(c.Amount / monthExpenses * 100) : 0,
                    TransactionsCount = c.Count
                }).ToList(),

                CategoriesCount = await _context.Categories.CountAsync(c => c.UserId == userId),
                TransactionsCount = await transactions.CountAsync(),

                Goals = goals.Select(g => new GoalProgressDto
                {
                    Id = g.Id,
                    Name = g.Name,
                    Icon = g.Icon,
                    DefaultKey = g.DefaultKey,
                    TargetAmount = g.TargetAmount,
                    SavedAmount = g.Saved,
                    Percentage = g.TargetAmount > 0
                        ? (int)Math.Min(Math.Floor(g.Saved / g.TargetAmount * 100), 100)
                        : 0
                }).ToList()
            };

            return Ok(dto);
        }

        // مجموع المعاملات حسب النوع، ولفترة اختيارية [from, to)
        private static async Task<decimal> SumAsync(IQueryable<Transaction> transactions, string type, DateTime? from, DateTime? to)
        {
            var query = transactions.Where(t => t.Type == type);
            if (from.HasValue) query = query.Where(t => t.Date >= from.Value);
            if (to.HasValue) query = query.Where(t => t.Date < to.Value);
            return await query.SumAsync(t => (decimal?)t.Amount) ?? 0;
        }
    }
}
