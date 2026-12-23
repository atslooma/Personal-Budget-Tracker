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
    [Authorize] // كل مستخدم يرى ويدير أهدافه فقط
    public class SavingsGoalController : ControllerBase
    {
        private const string DefaultIcon = "🎯";
        private const string Deposit = "Deposit";
        private const string Withdraw = "Withdraw";
        private static readonly DateTime MinDate = new(2000, 1, 1);

        private readonly ApplicationDbContext _context;

        public SavingsGoalController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/SavingsGoal
        [HttpGet]
        public async Task<IActionResult> GetGoals()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var goals = await _context.SavingsGoals
                .Where(g => g.UserId == userId)
                .OrderBy(g => g.CreatedAt)
                .Select(g => new
                {
                    Goal = g,
                    Saved = g.Contributions.Sum(c => (decimal?)c.Amount) ?? 0
                })
                .ToListAsync();

            return Ok(goals.Select(x => Fill(new SavingsGoalDto(), x.Goal, x.Saved)));
        }

        // GET: api/SavingsGoal/suggestions → الأهداف المقترحة التي لم يبدأها المستخدم
        [HttpGet("suggestions")]
        public async Task<IActionResult> GetSuggestions()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var usedKeys = await _context.SavingsGoals
                .Where(g => g.UserId == userId && g.DefaultKey != null)
                .Select(g => g.DefaultKey!)
                .ToListAsync();

            var suggestions = SuggestedGoals.All
                .Where(s => !usedKeys.Contains(s.Key))
                .Select(s => new SuggestedGoalDto { DefaultKey = s.Key, Name = s.Name, Icon = s.Icon });

            return Ok(suggestions);
        }

        // GET: api/SavingsGoal/5 → الهدف مع سجل الحركات
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetGoal(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var details = await GetDetails(id, userId);
            if (details == null)
                return NotFound("Savings goal not found.");

            return Ok(details);
        }

        // POST: api/SavingsGoal
        [HttpPost]
        public async Task<IActionResult> CreateGoal(CreateSavingsGoalDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            string? defaultKey = null;
            var name = dto.Name?.Trim() ?? string.Empty;
            var icon = dto.Icon?.Trim();

            // بدء هدف مقترح
            if (!string.IsNullOrWhiteSpace(dto.DefaultKey))
            {
                var suggestion = SuggestedGoals.Find(dto.DefaultKey);
                if (suggestion == null)
                    return BadRequest("Unknown suggested goal.");

                var alreadyStarted = await _context.SavingsGoals
                    .AnyAsync(g => g.UserId == userId && g.DefaultKey == suggestion.Key);
                if (alreadyStarted)
                    return Conflict("This suggested goal has already been started.");

                defaultKey = suggestion.Key;
                if (name.Length == 0) name = suggestion.Name;
                if (string.IsNullOrWhiteSpace(icon)) icon = suggestion.Icon;
            }

            if (name.Length == 0)
                return BadRequest("Goal name is required.");

            var error = ValidateTarget(dto.TargetAmount, dto.TargetDate, checkDateNotPast: true);
            if (error != null)
                return BadRequest(error);

            var goal = new SavingsGoal
            {
                UserId = userId,
                Name = name,
                Icon = string.IsNullOrWhiteSpace(icon) ? DefaultIcon : icon,
                TargetAmount = dto.TargetAmount,
                TargetDate = dto.TargetDate?.Date,
                DefaultKey = defaultKey,
                CreatedAt = DateTime.UtcNow
            };

            _context.SavingsGoals.Add(goal);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetGoal), new { id = goal.Id }, await GetDetails(goal.Id, userId));
        }

        // PUT: api/SavingsGoal/5
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateGoal(int id, CreateSavingsGoalDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var goal = await _context.SavingsGoals
                .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);
            if (goal == null)
                return NotFound("Savings goal not found.");

            var name = dto.Name?.Trim() ?? string.Empty;
            if (name.Length == 0)
                return BadRequest("Goal name is required.");

            // تاريخ الهدف يُفحص فقط إذا تغيّر (حتى لا يُرفض تعديل هدف قديم انتهى موعده)
            var dateChanged = dto.TargetDate?.Date != goal.TargetDate?.Date;
            var error = ValidateTarget(dto.TargetAmount, dto.TargetDate, checkDateNotPast: dateChanged);
            if (error != null)
                return BadRequest(error);

            // إذا غيّر المستخدم اسم هدف مقترح، يصبح اسمه هو المعروض بدل الترجمة
            if (goal.DefaultKey != null && goal.Name != name)
                goal.DefaultKey = null;

            goal.Name = name;
            if (!string.IsNullOrWhiteSpace(dto.Icon))
                goal.Icon = dto.Icon.Trim();
            goal.TargetAmount = dto.TargetAmount;
            goal.TargetDate = dto.TargetDate?.Date;

            await _context.SaveChangesAsync();

            return Ok(await GetDetails(id, userId));
        }

        // DELETE: api/SavingsGoal/5 (يحذف الهدف وسجل حركاته؛ الواجهة تطلب تأكيدًا قبل ذلك)
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteGoal(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var goal = await _context.SavingsGoals
                .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);
            if (goal == null)
                return NotFound("Savings goal not found.");

            _context.SavingsGoals.Remove(goal);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // POST: api/SavingsGoal/5/contributions → إيداع أو سحب
        [HttpPost("{id:int}/contributions")]
        public async Task<IActionResult> AddContribution(int id, CreateGoalContributionDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var goal = await _context.SavingsGoals
                .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);
            if (goal == null)
                return NotFound("Savings goal not found.");

            var type = NormalizeContributionType(dto.Type);
            if (type == null)
                return BadRequest("Invalid type. Use Deposit or Withdraw.");

            if (decimal.Round(dto.Amount, 3) != dto.Amount)
                return BadRequest("Amount can have at most 3 decimal places.");

            var date = (dto.Date.Kind == DateTimeKind.Utc ? dto.Date.ToLocalTime() : dto.Date).Date;
            if (date < MinDate)
                return BadRequest("Date is required and must be after 2000-01-01.");
            if (date > DateTime.Today)
                return BadRequest("Date cannot be in the future.");

            // لا يُسمح بسحب أكثر من المدخر
            if (type == Withdraw)
            {
                var saved = await SavedAmount(id);
                if (dto.Amount > saved)
                    return BadRequest($"Cannot withdraw more than the saved amount ({saved:0.000}).");
            }

            _context.GoalContributions.Add(new GoalContribution
            {
                SavingsGoalId = id,
                Amount = type == Deposit ? dto.Amount : -dto.Amount,
                Date = date,
                Note = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim()
            });
            await _context.SaveChangesAsync();

            return Ok(await GetDetails(id, userId));
        }

        // DELETE: api/SavingsGoal/5/contributions/9 → حذف حركة مسجّلة بالخطأ
        [HttpDelete("{id:int}/contributions/{contributionId:int}")]
        public async Task<IActionResult> DeleteContribution(int id, int contributionId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var contribution = await _context.GoalContributions
                .FirstOrDefaultAsync(c => c.Id == contributionId &&
                                          c.SavingsGoalId == id &&
                                          c.SavingsGoal!.UserId == userId);
            if (contribution == null)
                return NotFound("Contribution not found.");

            // حذف إيداع لا يجوز أن يجعل المدخر بالسالب (بسبب سحوبات لاحقة)
            var savedAfterDelete = await SavedAmount(id) - contribution.Amount;
            if (savedAfterDelete < 0)
                return BadRequest("Cannot delete this deposit because withdrawals depend on it. Delete the withdrawals first.");

            _context.GoalContributions.Remove(contribution);
            await _context.SaveChangesAsync();

            return Ok(await GetDetails(id, userId));
        }

        // ===== دوال مساعدة =====

        private async Task<decimal> SavedAmount(int goalId) =>
            await _context.GoalContributions
                .Where(c => c.SavingsGoalId == goalId)
                .SumAsync(c => (decimal?)c.Amount) ?? 0;

        private async Task<SavingsGoalDetailsDto?> GetDetails(int id, string userId)
        {
            var goal = await _context.SavingsGoals
                .AsNoTracking()
                .Include(g => g.Contributions)
                .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);

            if (goal == null)
                return null;

            var details = Fill(new SavingsGoalDetailsDto(), goal, goal.Contributions.Sum(c => c.Amount));
            details.Contributions = goal.Contributions
                .OrderByDescending(c => c.Date)
                .ThenByDescending(c => c.Id)
                .Select(c => new GoalContributionDto
                {
                    Id = c.Id,
                    Amount = c.Amount,
                    Type = c.Amount >= 0 ? Deposit : Withdraw,
                    Date = c.Date,
                    Note = c.Note
                })
                .ToList();

            return details;
        }

        // يملأ بيانات الهدف ويحسب المتبقي والنسبة
        private static T Fill<T>(T dto, SavingsGoal goal, decimal saved) where T : SavingsGoalDto
        {
            dto.Id = goal.Id;
            dto.Name = goal.Name;
            dto.Icon = goal.Icon;
            dto.DefaultKey = goal.DefaultKey;
            dto.TargetAmount = goal.TargetAmount;
            dto.SavedAmount = saved;
            dto.RemainingAmount = Math.Max(goal.TargetAmount - saved, 0);
            dto.IsCompleted = saved >= goal.TargetAmount;
            // تقريب للأسفل حتى لا تظهر 100% قبل اكتمال الهدف فعلًا
            dto.Percentage = goal.TargetAmount > 0
                ? (int)Math.Min(Math.Floor(saved / goal.TargetAmount * 100), 100)
                : 0;
            dto.TargetDate = goal.TargetDate;
            dto.CreatedAt = goal.CreatedAt;
            return dto;
        }

        private static string? ValidateTarget(decimal targetAmount, DateTime? targetDate, bool checkDateNotPast)
        {
            if (decimal.Round(targetAmount, 3) != targetAmount)
                return "Target amount can have at most 3 decimal places.";

            if (checkDateNotPast && targetDate.HasValue && targetDate.Value.Date < DateTime.Today)
                return "Target date cannot be in the past.";

            return null;
        }

        private static string? NormalizeContributionType(string? value)
        {
            var trimmed = value?.Trim();
            if (string.Equals(trimmed, Deposit, StringComparison.OrdinalIgnoreCase)) return Deposit;
            if (string.Equals(trimmed, Withdraw, StringComparison.OrdinalIgnoreCase)) return Withdraw;
            return null;
        }
    }
}
